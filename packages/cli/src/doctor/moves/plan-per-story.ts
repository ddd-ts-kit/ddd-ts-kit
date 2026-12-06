import { placedSlicesIn } from '../../progress/placed-slices-in';
import { SLICES_FILE } from '../../progress/plan-files/plan-places';
import { splitPlan } from '../../progress/split-plan';
import { storyOf } from '../../story/story-of';
import type { Places } from './places';
import type { ProjectFiles } from './project-files';

/** The first row in `slices.md` of each story or milestone: its rows belong in the file of that story. */
export const rowsOfOneFile: Places = (project) => {
  const rows = (placedSlicesIn(project.textOf(SLICES_FILE) ?? '') ?? []).flatMap(({ line, row }) => {
    const code = storyOf(row.id);

    return code === undefined ? [] : [{ line, code }];
  });

  return rows
    .filter(({ code }, index) => rows.findIndex((first) => first.code === code) === index)
    .map(({ line }) => `${SLICES_FILE}:${line}`);
};

/** The rows of `slices.md` moved to `docs/architecture/slices/<code>.md`, and `slices.md` as it is left, or removed. */
export function planPerStory(project: ProjectFiles): ReadonlyMap<string, string | undefined> {
  const split = splitPlan(project.textOf(SLICES_FILE) ?? '', (file) => project.textOf(file));

  if (split === undefined) {
    return new Map();
  }

  return split.removed ? new Map([...split.written, [SLICES_FILE, undefined]]) : split.written;
}
