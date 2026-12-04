import { DomainError } from './domain-error';

/** The code every repository adapter raises on a lost update, whatever the storage. */
export const CONCURRENCY_CONFLICT = 'CONCURRENCY_CONFLICT';

/**
 * Which concurrent write was lost, hence what can run again.
 *
 * - `stale-write`: a write guarded by what was read (the version of an aggregate, of a stream, of
 *   a process, a checkpoint, the stamp of a row) changed nothing, somebody else having written
 *   first. The database refused nothing: the transaction of the unit of work can go on, so the
 *   work may load again, decide again and save again inside it.
 * - `transaction-given-up`: the database gave the transaction up, for a deadlock, a serialization
 *   failure or a statement it refused for a concurrent one. Nothing of it can commit: only a whole
 *   new unit of work runs the work again.
 */
export type ConcurrencyReason = 'stale-write' | 'transaction-given-up';

/** Somebody else wrote since the aggregate was loaded: `reason` says what was lost, and what can run again. */
export class ConcurrencyError extends DomainError {
  readonly code = CONCURRENCY_CONFLICT;

  constructor(
    aggregateId: string | number,
    readonly reason: ConcurrencyReason,
    options?: { readonly cause?: unknown },
  ) {
    super(`Aggregate ${aggregateId} was modified concurrently`, options);
  }
}
