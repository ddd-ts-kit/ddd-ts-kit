import { STORY_PLANS } from './plan-places';

/** The file that holds the plan of a story or milestone, by its code: `docs/architecture/slices/US5.md`. */
export function storyPlanOf(code: string): string {
  return `${STORY_PLANS}/${code}.md`;
}
