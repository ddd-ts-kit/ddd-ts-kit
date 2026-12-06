import { runGit } from '../../commit/run-git';
import { isPlanFile } from './is-plan-file';
import { SLICES_FILE, STORY_PLANS } from './plan-places';

/**
 * The files of the plan a commit holds, the archive with them, by their path from `directory`,
 * where git runs; `prefix` leads from there to the root of the project. None when git cannot
 * read the commit.
 */
export function planFilesAt(directory: string, revision: string, prefix = ''): string[] {
  const paths = [`${prefix}${SLICES_FILE}`, `${prefix}${STORY_PLANS}`];
  const listed = runGit(directory, ['ls-tree', '-r', '--name-only', revision, '--', ...paths]);

  return (listed ?? '').split('\n').filter((file) => file.startsWith(prefix) && isPlanFile(file.slice(prefix.length)));
}
