import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AggregateRoot, DomainError } from '@ddd-ts-kit/kernel';
import { Clock, ExecutionScope } from '@ddd-ts-kit/kernel/application';
import { loadedAt } from '@ddd-ts-kit/kernel/infrastructure';
import { FixedClock } from '@ddd-ts-kit/kernel/testing';
import { Repository } from '@ddd-ts-kit/kernel/declarations';
import { repositoryContract } from '@ddd-ts-kit/testing/contracts';
import {
  CONCURRENCY_CONFLICT,
  ConcurrencyError,
  createPrismaUnitOfWork,
  type PrismaUnitOfWork,
  optimisticUpdate,
  saveAggregate,
  schemaNameOf,
} from '../../src';
import type { Prisma } from '../generated/client/client';
import { createDatabase, type TestDatabase } from '../support/database';
import { Invoice } from '../support/billing-core/domain/invoice';
import { InvoiceRepository } from '../support/billing-core/domain/repositories/invoice.repository';
import { PrismaInvoiceRepository } from '../support/billing-core/infrastructure/persistence/prisma-invoice.repository';
import { Database } from '../support/platform/database/database';
import { ada, scopeOf } from '../support/scopes';

let database: TestDatabase;

beforeAll(async () => {
  database = await createDatabase();
});

afterAll(async () => {
  await database.close();
});

/** Two transactions at once need two connections: PGlite is one session behind every socket. */
const REAL_SERVER = (process.env['DDD_TS_KIT_TEST_DATABASE_URL'] ?? '') !== '';

/** The transaction a statement runs in, and the connection that holds it. */
const WHERE_IT_RUNS = 'select txid_current()::text as "transaction", pg_backend_pid() as "connection"';

const invoicesIn = (unitOfWork: PrismaUnitOfWork<Prisma.TransactionClient>) =>
  new PrismaInvoiceRepository(unitOfWork, scopeOf(ada), new FixedClock(new Date('2026-03-01T10:00:00.000Z')));

const repository = () => invoicesIn(createPrismaUnitOfWork(database.prisma));

/** The repository of a unit of work, and one that no unit of work holds: the pool hands it a connection of its own. */
async function inUnitOfWork() {
  await database.truncate();

  const unitOfWork = createPrismaUnitOfWork(database.prisma);

  return {
    unitOfWork,
    repository: invoicesIn(unitOfWork),
    elsewhere: repository(),
    whereItRuns: async (): Promise<unknown> => {
      const rows = await unitOfWork.client().$queryRawUnsafe<unknown[]>(WHERE_IT_RUNS);

      return rows[0];
    },
  };
}

let next = 0;

repositoryContract<Invoice>(
  { describe, it, expect, beforeEach, afterEach },
  {
    name: 'A Prisma repository built on client() and saveTenantAggregate',
    createRepository: async () => {
      await database.truncate();

      return repository();
    },
    createAggregate: () => Invoice.draft(`inv-${(next += 1)}`, 100),
    createAggregateKeepingJson: (value) => Invoice.draftWithDetails(`inv-${(next += 1)}`, 100, value),
    // On a real server only: the replay of a stale write needs somebody else on a second connection.
    ...(REAL_SERVER ? { createRepositoryInUnitOfWork: inUnitOfWork } : {}),
    mutate: (invoice) => invoice.addCharge(50),
    idOf: (invoice) => invoice.id,
    stateOf: (invoice) => invoice.state,
  },
);

describe('a repository declared with @Repository', () => {
  it('names its port, then the ports of its constructor in order', () => {
    const declare = Repository(InvoiceRepository, [Database, ExecutionScope, Clock]);

    expect(() => declare(PrismaInvoiceRepository)).not.toThrow();
  });
});

describe('saveAggregate, on a model no tenant column confines', () => {
  const clock = new FixedClock(new Date('2026-03-01T10:00:00.000Z'));

  const saved = (invoice: Invoice): Promise<void> =>
    saveAggregate(database.prisma.invoice, {
      aggregate: invoice,
      row: { ...invoice.state, tenantId: 'acme' },
      scope: scopeOf(ada),
      clock,
    });

  it('inserts the row at version 1 with its creation stamp, then updates it while it holds the version it read', async () => {
    await database.truncate();

    const invoice = Invoice.draft('inv-plain', 100);

    await saved(invoice);
    invoice.addCharge(50);
    await saved(invoice);

    const row = await database.prisma.invoice.findUnique({ where: { id: 'inv-plain' } });

    expect(row).toMatchObject({ amount: 150, version: 2, createdBy: 'ada', updatedBy: 'ada' });
    await expect(saved(loadedAt(Invoice.draft('inv-plain', 1), 1))).rejects.toBeInstanceOf(ConcurrencyError);
  });
});

describe('optimisticUpdate', () => {
  class Versioned extends AggregateRoot {
    constructor() {
      super('inv-1');
    }
  }

  const aggregate = (version: number) => loadedAt(new Versioned(), version);

  it('tells the write which version to expect and which to store, then moves the aggregate on', async () => {
    const invoice = aggregate(3);
    const steps: unknown[] = [];

    await optimisticUpdate(invoice, async (step) => {
      steps.push(step);

      return 1;
    });

    expect(steps).toEqual([{ expected: 3, next: 4 }]);
    expect(invoice.version).toBe(4);
  });

  it('raises a ConcurrencyError and leaves the version alone when no row was written', async () => {
    const invoice = aggregate(3);

    const failing = optimisticUpdate(invoice, async () => 0);

    await expect(failing).rejects.toBeInstanceOf(ConcurrencyError);

    await expect(optimisticUpdate(invoice, async () => 0)).rejects.toMatchObject({
      code: CONCURRENCY_CONFLICT,
      message: 'Aggregate inv-1 was modified concurrently',
    });

    expect(invoice.version).toBe(3);
  });

  it('raises a domain error, so presentation maps it like any other', () => {
    expect(new ConcurrencyError('inv-1', 'stale-write')).toBeInstanceOf(DomainError);
    expect(CONCURRENCY_CONFLICT).toBe('CONCURRENCY_CONFLICT');
  });

  it('refuses to create an aggregate that already exists', async () => {
    await database.truncate();
    const subject = repository();

    await subject.save(Invoice.draft('inv-1', 100));

    await expect(subject.save(Invoice.draft('inv-1', 999))).rejects.toBeInstanceOf(ConcurrencyError);
    expect((await subject.findById('inv-1'))?.state.amount).toBe(100);
  });
});

describe('schemaNameOf', () => {
  it('gives one schema per context, in snake_case', async () => {
    expect(schemaNameOf('billing')).toBe('billing');
    expect(schemaNameOf('order-management')).toBe('order_management');
    expect(schemaNameOf('billing-core')).toBe('billing_core');

    expect(await database.prisma.$queryRaw`select to_regclass('billing_core.invoices')::text as name`).toEqual([
      { name: 'billing_core.invoices' },
    ]);
  });

  it.each(['Billing', 'billing_core', 'billing core', '-billing', 'billing-', '', '"; drop schema'])(
    'refuses the context name "%s"',
    (name) => {
      expect(() => schemaNameOf(name)).toThrow(TypeError);
    },
  );
});
