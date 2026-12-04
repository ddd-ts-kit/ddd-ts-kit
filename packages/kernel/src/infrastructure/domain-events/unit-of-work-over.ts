import { AsyncLocalStorage } from 'node:async_hooks';
import type { UnitOfWork } from '../../application/ports/unit-of-work';
import { TransactionConflictError } from '../persistence/transaction-conflict-error';
import { isTransactionConflict } from '../persistence/is-transaction-conflict';
import { isTransactionTimeout } from '../persistence/is-transaction-timeout';
import { TransactionTimeoutError } from '../persistence/transaction-timeout-error';
import { giveBack } from '../aggregates/give-back';
import { dispatchAfterCommit } from './dispatch-after-commit';
import { dispatchBeforeCommit } from './dispatch-before-commit';
import type { CommitStep } from './commit-step';
import { UnitOfWorkAbortedError } from './unit-of-work-aborted-error';
import { unitOfWorkScope, type UnitOfWorkScope } from './unit-of-work-scope';

/** Runs what it is given atomically: it begins, calls it, and commits when it resolved or rolls back when it rejected. */
type Transaction = <T>(work: () => Promise<T>) => Promise<T>;

/**
 * What every `UnitOfWork` is made of: the unit of work over the transactions of one database.
 *
 * The domain events of the aggregates saved by the work of a `run` wait in the scope of this
 * unit of work, in recording order across the saves. Once the work has returned they are
 * dispatched, still inside `transaction`: the handlers see every save, and what they save or
 * append to the outbox commits with the rest. A handler that fails, like the work that fails,
 * rejects the whole: the transaction rolls back, the waiting events reach no handler, and the
 * aggregates the work saved are put back as it found them, at the version they were loaded at and
 * with the events they had recorded, so the same instances can be saved again. The steps handed to
 * `atCommit` are applied last, still inside `transaction`; when it rejects, those applied are
 * undone, then what was handed to `onRollback`, newest first: what the stores in memory wrote.
 * Once `transaction` has resolved, and only then, the `after-commit` handlers run, then the work
 * handed to `afterCommit`.
 *
 * A deadlock or a serialization failure the database raised anywhere in the transaction, on the
 * statement it chose, rejects the outermost `run` as a `TransactionConflictError`, a
 * `ConcurrencyError` whose `reason` is `transaction-given-up` and whose `cause` is the error of
 * the driver: the caller runs it again, as a whole. A transaction its ORM could not start in
 * time, the pool being busy, or ended for running too long rejects it as a
 * `TransactionTimeoutError` (`SERVICE_UNAVAILABLE`), the same way.
 *
 * `transaction` is called to open one, never to join: a `run` called while a transaction of
 * this unit of work is open on the asynchronous call chain joins it, its work and nothing else,
 * so one dispatch, at the end of the outermost. A unit of work over another database is another
 * one, wherever it is called from: its own transaction, and its own events dispatched before its
 * own commit. Two concurrent calls never share a scope.
 *
 * It commits or rolls back as a whole: once a `run` that joined has failed, the outermost one
 * rejects, with that failure when it travelled up, with a `UnitOfWorkAbortedError` whose
 * `cause` it is when the work caught it, a retry that then succeeded included.
 */
export function unitOfWorkOver(transaction: Transaction): UnitOfWork {
  // The scope of the transaction of this unit of work open on the asynchronous call chain.
  const open = new AsyncLocalStorage<UnitOfWorkScope>();

  return {
    run<T>(work: () => Promise<T>): Promise<T> {
      const joined = open.getStore();

      if (isRunning(joined)) {
        return joining(joined, work);
      }

      const scope = openScope();

      return opened(work, scope, (scoped) =>
        open.run(scope, () => unitOfWorkScope.run(scope, () => transaction(scoped))),
      );
    },
  };
}

/** The work of a run that joined: its failure aborts the unit of work, whatever the caller does with it. */
async function joining<T>(scope: UnitOfWorkScope, work: () => Promise<T>): Promise<T> {
  try {
    return await unitOfWorkScope.run(scope, work);
  } catch (error) {
    scope.abortedBy ??= { failure: error };

    throw error;
  }
}

/** The outermost run: the work, the dispatch and the commit steps inside `transaction`, the rest once it resolved. */
async function opened<T>(
  work: () => Promise<T>,
  scope: UnitOfWorkScope,
  transaction: (work: () => Promise<T>) => Promise<T>,
): Promise<T> {
  const applied: CommitStep[] = [];

  const result = await transaction(() => thenDispatched(work, scope, applied))
    .catch(async (error: unknown) => {
      giveBack(scope.found);
      await undone(applied);
      rolledBack(scope);
      throw translated(error);
    })
    .finally(() => {
      scope.stage = 'closed';
      scope.queue.length = 0;
    });

  await afterTheCommit(scope);

  return result;
}

/** What the database said of the transaction, in the words of the kernel; any other failure as it is. */
function translated(error: unknown): unknown {
  if (isTransactionConflict(error)) {
    return new TransactionConflictError(error);
  }

  return isTransactionTimeout(error) ? new TransactionTimeoutError(error) : error;
}

function isRunning(scope: UnitOfWorkScope | undefined): scope is UnitOfWorkScope {
  return scope?.kind === 'unit-of-work' && (scope.stage === 'open' || scope.stage === 'before-commit');
}

function openScope(): UnitOfWorkScope {
  return {
    kind: 'unit-of-work',
    stage: 'open',
    queue: [],
    dispatched: [],
    committed: [],
    atCommit: [],
    rolledBack: [],
    found: new Map(),
  };
}

async function thenDispatched<T>(work: () => Promise<T>, scope: UnitOfWorkScope, applied: CommitStep[]): Promise<T> {
  const result = await work();

  refuseAborted(scope);
  await dispatchBeforeCommit(scope);
  refuseAborted(scope);

  for (const step of scope.atCommit ?? []) {
    await step.apply();
    applied.push(step);
  }

  return result;
}

/** Asked before the events leave and again before the commit: a handler may have caught such a failure too. */
function refuseAborted({ abortedBy }: UnitOfWorkScope): void {
  if (abortedBy !== undefined) {
    throw new UnitOfWorkAbortedError(abortedBy.failure);
  }
}

/** Newest first; an undo that fails reported itself, and the others still run. */
async function undone(applied: readonly CommitStep[]): Promise<void> {
  for (const step of [...applied].reverse()) {
    await step.undo().catch(() => undefined);
  }
}

/** Newest first, what the stores in memory wrote; an undo that throws is dropped, and the others still run. */
function rolledBack({ rolledBack: undos = [] }: UnitOfWorkScope): void {
  for (const undo of [...undos].reverse()) {
    try {
      undo();
    } catch {
      // The failure the caller gets is the one that rolled the unit of work back.
    }
  }
}

/** The `after-commit` handlers, then the work handed to `afterCommit`; a rejection is dropped, the work reported its own. */
async function afterTheCommit(scope: UnitOfWorkScope): Promise<void> {
  await dispatchAfterCommit(scope);

  for (const work of scope.committed ?? []) {
    await work().catch(() => undefined);
  }
}
