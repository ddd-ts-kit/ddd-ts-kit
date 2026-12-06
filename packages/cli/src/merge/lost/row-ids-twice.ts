import { idsGivenTwice } from '../../progress/ids-given-twice';
import type { Slice } from '../../progress/slice';
import { placedSlicesIn } from '../../progress/placed-slices-in';
import { slicesIn } from '../../progress/slices-in';
import type { MergeFinding } from './merge-finding';
import type { MergeSides } from './merge-sides';

/**
 * The rows of the slices file at `file` that share their id in the result of a merge, each on its
 * line of the result with the side it came from: two branches gave one number to a row of their
 * own, and each passed alone. An id a side already carried as many times is not the merge's doing.
 */
export function rowIdsTwice(sides: MergeSides, file: string): MergeFinding[] {
  const result = placedSlicesIn(sides.result.get(file) ?? '') ?? [];
  const ours = slicesIn(sides.ours.get(file) ?? '') ?? [];
  const theirs = slicesIn(sides.theirs.get(file) ?? '') ?? [];
  const count = (rows: readonly Slice[], id: string): number => rows.filter((row) => row.id === id).length;
  const merged = result.map(({ row }) => row);

  return idsGivenTwice(merged)
    .filter((id) => count(merged, id) > Math.max(count(ours, id), count(theirs, id)))
    .flatMap((id) => result.filter(({ row }) => row.id === id))
    .map(({ line, row }) => ({
      kind: 'row-id-twice' as const,
      file,
      line,
      side: sideOf(row, ours, theirs),
      text: `#${row.id} ${row.slice}`,
    }));
}

/** The side that holds the row under that id: both, one, or neither when the merge wrote it. */
function sideOf(row: Slice, ours: readonly Slice[], theirs: readonly Slice[]): MergeFinding['side'] {
  const holds = (rows: readonly Slice[]): boolean => rows.some(({ id, slice }) => id === row.id && slice === row.slice);

  if (holds(ours)) {
    return holds(theirs) ? 'both' : 'ours';
  }

  return holds(theirs) ? 'theirs' : 'result';
}
