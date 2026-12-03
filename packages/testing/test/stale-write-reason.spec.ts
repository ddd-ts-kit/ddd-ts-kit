import { beforeEach, describe, expect, it } from 'vitest';
import { CONCURRENCY_CONFLICT, ConcurrencyError, type Repository } from '@ddd-ts-kit/kernel';
import type { EventStore, ProcessStore } from '@ddd-ts-kit/kernel/application';
import { InMemoryEventStore } from '@ddd-ts-kit/kernel/event-sourcing';
import { InMemoryProcessStore, InMemoryUnitOfWork } from '@ddd-ts-kit/kernel/infrastructure';
import { InMemoryRepository, resetSequences } from '../src';
import { eventStoreContract, processStoreContract, repositoryContract } from '../src/contracts';
import { anOrder } from './support/builders';
import { CollectingRunner } from './support/collecting-runner';
import { Order, at } from './support/order';

beforeEach(() => {
  resetSequences();
});

type Retold = (lost: ConcurrencyError) => unknown;

/** A lost update as an adapter written before the reason says it: the code, and nothing of what can run again. */
const codeAlone: Retold = (lost) => Object.assign(new Error(lost.message), { code: CONCURRENCY_CONFLICT });

/** A lost update said as a transaction the database gave up, by an adapter that refused no statement. */
const givenUp: Retold = (lost) => new ConcurrencyError('order-1', 'transaction-given-up', { cause: lost });

/** What `work` answers, a lost update retold by `retold`. */
async function retelling<T>(retold: Retold, work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw error instanceof ConcurrencyError ? retold(error) : error;
  }
}

function ordersRetelling(retold: Retold): Repository<Order> {
  const orders = new InMemoryRepository<Order>({ clone: (order) => Order.rehydrate(order.toSnapshot()) });

  return {
    findById: (id) => orders.findById(id),
    save: (order) => retelling(retold, () => orders.save(order)),
  };
}

function eventsRetelling(retold: Retold): EventStore {
  const events = new InMemoryEventStore();

  return {
    append: (stream, expected, appended) => retelling(retold, () => events.append(stream, expected, appended)),
    readStream: (stream, after) => events.readStream(stream, after),
    readAll: (after, limit) => events.readAll(after, limit),
    head: () => events.head(),
  };
}

function processesRetelling(retold: Retold): ProcessStore {
  const processes = new InMemoryProcessStore();

  return {
    load: (name, id) => processes.load(name, id),
    save: (process) => retelling(retold, () => processes.save(process)),
  };
}

/** The cases of each contract that hold a stale write to its reason. */
const HELD = {
  repository: ['refuses to overwrite a change it has not seen'],
  eventStore: [
    'appends nothing at the version the stream has, and refuses nothing at another one',
    'refuses with a concurrency conflict an append at a version the stream no longer has, and keeps none of it',
  ],
  processStore: ['refuses a version that is not the next one'],
};

async function failedCases(retold: Retold): Promise<typeof HELD> {
  const repository = new CollectingRunner();
  const eventStore = new CollectingRunner();
  const processStore = new CollectingRunner();

  repositoryContract<Order>(repository, {
    name: 'orders retelling a lost update',
    createRepository: () => ordersRetelling(retold),
    createAggregate: () => anOrder().build(),
    mutate: (order) => order.addLine({ sku: 'pen', quantity: 1 }, at),
    idOf: (order) => order.id,
    stateOf: (order) => order.toSnapshot(),
  });

  eventStoreContract(eventStore, {
    name: 'events retelling a lost update',
    createStore: () => eventsRetelling(retold),
  });

  processStoreContract(processStore, {
    name: 'processes retelling a lost update',
    createStore: () => processesRetelling(retold),
  });

  return {
    repository: (await repository.run()).failed,
    eventStore: (await eventStore.run()).failed,
    processStore: (await processStore.run()).failed,
  };
}

describe('the contracts and the reason of a lost update', () => {
  it('pass the stores that say a stale write of a write their own check refused', async () => {
    expect(await failedCases((lost) => lost)).toEqual({ repository: [], eventStore: [], processStore: [] });
  });

  it('fail a store that answers the code alone, on the cases of a stale write and on those alone', async () => {
    expect(await failedCases(codeAlone)).toEqual(HELD);
  });

  it('fail a store that says the transaction given up of a write that refused no statement', async () => {
    expect(await failedCases(givenUp)).toEqual(HELD);
  });
});

describe('a stale write caught inside its unit of work', () => {
  it('leaves the unit of work alive: the work loads again, saves again and commits', async () => {
    const orders = new InMemoryRepository<Order>({ clone: (order) => Order.rehydrate(order.toSnapshot()) });
    const { id } = anOrder().build();
    const loaded = async (): Promise<Order> => (await orders.findById(id)) ?? anOrder().build();
    const reasons = new Array<unknown>();

    await orders.save(anOrder().identifiedBy(id).build());

    const stale = await loaded();
    const theirs = await loaded();

    theirs.addLine({ sku: 'ink', quantity: 1 }, at);
    await orders.save(theirs);

    await new InMemoryUnitOfWork().run(async () => {
      stale.addLine({ sku: 'pen', quantity: 1 }, at);

      await orders.save(stale).catch(async (failure: unknown) => {
        reasons.push(failure instanceof ConcurrencyError ? failure.reason : failure);

        const fresh = await loaded();

        fresh.addLine({ sku: 'pen', quantity: 1 }, at);
        await orders.save(fresh);
      });
    });

    expect(reasons).toEqual(['stale-write']);
    expect((await loaded()).toSnapshot().lines.map(({ sku }) => sku)).toEqual(expect.arrayContaining(['ink', 'pen']));
  });
});
