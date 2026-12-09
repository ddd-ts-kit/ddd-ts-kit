import type { StoryClosing } from './story-closing';

/** True when the commits without a change reference keep the story open: the regulated profile, or `--strict`. */
export function holdsToChange({ unreferenced, regulated, strict }: StoryClosing): boolean {
  return unreferenced.length > 0 && (regulated || strict);
}
