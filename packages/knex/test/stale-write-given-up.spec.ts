import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ConcurrencyError } from '@ddd-ts-kit/kernel';
import { TransactionConflictError } from '@ddd-ts-kit/kernel/infrastructure';
import { FixedClock } from '@ddd-ts-kit/kernel/testing';
import { createKnexUnitOfWork, type KnexUnitOfWork } from '../src';
import { createDatabase, type TestDatabase } from './support/database';
import { Invoice } from './support/billing-core/domain/invoice';
import { BILLING } from './support/billing-core/infrastructure/persistence/billing-schema';
import { createInvoicesTable } from './support/billing-core/infrastructure/persistence/create-invoices-table';
import { KnexInvoiceRepository } from './support/billing-core/infrastructure/persistence/knex-invoice.repository';
import { ada, scopeOf } from './support/scopes';

/**
 * Two transactions at once need two connections: PGlite is one session behind every socket. At
 * READ COMMITTED the refused save is a stale write its unit of work survives, which the repository
 * contract holds (`createRepositoryInUnitOfWork` in `./repository.spec.ts`); here, the levels where PostgreSQL
 * gives the transaction up instead.
 */
const REAL_SERVER = (process.env['DDD_TS_KIT_TEST_DATABASE_URL'] ?? '') !== '';

let database: TestDatabase;

/** A promise that resolves when `open` is called: what orders the steps of two concurrent transactions. */
function gate(): { readonly opened: Promise<void>; open(): void } {
  let open: () => void = () => undefined;

  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });

  return { opened, open: () => open() };
}

const invoicesOf = (unitOfWork: KnexUnitOfWork) =>
  new KnexInvoiceRepository(unitOfWork, scopeOf(ada), new FixedClock(new Date('2026-03-01T10:00:00.000Z')));

/** Somebody else, on a connection of their own: loads the invoice, charges it and saves it, committed. */
async function chargedElsewhere(id: string, amount: number): Promise<void> {
  const invoices = invoicesOf(createKnexUnitOfWork(database.knex));
  const invoice = await found(invoices, id);

  invoice.addCharge(amount);
  await invoices.save(invoice);
}

async function found(invoices: KnexInvoiceRepository, id: string): Promise<Invoice> {
  const invoice = await invoices.findById(id);

  if (invoice === undefined) {
    throw new Error(`Invoice ${id} is not stored`);
  }

  return invoice;
}

const stored = (id: string): Promise<unknown> =>
  database.knex('invoices').withSchema(BILLING).where({ id }).first('amount', 'version');

describe.skipIf(!REAL_SERVER)('a save of a copy another transaction wrote since, above READ COMMITTED', () => {
  beforeAll(async () => {
    database = await createDatabase(createInvoicesTable, [`${BILLING}.invoices`]);
  });

  afterAll(async () => {
    await database.close();
  });

  beforeEach(async () => {
    await database.truncate();
    await invoicesOf(createKnexUnitOfWork(database.knex)).save(Invoice.draft('inv-1', 100));
  });

  it.each(['repeatable read', 'serializable'])(
    'is the transaction given up at %s: PostgreSQL refuses the first save itself, and nothing of the run commits',
    async (level) => {
      const unitOfWork = createKnexUnitOfWork(database.knex);
      const invoices = invoicesOf(unitOfWork);
      const loaded = gate();
      const written = gate();
      const raised: unknown[] = [];

      const givenUp = unitOfWork.run(async () => {
        await unitOfWork.executor().raw(`set transaction isolation level ${level}`);
        await invoices.save(Invoice.draft('inv-2', 10));

        // The snapshot of the transaction is the one of its first query: taken before the other write commits.
        const stale = await found(invoices, 'inv-1');

        loaded.open();
        await written.opened;
        stale.addCharge(50);

        await invoices.save(stale).catch((error: unknown) => {
          raised.push(error);

          throw error;
        });
      });

      await loaded.opened;
      await chargedElsewhere('inv-1', 30);
      written.open();

      const failure: unknown = await givenUp.catch((error: unknown) => error);

      // The save raises what the driver said, no stale write: the unit of work names it when it leaves.
      expect(raised).toHaveLength(1);
      expect(raised[0]).not.toBeInstanceOf(ConcurrencyError);
      expect(raised[0]).toMatchObject({ code: '40001' });
      expect(failure).toBeInstanceOf(TransactionConflictError);
      expect(failure).toMatchObject({ reason: 'transaction-given-up', cause: raised[0] });
      expect(await stored('inv-1')).toEqual({ amount: 130, version: 2 });
      expect(await stored('inv-2')).toBeUndefined();
    },
  );
});
