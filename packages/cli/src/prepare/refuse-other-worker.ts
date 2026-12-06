import path from 'node:path';
import { CliError } from '../cli-error';
import { WORKER_SCOPE_FILE } from '../commit/worker-scope-file';
import type { Slice } from '../progress/slice';
import { readWorkerFile } from '../worker/read-worker-file';

/**
 * The worktree is the one of the worker of the row: its scope file names the context of the row,
 * and the row among its rows when it lists them. Refused otherwise, before anything is written: the
 * skeletons of a row committed on the trunk, or on the branch of another context, would be built by
 * no worker, or by one the guard holds out of them.
 */
export function refuseOtherWorker(worktree: string, row: Slice): void {
  const scope = readWorkerFile(path.join(worktree, WORKER_SCOPE_FILE));
  const brief = `\`npx ddd-ts-kit worker-scope ${row.context} --rows ${row.id}\``;

  if (scope === undefined) {
    throw new CliError(
      `${worktree} holds no scope of a worker (${WORKER_SCOPE_FILE}): prepare-row commits on the branch of the worker of row #${row.id}.`,
      `Give the worktree of the worker of ${row.context} with --worktree <path>; ${brief} creates it.`,
    );
  }

  if (scope.context !== row.context) {
    throw new CliError(
      `Row #${row.id} is of the context ${row.context}, and ${worktree} is the worktree of the worker of ${scope.context}.`,
      `Give the worktree of the worker of ${row.context} with --worktree <path>; ${brief} creates it.`,
    );
  }

  if (scope.rows !== undefined && !scope.rows.includes(row.id)) {
    throw new CliError(
      `Row #${row.id} is not among the rows of the worker in ${worktree} (${scope.rows.join(', ')}).`,
      `Brief the worker on it first, \`npx ddd-ts-kit worker-scope ${row.context} --worktree ${worktree} --rows ${row.id}\`, then run prepare-row again.`,
    );
  }
}
