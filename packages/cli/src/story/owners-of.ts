import type { StoryClosing } from './story-closing';
import { storyOf } from './story-of';

/** The stories the markers of the rows of other stories belong to, each once, sorted. */
export function ownersOf({ others }: Pick<StoryClosing, 'others'>): string[] {
  return [...new Set(others.flatMap((marker) => marker.attribution.rows.map((id) => storyOf(id) ?? id)))].sort();
}
