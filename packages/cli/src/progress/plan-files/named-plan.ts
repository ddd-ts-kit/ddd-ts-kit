import { SLICES_FILE, STORY_PLANS } from './plan-places';

/** The files rows were read in, as a report names them: by their path when there are two at most, else counted. */
export function namedPlan(files: readonly string[]): string {
  if (files.length === 0) {
    return SLICES_FILE;
  }

  return files.length <= 2 ? files.join(', ') : `${files.length} files of the plan, in ${STORY_PLANS}/`;
}
