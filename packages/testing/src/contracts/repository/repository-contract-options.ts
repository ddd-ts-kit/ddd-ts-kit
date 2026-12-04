import type { AggregateRoot, Repository } from '@ddd-ts-kit/kernel';
import type { Awaitable } from '../awaitable';
import type { RepositoryInUnitOfWork } from './repository-in-unit-of-work';

/** What a JSON column holds, as a row type states it: an object, a list, a string, a number or a boolean; SQL NULL is no value. */
export type JsonColumnValue = object | string | number | boolean;

export interface RepositoryContractOptions<A extends AggregateRoot<Id>, Id extends string | number> {
  readonly name: string;
  /** A fresh, empty repository; called before each test. */
  createRepository(): Awaitable<Repository<A, Id>>;
  /** A new valid aggregate with an id of its own at each call. */
  createAggregate(): A;
  /**
   * Any business operation that changes what `stateOf` returns, and records a change (an event, for an
   * event-sourced aggregate): a save of an aggregate with no pending change is a no-op for concurrency.
   * Optional: without it, the case of the stale save stays pending until the contract is given one.
   */
  mutate?(aggregate: A): void;
  /**
   * A new valid aggregate with an id of its own that takes a value `holder` holds where the storage keeps it
   * unique (an email, a number), for an adapter over a table with such a constraint. Optional: without it, the
   * case of the unique value is not run.
   */
  readonly createAggregateTaking?: (holder: A) => A;
  /**
   * The same new aggregate built once more: another instance under the id of `first`, with the value the
   * storage keeps unique, as a request delivered twice builds it. Optional: without it, the case of the
   * first saves made at once is not run.
   */
  readonly createAggregateAgain?: (first: A) => A;
  /**
   * A new valid aggregate with an id of its own that keeps `value` in a JSON column (`jsonb`). Optional: without
   * it, the case of the JSON column is not run. The contract hands it an object, a list and a string.
   */
  readonly createAggregateKeepingJson?: (value: JsonColumnValue) => A;
  /**
   * A repository bound to a unit of work, and the same storage as somebody else reaches it, on a connection of
   * their own; called before each test of the replay. Optional: without it, the cases of a stale write replayed
   * in its unit of work are not run. Give it where the storage serves several connections.
   */
  readonly createRepositoryInUnitOfWork?: () => Awaitable<RepositoryInUnitOfWork<A, Id>>;
  idOf(aggregate: A): Id;
  /** A plain-data view of the business state (not of `version`), compared with `toEqual`. */
  stateOf(aggregate: A): unknown;
}
