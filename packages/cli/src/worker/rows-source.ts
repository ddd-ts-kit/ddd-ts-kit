import { readSlices, SLICES_FILE } from '../progress/read-slices';
import { Workspace } from '../workspace';

/** The checkout the rows of a worker are read in, and what to say when it is not the one the command ran in. */
export interface RowsSource {
  readonly workspace: Workspace;
  readonly notes: readonly string[];
}

/**
 * Where the rows asked for are read: the slices file of the checkout the command runs in, or, when
 * it lacks one of them and the worktree the worker builds in has them all, the one of that
 * worktree. The rows of a branch are written there before they reach the checkout of the conductor.
 */
export function rowsSource(root: string, worktree: string | undefined, ids: readonly string[] | undefined): RowsSource {
  const here = new Workspace(root, false);

  if (ids === undefined || worktree === undefined || worktree === root) {
    return { workspace: here, notes: [] };
  }

  const there = new Workspace(worktree, false);
  const missing = missingFrom(here, ids);

  if (missing.length === 0 || missingFrom(there, ids).length > 0) {
    return { workspace: here, notes: [] };
  }

  const named = missing.map((id) => `#${id}`).join(', ');

  return {
    workspace: there,
    notes: [`Rows read from ${SLICES_FILE} of the worktree ${worktree}: this checkout does not have ${named} yet.`],
  };
}

function missingFrom(ws: Workspace, ids: readonly string[]): string[] {
  const known = new Set((readSlices(ws) ?? []).map((row) => row.id));

  return ids.filter((id) => !known.has(id));
}
