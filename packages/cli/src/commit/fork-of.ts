import { runGit } from './run-git';

/** The commit the branch left `since` at, or `since` itself when they share no history. */
export function forkOf(directory: string, since: string): string {
  return runGit(directory, ['merge-base', since, 'HEAD'])?.trim() ?? since;
}
