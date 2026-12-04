import type { AggregateRoot, Repository } from '@ddd-ts-kit/kernel';
import type { UnitOfWork } from '@ddd-ts-kit/kernel/application';
import type { Awaitable } from '../awaitable';

/**
 * A repository bound to a unit of work, and the same storage as somebody else reaches it. Given
 * where the storage serves several connections: a write of `elsewhere` commits while a `run` of
 * the unit of work is open, which one session shared by both cannot do.
 */
export interface RepositoryInUnitOfWork<A extends AggregateRoot<Id>, Id extends string | number = string> {
  readonly unitOfWork: UnitOfWork;
  /** Reads and writes through the unit of work: in its transaction inside `run`. */
  readonly repository: Repository<A, Id>;
  /** Reads and writes outside the unit of work, on a connection of its own: each save is committed when it resolves. */
  readonly elsewhere: Repository<A, Id>;
  /**
   * Where a statement of the unit of work runs, as plain data: the transaction and the connection
   * of a database. Optional: when given, what it answers before the refused save and after the
   * accepted one must be equal.
   */
  whereItRuns?(): Awaitable<unknown>;
  close?(): Awaitable<void>;
}
