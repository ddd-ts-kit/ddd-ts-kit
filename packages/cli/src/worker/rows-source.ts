import { readSlices, SLICES_FILE } from '../progress/read-slices';
import { Workspace } from '../workspace';

/** The checkout the rows of a worker are read in, and what to say when it is not the one the command ran in. */
export interface RowsSource {
  readonly workspace: Workspace;
  /** The slices file as a refusal names it: with its worktree when it is not the one of this checkout. */
  readonly file: string;
  readonly notes: readonly string[];
}

/**
 * Where the rows asked for are read: the slices file of the checkout the command runs in, or, when
 * it lacks one of them that the worktree the worker builds in has, the one of that worktree. The
 * rows of a branch are written there before they reach the checkout of the conductor.
 */
export function rowsSource(root: string, worktree: string | undefined, ids: readonly string[] | undefined): RowsSource {
  const here = rowsOf(root);

  if (ids === undefined || worktree === undefined || worktree === root) {
    return here;
  }

  const there = new Workspace(worktree, false);
  const missing = missingFrom(here.workspace, ids);
  const found = missing.filter((id) => !missingFrom(there, [id]).includes(id));

  if (found.length === 0) {
    return here;
  }

  const file = `${SLICES_FILE} of the worktree ${worktree}`;
  const named = found.map((id) => `#${id}`).join(', ');

  return { workspace: there, file, notes: [`Rows read from ${file}: this checkout does not have ${named} yet.`] };
}

/** The rows of one checkout, read in its own slices file. */
export function rowsOf(root: string): RowsSource {
  return { workspace: new Workspace(root, false), file: SLICES_FILE, notes: [] };
}

function missingFrom(ws: Workspace, ids: readonly string[]): string[] {
  const known = new Set((readSlices(ws) ?? []).map((row) => row.id));

  return ids.filter((id) => !known.has(id));
}
