import { runGit } from '../commit/run-git';
import { projectPaths } from './project-paths';

/** Modified in the index or the working tree since the last commit, a rename as its old path and its new one. */
const MODIFIED = ['diff', '--name-only', '--no-renames', '-z', 'HEAD'];
/** New in the whole repository, named from its root, and not ignored. */
const ADDED = ['ls-files', '--others', '--exclude-standard', '--full-name', '-z', ':/'];

/**
 * The paths not committed yet, relative to the project at `root`, in the whole repository: modified
 * or new and not ignored. Undefined when git cannot tell (not a repository, no commit yet).
 */
export function uncommittedPaths(root: string): string[] | undefined {
  const modified = projectPaths(root, runGit(root, MODIFIED));
  const added = projectPaths(root, runGit(root, ADDED));

  return modified === undefined || added === undefined ? undefined : [...modified, ...added];
}
