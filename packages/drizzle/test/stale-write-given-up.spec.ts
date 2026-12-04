import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq, sql } from 'drizzle-orm';
import type { PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { ConcurrencyError } from '@ddd-ts-kit/kernel';
import { TransactionConflictError } from '@ddd-ts-kit/kernel/infrastructure';
import { FixedClock } from '@ddd-ts-kit/kernel/testing';
import { createDrizzleUnitOfWork, type DrizzleUnitOfWork } from '../src/postgres';
import type { Database } from './support/platform/database/database';
import { ada, scopeOf } from './support/scopes';
import { Invoice } from './support/billing-core/domain/invoice';
import { DrizzleInvoiceRepository } from './support/billing-core/infrastructure/persistence/drizzle-invoice.repository';
import { invoices as invoiceRows } from './support/billing-core/infrastructure/persistence/invoices';
import { createStoreDatabase, type StoreDatabase } from './support/store-database';

type UnitOfWork = DrizzleUnitOfWork<PgQueryResultHKT>;

/**
 * Two transactions at once need two connections: PGlite is one session behind every socket. At
 * READ COMMITTED the refused save is a stale write its unit of work survives, which the repository
 * contract holds (`createRepositoryInUnitOfWork` in `./repository.spec.ts`); here, the levels where PostgreSQL
 * gives the transaction up instead.
 */
const REAL_SERVER = (process.env['DDD_TS_KIT_TEST_DATABASE_URL'] ?? '') !== '';

let database: StoreDatabase;

/** A promise that resolves when `open` is called: what orders the steps of two concurrent transactions. */
function gate(): { readonly opened: Promise<void>; open(): void } {
  let open: () => void = () => undefined;

  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });

  return { opened, open: () => open() };
}

const invoicesOf = (unitOfWork: UnitOfWork) =>
  new DrizzleInvoiceRepository(
    // The repository names the PGlite database of the project; on a server the same statements go through node-postgres.
    unitOfWork as unknown as Database,
    scopeOf(ada),
    new FixedClock(new Date('2026-03-01T10:00:00.000Z')),
  );

/** Somebody else, on a connection of their own: loads the invoice, charges it and saves it, committed. */
async function chargedElsewhere(id: string, amount: number): Promise<void> {
  const invoices = invoicesOf(createDrizzleUnitOfWork(database.db));
  const invoice = await found(invoices, id);

  invoice.addCharge(amount);
  await invoices.save(invoice);
}

async function found(invoices: DrizzleInvoiceRepository, id: string): Promise<Invoice> {
  const invoice = await invoices.findById(id);

  if (invoice === undefined) {
    throw new Error(`Invoice ${id} is not stored`);
  }

  return invoice;
}

async function stored(id: string): Promise<unknown> {
  const [row] = await database.db
    .select({ amount: invoiceRows.amount, version: invoiceRows.version })
    .from(invoiceRows)
    .where(eq(invoiceRows.id, id));

  return row;
}

describe.skipIf(!REAL_SERVER)('a save of a copy another transaction wrote since, above READ COMMITTED', () => {
  beforeAll(async () => {
    database = await createStoreDatabase([invoiceRows]);
  });

  afterAll(async () => {
    await database.close();
  });

  beforeEach(async () => {
    await database.truncate();
    await invoicesOf(createDrizzleUnitOfWork(database.db)).save(Invoice.draft('inv-1', 100));
  });

  it.each(['repeatable read', 'serializable'])(
    'is the transaction given up at %s: PostgreSQL refuses the first save itself, and nothing of the run commits',
    async (level) => {
      const unitOfWork = createDrizzleUnitOfWork(database.db);
      const invoices = invoicesOf(unitOfWork);
      const loaded = gate();
      const written = gate();
      const raised: unknown[] = [];

      const givenUp = unitOfWork.run(async () => {
        await unitOfWork.executor().execute(sql.raw(`set transaction isolation level ${level}`));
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
      expect(raised[0]).toMatchObject({ cause: { code: '40001' } });
      expect(failure).toBeInstanceOf(TransactionConflictError);
      expect(failure).toMatchObject({ reason: 'transaction-given-up', cause: raised[0] });
      expect(await stored('inv-1')).toEqual({ amount: 130, version: 2 });
      expect(await stored('inv-2')).toBeUndefined();
    },
  );
});
