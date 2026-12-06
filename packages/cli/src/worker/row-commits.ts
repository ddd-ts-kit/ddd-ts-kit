import { runGit } from '../commit/run-git';
import { type SliceCommit, sliceCommits } from '../commit/slice-commits';

/** The commit that closed a row of a worker, read from its branch. */
export interface RowCommit {
  readonly row: string;
  /** The short hash. */
  readonly commit: string;
  /** True when no `Slice:` trailer names the row: it was matched in order with the `feat(<context>)` commits. */
  readonly byOrder: boolean;
}

/** What a worker's branch is read against. */
export interface RowsOfBranch {
  readonly base: string;
  readonly context: string;
  readonly rows: readonly string[];
}

/**
 * The rows of a worker already committed on its branch since its base, in the order of its rows.
 * A commit names its row by its trailer `Slice: <id>`, which `verify-slice` prints in the commit
 * command. A commit written without it (an older kit, a commit by hand) is matched in order: the
 * rows no trailer names take the `feat(<context>)` commits no trailer marks, one each.
 */
export function rowCommits(directory: string, branch: RowsOfBranch): RowCommit[] {
  const logged = commitsSince(directory, branch.base);
  const named = new Map<string, string>();

  for (const { commit, slices } of logged) {
    for (const row of slices) {
      if (!named.has(row)) {
        named.set(row, commit);
      }
    }
  }

  const unnamed = logged.filter(
    ({ subject, slices }) => slices.length === 0 && subject.startsWith(`feat(${branch.context})`),
  );

  let next = 0;

  return branch.rows.flatMap((row): RowCommit[] => {
    const commit = named.get(row);

    if (commit !== undefined) {
      return [{ row, commit, byOrder: false }];
    }

    const ordered = unnamed[next];

    next += 1;

    return ordered === undefined ? [] : [{ row, commit: ordered.commit, byOrder: true }];
  });
}

/**
 * The commits of the branch's own line since the base, oldest first, merges left out. When the
 * branch holds the base, only the commits made on top of it: those the branch made before it
 * brought the base in are not its descendants, and belong to rows that landed.
 */
function commitsSince(directory: string, base: string): SliceCommit[] {
  const held = runGit(directory, ['merge-base', '--is-ancestor', base, 'HEAD']) !== undefined;

  return sliceCommits(directory, [
    '--reverse',
    '--first-parent',
    '--no-merges',
    ...(held ? ['--ancestry-path'] : []),
    `${base}..HEAD`,
  ]);
}
