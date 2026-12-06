import path from 'node:path';
import { isPlanName } from './is-plan-name';
import { ARCHIVED_PLANS } from './plan-places';

/** Whether a file of the plan is in the archive. */
export function isArchivedPlan(file: string): boolean {
  return path.posix.dirname(file) === ARCHIVED_PLANS && isPlanName(path.posix.basename(file));
}
