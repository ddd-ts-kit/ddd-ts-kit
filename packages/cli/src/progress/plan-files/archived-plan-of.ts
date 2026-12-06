import { ARCHIVED_PLANS } from './plan-places';

/** The file the plan of a closed story or milestone is archived in, by its code. */
export function archivedPlanOf(code: string): string {
  return `${ARCHIVED_PLANS}/${code}.md`;
}
