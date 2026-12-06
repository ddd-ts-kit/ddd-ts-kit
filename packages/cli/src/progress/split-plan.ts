import { storyOf } from '../story/story-of';
import { placedSlicesIn } from './placed-slices-in';
import { SLICES_FILE } from './plan-files/plan-places';
import { storyPlanOf } from './plan-files/story-plan-of';
import { appendedPlan } from './appended-plan';
import { storyPlanText } from './story-plan-text';
import { takenRows } from './taken-rows';

/** The plan of `slices.md` written as one file per story or milestone. */
export interface SplitPlan {
  /** The text of each file written, by its path from the root: the file of each story, then `slices.md` as it is left. */
  readonly written: ReadonlyMap<string, string>;
  /** True when nothing but titles and blank lines is left of `slices.md`: it is removed. */
  readonly removed: boolean;
}

/**
 * The rows of `slices.md` and their rule lines, moved to the file of their story or milestone,
 * `docs/architecture/slices/<code>.md`, by the code of their id (`US5` for `US5.03`); the rest of
 * the file stays where it is, a table whose every row moved without its header. A row whose id
 * has no code stays in `slices.md`. A story whose file exists gets its rows in a table after
 * those it has. Undefined when `slices.md` holds no row with a code.
 */
export function splitPlan(text: string, existing: (file: string) => string | undefined): SplitPlan | undefined {
  const codes = [...new Set((placedSlicesIn(text) ?? []).flatMap(({ row }) => storyOf(row.id) ?? []))];

  if (codes.length === 0) {
    return undefined;
  }

  const written = new Map<string, string>();
  let left = text;

  for (const code of codes) {
    const taken = takenRows(left, (id) => storyOf(id) === code);
    const file = storyPlanOf(code);
    const plan = storyPlanText(code, [taken], { from: [SLICES_FILE], to: file });

    left = taken.left;
    written.set(file, appendedPlan(existing(file), plan));
  }

  const removed = left.split('\n').every((line) => line.trim() === '' || /^#\s/.test(line));

  return { written: removed ? written : new Map([...written, [SLICES_FILE, left]]), removed };
}
