import { idsGivenTwice } from '../../progress/ids-given-twice';
import type { Slice } from '../../progress/slice';
import { placedSlicesIn } from '../../progress/placed-slices-in';
import { slicesIn } from '../../progress/slices-in';
import type { MergeFinding } from './merge-finding';
import type { MergeSides } from './merge-sides';

/**
 * The rows of the slices file at `file` that share their id in the result of a merge, each on its
 * line of the result with the side it came from: two branches gave one number to a row of their
 * own, and each passed alone. An id is the merge's doing when the result carries it more times
 * than either side did, or on a row of each side; one a side alone already gave twice is not. A
 * row without id shares none.
 */
export function rowIdsTwice(sides: MergeSides, file: string): MergeFinding[] {
  const ours = slicesIn(sides.ours.get(file) ?? '') ?? [];
  const theirs = slicesIn(sides.theirs.get(file) ?? '') ?? [];
  const count = (rows: readonly Slice[], id: string): number => rows.filter((row) => row.id === id).length;

  const result = (placedSlicesIn(sides.result.get(file) ?? '') ?? [])
    .filter(({ row }) => row.id !== '')
    .map(({ line, row }) => ({ line, row, side: sideOf(row, ours, theirs) }));

  const sidesOf = (id: string): Set<MergeFinding['side']> =>
    new Set(result.filter(({ row }) => row.id === id).map(({ side }) => side));

  const merged = result.map(({ row }) => row);

  return idsGivenTwice(merged)
    .filter(
      (id) =>
        count(merged, id) > Math.max(count(ours, id), count(theirs, id)) ||
        (sidesOf(id).has('ours') && sidesOf(id).has('theirs')),
    )
    .flatMap((id) => result.filter(({ row }) => row.id === id))
    .map(({ line, row, side }) => ({
      kind: 'row-id-twice' as const,
      file,
      line,
      side,
      text: `#${row.id} ${row.slice}`,
      id: row.id,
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
