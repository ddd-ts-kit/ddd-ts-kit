import { CliError } from '../cli-error';
import { gitProcess } from '../merge/git-process';

/**
 * The paths of the checkout that differ from its last commit, staged or not, new files included and
 * the ignored ones left out, as git lists them. Refused outside a repository with a commit.
 */
export function worktreeChanges(worktree: string): string[] {
  const status = gitProcess(worktree, ['status', '--porcelain', '-z', '--untracked-files=all']);

  if (status.status !== 0 || gitProcess(worktree, ['rev-parse', '--verify', '--quiet', 'HEAD']).status !== 0) {
    throw new CliError(
      `${worktree} is not a git checkout with a commit: prepare-row commits on the branch of the worker.`,
      'Give the worktree of the worker with --worktree <path> (`npx ddd-ts-kit worker-scope <context>` creates it).',
    );
  }

  return status.stdout
    .split('\0')
    .filter((entry) => entry.length > 3)
    .map((entry) => entry.slice(3));
}
