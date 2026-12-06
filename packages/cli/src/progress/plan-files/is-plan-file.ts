import path from 'node:path';
import { isPlanName } from './is-plan-name';
import { ARCHIVED_PLANS, SLICES_FILE, STORY_PLANS } from './plan-places';

/** Whether a path from the root of the project is a file of the plan, open or archived; a translation is not. */
export function isPlanFile(file: string): boolean {
  if (file === SLICES_FILE) {
    return true;
  }

  const directory = path.posix.dirname(file);

  return (directory === STORY_PLANS || directory === ARCHIVED_PLANS) && isPlanName(path.posix.basename(file));
}
