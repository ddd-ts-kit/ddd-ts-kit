import { cellsOf } from './cells-of';
import type { Slice } from './slice';

const COLUMNS = ['#', 'context', 'kind', 'slice', 'start with', 'depends on', 'owner', 'status'];

/** One row of a slices table, and the line of the text it is written on, counted from 1. */
export interface PlacedSlice {
  readonly line: number;
  readonly row: Slice;
}

/** The rows of every slices table of a text, in its order, each with its line; undefined without such a table. */
export function placedSlicesIn(text: string): PlacedSlice[] | undefined {
  const lines = text.split('\n');
  const headers = lines.flatMap((line, index) => (isHeader(line) ? [index] : []));

  if (headers.length === 0) {
    return undefined;
  }

  return headers.flatMap((header) => tableRows(lines, header));
}

function isHeader(line: string): boolean {
  return (
    cellsOf(line)
      .map((cell) => cell.toLowerCase())
      .join('|') === COLUMNS.join('|')
  );
}

/** The rows under a header and its separator, up to the first line that is not a row. */
function tableRows(lines: readonly string[], header: number): PlacedSlice[] {
  const end = lines.findIndex((line, index) => index > header + 1 && !line.trim().startsWith('|'));

  return lines
    .slice(header + 2, end === -1 ? undefined : end)
    .map((line, index) => ({ line: header + index + 3, cells: cellsOf(line) }))
    .filter(({ cells }) => cells.length === COLUMNS.length)
    .map(({ line, cells }) => ({ line, row: sliceOf(cells) }));
}

function sliceOf(cells: readonly string[]): Slice {
  const [id = '', context = '', kind = '', slice = '', startWith = '', dependsOn = '', owner = '', status = ''] = cells;

  return {
    id,
    context,
    kind,
    slice,
    startWith,
    dependsOn: dependsOn
      .split(',')
      .map((row) => row.trim())
      .filter((row) => row !== ''),
    owner,
    status: status.toLowerCase(),
  };
}
