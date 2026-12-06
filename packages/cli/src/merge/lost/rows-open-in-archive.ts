import { isArchivedPlan } from '../../progress/plan-files/is-archived-plan';
import { placedSlicesIn } from '../../progress/placed-slices-in';
import { SLICE_STATUS } from '../../progress/slice';
import type { MergeFinding } from './merge-finding';
import type { MergeSides } from './merge-sides';

/**
 * The rows not done that the result of a merge holds in the archive of the plan, which neither
 * side held there not done: one side archived a story while the other added or reopened a row of
 * it, and git carried the edit into the archived file. No command lists such a row as open.
 * `prefix` leads from the top of the repository to the project.
 */
export function rowsOpenInArchive(sides: MergeSides, files: readonly string[], prefix: string): MergeFinding[] {
  const archived = files.filter((file) => isArchivedPlan(file.slice(prefix.length)));

  const openIn = (texts: ReadonlyMap<string, string>, file: string) =>
    (placedSlicesIn(texts.get(file) ?? '') ?? []).filter(({ row }) => row.status !== SLICE_STATUS.done);

  return archived.flatMap((file) => {
    const before = new Set([...openIn(sides.ours, file), ...openIn(sides.theirs, file)].map(({ row }) => row.id));

    return openIn(sides.result, file)
      .filter(({ row }) => !before.has(row.id))
      .map(({ line, row }) => ({
        kind: 'row-open-in-archive' as const,
        file,
        line,
        side: 'result' as const,
        text: `#${row.id} ${row.slice} (${row.status})`,
        id: row.id,
      }));
  });
}
