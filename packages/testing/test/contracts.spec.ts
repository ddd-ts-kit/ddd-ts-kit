import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { EventStamp } from '@ddd-ts-kit/kernel';
import { evaluateCriteria, type StampedRow } from '@ddd-ts-kit/kernel/application';
import {
  InMemoryCheckpointStore,
  InMemoryEventStore,
  InMemorySnapshotStore,
  InMemorySubjectKeyStore,
} from '@ddd-ts-kit/kernel/event-sourcing';
import {
  InMemoryCache,
  InMemoryCachePurger,
  RepeatedCachePurger,
  InMemoryEventBus,
  InMemoryLock,
  InMemoryProcessedEventStore,
  InMemoryRateLimiter,
  InMemoryUnitOfWork,
  UniqueViolationError,
} from '@ddd-ts-kit/kernel/infrastructure';
import { InMemoryReadModelStore, InMemoryReadModelTable } from '@ddd-ts-kit/kernel/read-model';
import { FixedClock, FixedExecutionScope } from '@ddd-ts-kit/kernel/testing';
import { InMemoryOutboxStore } from '@ddd-ts-kit/events';
import { InMemoryRepository, resetSequences, snapshots } from '../src';
import {
  cacheContract,
  cachePurgerContract,
  criteriaContract,
  criteriaContractDefinition,
  eventBusContract,
  eventStoreContract,
  eventStoreUnitOfWorkContract,
  lockContract,
  outboxStoreContract,
  processedEventStoreContract,
  rateLimiterContract,
  readModelContract,
  readModelRowsContract,
  readModelStoreContract,
  repositoryContract,
  type CriteriaContractRow,
} from '../src/contracts';
import { anOrder } from './support/builders';
import { Order, at } from './support/order';
import { RedeliveringBus } from './support/redelivering-bus';
import { TransactionalJournal } from './support/transactional-journal';

// The globals of the runner are passed as they are: the suites import no runner themselves.
const runner = { describe, it, expect, beforeEach, afterEach };

beforeEach(() => {
  resetSequences();
});

/** In memory, one store is the work's and somebody else's: a save is there for both as soon as it resolves. */
const inUnitOfWork = (orders: InMemoryRepository<Order>) => ({
  unitOfWork: new InMemoryUnitOfWork(),
  repository: orders,
  elsewhere: orders,
});

const withSnapshots = () =>
  new InMemoryRepository<Order>(
    snapshots({ toSnapshot: (order) => order.toSnapshot(), fromSnapshot: Order.rehydrate }),
  );

const withAClone = () => new InMemoryRepository<Order>({ clone: (order) => Order.rehydrate(order.toSnapshot()) });

repositoryContract<Order>(runner, {
  name: 'InMemoryRepository with snapshots',
  createRepository: withSnapshots,
  createRepositoryInUnitOfWork: () => inUnitOfWork(withSnapshots()),
  createAggregate: () => anOrder().build(),
  mutate: (order) => order.addLine({ sku: 'pen', quantity: 1 }, at),
  idOf: (order) => order.id,
  stateOf: (order) => order.toSnapshot(),
});

repositoryContract<Order>(runner, {
  name: 'InMemoryRepository with a clone function',
  createRepository: withAClone,
  createRepositoryInUnitOfWork: () => inUnitOfWork(withAClone()),
  createAggregate: () => anOrder().build(),
  mutate: (order) => order.addLine({ sku: 'pen', quantity: 1 }, at),
  idOf: (order) => order.id,
  stateOf: (order) => order.toSnapshot(),
});

eventBusContract(runner, {
  name: 'InMemoryEventBus',
  createBus: () => ({ bus: new InMemoryEventBus() }),
});

// Without afterEach, as under a runner that would not provide it.
eventBusContract(
  { describe, it, expect, beforeEach },
  {
    name: 'InMemoryEventBus with a settle hook',
    createBus: async () => ({
      bus: new InMemoryEventBus(),
      settle: () => new Promise<void>((resolve) => setTimeout(resolve, 0)),
    }),
  },
);

// A broker never rejects a publication for a failing handler: it delivers the event again.
eventBusContract(runner, {
  name: 'a bus that redelivers as a broker does',
  createBus: () => {
    const bus = new RedeliveringBus();

    return { bus, settle: () => bus.settle() };
  },
});

outboxStoreContract(runner, {
  name: 'InMemoryOutboxStore',
  leaseMs: 30_000,
  createStore: () => new InMemoryOutboxStore({ leaseMs: 30_000 }),
});

outboxStoreContract(runner, {
  name: 'InMemoryOutboxStore, keeping the tenant of an event',
  leaseMs: 30_000,
  carriesTenant: true,
  createStore: () => new InMemoryOutboxStore({ leaseMs: 30_000 }),
});

eventStoreContract(runner, {
  name: 'InMemoryEventStore',
  createStore: () => new InMemoryEventStore(),
  createTenantStore: () => {
    const scope = new FixedExecutionScope();

    return { scope, store: new InMemoryEventStore(scope) };
  },
  createCompanions: () => ({
    snapshots: new InMemorySnapshotStore(),
    checkpoints: new InMemoryCheckpointStore(),
    subjectKeys: new InMemorySubjectKeyStore(),
  }),
});

// A store whose package keeps no snapshot, checkpoint or key is held to the store part alone.
eventStoreContract(runner, {
  name: 'InMemoryEventStore, without companions',
  createStore: () => new InMemoryEventStore(),
});

eventStoreUnitOfWorkContract(runner, {
  name: 'an event store and an outbox in memory with transactions',
  createStoreInUnitOfWork: () => new TransactionalJournal(),
});

processedEventStoreContract(runner, {
  name: 'InMemoryProcessedEventStore',
  createStore: () => new InMemoryProcessedEventStore(),
});

const NOW = new Date('2026-03-01T10:00:00.000Z');
let clock: FixedClock;

const aClock = () => {
  clock = new FixedClock(NOW);

  return clock;
};

const elapse = (ms: number) => clock.advance(ms);

cacheContract(runner, { name: 'InMemoryCache', createCache: () => new InMemoryCache(aClock()), elapse });

cachePurgerContract(runner, {
  name: 'InMemoryCachePurger',
  createPurger: () => {
    const purger = new InMemoryCachePurger();

    return { purger, store: (key, tags) => purger.store(key, tags), holds: (key) => purger.holds(key) };
  },
});

cachePurgerContract(runner, {
  name: 'RepeatedCachePurger, around the in-memory one',
  createPurger: () => {
    const purger = new InMemoryCachePurger();
    const repeated = new RepeatedCachePurger(purger, { againAfterMs: 0 });

    return { purger: repeated, store: (key, tags) => purger.store(key, tags), holds: (key) => purger.holds(key) };
  },
});

lockContract(runner, { name: 'InMemoryLock', createLock: () => new InMemoryLock(aClock()), elapse });

rateLimiterContract(runner, {
  name: 'InMemoryRateLimiter',
  createLimiter: () => new InMemoryRateLimiter(aClock()),
  elapse,
});

criteriaContract(runner, {
  name: 'evaluateCriteria',
  createReadModel: (rows) => ({
    search: async (criteria) => evaluateCriteria(criteriaContractDefinition, rows, criteria),
  }),
});

const contractRow = (key: string): CriteriaContractRow => ({
  id: key,
  status: 'booked',
  title: `The row ${key}`,
  seats: 2,
  price: '12.50',
  startsAt: new Date('2026-10-10T12:00:00.000Z'),
  cancelledAt: null,
  room: null,
  remote: false,
  tenantId: 'acme',
});

readModelContract<CriteriaContractRow>(runner, {
  name: 'InMemoryReadModelStore',
  createStore: () => new InMemoryReadModelStore(criteriaContractDefinition),
  createRow: contractRow,
  change: (row) => ({ ...row, seats: row.seats + 1 }),
});

readModelContract<CriteriaContractRow>(runner, {
  name: 'InMemoryReadModelStore, without a change',
  createStore: () => new InMemoryReadModelStore(criteriaContractDefinition),
  createRow: contractRow,
});

readModelRowsContract(runner, {
  name: 'InMemoryReadModelTable, rows alone',
  createTable: () => ({ table: new InMemoryReadModelTable<CriteriaContractRow>() }),
});

const NO_DATA = {
  status: null,
  title: null,
  seats: null,
  price: null,
  startsAt: null,
  cancelledAt: null,
  room: null,
  remote: null,
  tenantId: null,
};

/** The in-memory table holding `title` unique among its live rows, as a unique index would. */
class UniqueTitles extends InMemoryReadModelTable<CriteriaContractRow> {
  private readonly titles = new Map<string, string | undefined>();

  override insert(entry: StampedRow<CriteriaContractRow>): Promise<boolean> {
    return this.holding(entry, () => super.insert(entry));
  }

  override replace(entry: StampedRow<CriteriaContractRow>, held: EventStamp): Promise<boolean> {
    return this.holding(entry, () => super.replace(entry, held));
  }

  /** The title is taken before the write, as an index takes it for writers at once, and given back when nothing was written. */
  private async holding(entry: StampedRow<CriteriaContractRow>, write: () => Promise<boolean>): Promise<boolean> {
    const taken = [...this.titles].some(([key, title]) => key !== entry.key && title === entry.row?.title);

    if (entry.row !== undefined && taken) {
      throw new UniqueViolationError(entry.key);
    }

    const before = this.titles.get(entry.key);

    this.titles.set(entry.key, entry.row?.title);

    const written = await write();

    if (!written) {
      this.titles.set(entry.key, before);
    }

    return written;
  }
}

// A store without a rebuild that holds a unique value: the writes at once are checked on its table alone.
readModelRowsContract(runner, {
  name: 'InMemoryReadModelTable holding a unique value, rows alone',
  createTable: () => ({ table: new UniqueTitles() }),
  uniqueTitle: true,
});

let readModelTable = new UniqueTitles();

// In memory a deleted row is its key and its stamp.
readModelStoreContract(runner, {
  name: 'InMemoryReadModelTable',
  createTableInUnitOfWork: () => {
    readModelTable = new UniqueTitles();

    return { table: readModelTable, unitOfWork: new InMemoryUnitOfWork() };
  },
  stored: async (key) => ({ ...NO_DATA, ...(await readModelTable.find(key))?.row, id: key }),
  uniqueTitle: true,
});
