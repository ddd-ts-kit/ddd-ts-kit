import { AsyncLocalStorage } from 'node:async_hooks';
import { beforeEach, describe, expect, it } from 'vitest';
import { ConcurrencyError, type Repository } from '@ddd-ts-kit/kernel';
import { InMemoryUnitOfWork, loadedAt, unitOfWorkOver } from '@ddd-ts-kit/kernel/infrastructure';
import { InMemoryRepository, resetSequences } from '../src';
import { repositoryContract, type RepositoryContractOptions, type RepositoryInUnitOfWork } from '../src/contracts';
import { anOrder } from './support/builders';
import { CollectingRunner } from './support/collecting-runner';
import { Order, at } from './support/order';

beforeEach(() => {
  resetSequences();
});

const REFUSED = 'refuses as a stale write, inside a unit of work, the save of a copy somebody else wrote since';

const GONE_ON =
  'goes on in the same unit of work after a stale write: a fresh load sees the other write, its save is kept';

const PENDING = 'replays a stale write in its unit of work (give the contract a mutate that records a change of state)';

const stored = () => new InMemoryRepository<Order>({ clone: (order) => Order.rehydrate(order.toSnapshot()) });

const orders: RepositoryContractOptions<Order, string> = {
  name: 'orders in a unit of work',
  createRepository: stored,
  createAggregate: () => anOrder().build(),
  mutate: (order) => order.addLine({ sku: 'pen', quantity: 1 }, at),
  idOf: (order) => order.id,
  stateOf: (order) => order.toSnapshot(),
};

/** The work and somebody else on one store, the work reaching it through `inside`. */
function reached(inside: (orders: Repository<Order>) => Repository<Order>): () => RepositoryInUnitOfWork<Order> {
  return () => {
    const elsewhere = stored();

    return { unitOfWork: new InMemoryUnitOfWork(), repository: inside(elsewhere), elsewhere };
  };
}

/** A lost update said as a transaction the database gave up, by a store that refused no statement. */
function givingUp(orders: Repository<Order>): Repository<Order> {
  return {
    findById: (id) => orders.findById(id),
    save: (order) =>
      orders.save(order).catch((failure: unknown) => {
        throw failure instanceof ConcurrencyError
          ? new ConcurrencyError(order.id, 'transaction-given-up', { cause: failure })
          : failure;
      }),
  };
}

/** A store that keeps what it first loaded and hands it again: a load after a refusal sees nothing new. */
function remembering(orders: Repository<Order>): Repository<Order> {
  const remembered = new Map<string, Order>();

  return {
    findById: async (id) => {
      const order = remembered.get(id) ?? (await orders.findById(id));

      if (order === undefined) {
        return undefined;
      }

      remembered.set(id, order);

      return loadedAt(Order.rehydrate(order.toSnapshot()), order.version);
    },
    save: (order) => orders.save(order),
  };
}

/** A store that takes every save and finds nothing back, inside the unit of work and elsewhere. */
function losing(): RepositoryInUnitOfWork<Order> {
  const lost: Repository<Order> = { findById: async () => undefined, save: async () => undefined };

  return { unitOfWork: new InMemoryUnitOfWork(), repository: lost, elsewhere: lost };
}

/**
 * Orders that tell whether a transaction holds them. `leaving` is the store that ends its
 * transaction at a stale write and says nothing: what the work saves next is committed at once,
 * outside the unit of work that goes on.
 */
function tellingWhereTheyRun({ leaving }: { readonly leaving: boolean }): () => RepositoryInUnitOfWork<Order> {
  return () => {
    const elsewhere = stored();
    const current = new AsyncLocalStorage<{ open: boolean }>();

    return {
      unitOfWork: unitOfWorkOver((work) => current.run({ open: true }, work)),
      repository: {
        findById: (id) => elsewhere.findById(id),
        save: (order) =>
          elsewhere.save(order).catch((failure: unknown) => {
            const transaction = current.getStore();

            if (leaving && transaction !== undefined) {
              transaction.open = false;
            }

            throw failure;
          }),
      },
      elsewhere,
      whereItRuns: () => (current.getStore()?.open === true ? 'in its transaction' : 'in no transaction'),
    };
  };
}

async function outcomeOf(options: Partial<RepositoryContractOptions<Order, string>>) {
  const runner = new CollectingRunner();

  repositoryContract<Order>(runner, { ...orders, ...options });

  return { ...(await runner.run()), pending: runner.pending };
}

const failedIn = async (createRepositoryInUnitOfWork: () => RepositoryInUnitOfWork<Order>): Promise<string[]> =>
  (await outcomeOf({ createRepositoryInUnitOfWork })).failed;

describe('the repository contract and a stale write replayed in its unit of work', () => {
  it('passes a store whose unit of work goes on after a stale write', async () => {
    const { failed, passed } = await outcomeOf({ createRepositoryInUnitOfWork: reached((orders) => orders) });

    expect(failed).toEqual([]);
    expect(passed).toEqual(expect.arrayContaining([REFUSED, GONE_ON]));
  });

  it('runs no case of the replay for a contract given no repository in a unit of work', async () => {
    const { failed, passed, pending } = await outcomeOf({});

    expect(failed).toEqual([]);
    expect([...passed, ...pending]).not.toEqual(expect.arrayContaining([REFUSED]));
    expect([...passed, ...pending]).not.toEqual(expect.arrayContaining([GONE_ON]));
    expect(pending).toEqual([]);
  });

  it('leaves the replay pending for a contract given no mutate', async () => {
    const { mutate: _, ...unchanging } = orders;
    const runner = new CollectingRunner();

    repositoryContract<Order>(runner, { ...unchanging, createRepositoryInUnitOfWork: reached((orders) => orders) });

    expect(runner.pending).toContain(PENDING);
    expect((await runner.run()).passed).not.toEqual(expect.arrayContaining([REFUSED]));
  });

  it('fails a store that says the transaction given up of a save its unit of work survives', async () => {
    expect(await failedIn(reached(givingUp))).toEqual([REFUSED]);
  });

  it('fails a store whose load after the refusal still sees the stale state', async () => {
    expect(await failedIn(reached(remembering))).toEqual([GONE_ON]);
  });

  it('fails a store that loses what was saved, and says the aggregate was not found', async () => {
    const { failed, messages } = await outcomeOf({ createRepositoryInUnitOfWork: losing });

    expect(failed).toEqual([REFUSED, GONE_ON]);
    expect(messages).toEqual(['The saved aggregate was not found', 'The saved aggregate was not found']);
  });

  it('passes a store that tells where it runs and stays there', async () => {
    expect(await failedIn(tellingWhereTheyRun({ leaving: false }))).toEqual([]);
  });

  it('fails a store that commits outside the unit of work what is saved after the refusal', async () => {
    const { failed, messages } = await outcomeOf({
      createRepositoryInUnitOfWork: tellingWhereTheyRun({ leaving: true }),
    });

    expect(failed).toEqual([GONE_ON]);

    expect(messages).toEqual([
      "the save after the stale write did not run where the unit of work began: 'in its transaction', then 'in no transaction'",
    ]);
  });
});
