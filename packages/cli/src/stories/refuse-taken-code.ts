import { CliError } from '../cli-error';
import { runGit } from '../commit/run-git';

const ORIGIN = 'refs/remotes/origin/';

/** What `story-scope` asks of a story it is about to open on a new branch. */
export interface NewStory {
  readonly story: string;
  /** The branch the worktree would take, which the caller named with `--branch` when `asked`. */
  readonly branch: string;
  readonly asked: boolean;
}

/**
 * Refuses the code of a story that a branch of origin already uses, `story/<code>` in any case:
 * two people starting `US5` on two machines each number rows `US5.01` and meet at the merge. Reads
 * the remote branches as the last fetch left them, since a command that may run offline fetches
 * nothing. The branch the caller named with `--branch` is theirs to resume, not a collision.
 */
export function refuseTakenCode(root: string, request: NewStory): void {
  const own = `story/${request.story.toLowerCase()}`;

  const taken = remoteBranches(root).find(
    (name) => name.toLowerCase() === own && !(request.asked && name === request.branch),
  );

  if (taken !== undefined) {
    const remoteBranch = `origin/${taken}`;

    throw new CliError(
      `The code ${request.story} is taken: ${remoteBranch} uses it (as of the last fetch); two stories under one code number their rows ${request.story}.01 twice and meet at the merge.`,
      `Give this story the next code free in docs/architecture/slices.md; or, if ${remoteBranch} is yours, resume it: \`--branch ${taken}\`.`,
      2,
      { remoteBranch },
    );
  }
}

/** The branches of origin the last fetch left, without the `origin/` they go by. */
function remoteBranches(root: string): string[] {
  return (runGit(root, ['for-each-ref', '--format=%(refname)', ORIGIN]) ?? '')
    .split('\n')
    .filter((ref) => ref !== '')
    .map((ref) => ref.slice(ORIGIN.length));
}
