import type { Slice } from '../../progress/slice';
import { placedSlicesIn } from '../../progress/placed-slices-in';
import type { MergeFinding } from './merge-finding';
import type { MergeSides } from './merge-sides';

type Rows = ReadonlyMap<string, Slice>;
type AllRows = Readonly<Record<'base' | 'ours' | 'theirs' | 'result' | 'fork', Rows>>;

/** A row of one side, with the file of the plan and the line that hold it. */
interface FiledRow {
  readonly row: Slice;
  readonly file: string;
  readonly line: number;
}

/**
 * The rows of the files of the plan at `files` that a merge undid, read as one plan: a row done on
 * one side and not done in the result, a row of one side gone from the result. A row moved from a
 * file to another, as `story-check` archives a story, is the same row. A row one side deleted, or
 * reopened after the base had it done, is that side's decision. For the side brought in, the row
 * is read at `fork` too, the files where the sides parted: a base found on the branch (a landed
 * commit) may hold a row, or a status, that side never took, and what it never held it did not undo.
 */
export function keptRows(
  sides: MergeSides,
  files: readonly string[],
  fork: ReadonlyMap<string, string>,
): MergeFinding[] {
  const filed = { ours: filedRows(sides.ours, files), theirs: filedRows(sides.theirs, files) };

  const rowsAt = (texts: ReadonlyMap<string, string>): Rows =>
    new Map([...filedRows(texts, files)].map(([id, { row }]) => [id, row]));

  const rows = {
    base: rowsAt(sides.base),
    ours: rowsAt(sides.ours),
    theirs: rowsAt(sides.theirs),
    result: rowsAt(sides.result),
    fork: rowsAt(fork),
  };

  return [...new Set([...filed.ours.keys(), ...filed.theirs.keys()])].flatMap((id): MergeFinding[] => {
    const kind = undoneKind(id, rows);
    const side = filed.ours.has(id) ? 'ours' : 'theirs';
    const held = filed[side].get(id);

    return kind === undefined || held === undefined
      ? []
      : [{ kind, file: held.file, line: held.line, side, text: `#${id} ${held.row.slice}` }];
  });
}

/** The rows of the files of the plan a point of the merge holds, by id: the last row that carries it, at the place of the first. */
function filedRows(texts: ReadonlyMap<string, string>, files: readonly string[]): Map<string, FiledRow> {
  const rows = new Map<string, FiledRow>();

  for (const file of files) {
    for (const { line, row } of placedSlicesIn(texts.get(file) ?? '') ?? []) {
      const first = rows.get(row.id);

      rows.set(row.id, { row, file: first?.file ?? file, line: first?.line ?? line });
    }
  }

  return rows;
}

function undoneKind(id: string, rows: AllRows): MergeFinding['kind'] | undefined {
  if (!rows.result.has(id)) {
    return deletedBySide(id, rows) ? undefined : 'row-lost';
  }

  return isUndone(id, rows) ? 'row-not-done' : undefined;
}

function deletedBySide(id: string, { base, ours, theirs, fork }: AllRows): boolean {
  return base.has(id) && (!ours.has(id) || (!theirs.has(id) && fork.has(id)));
}

function isUndone(id: string, { base, ours, theirs, result, fork }: AllRows): boolean {
  const done = (side: Rows): boolean => side.get(id)?.status === 'done';
  const reopened = done(base) && (!done(ours) || (!done(theirs) && done(fork)));

  return (done(ours) || done(theirs)) && !done(result) && !reopened;
}
