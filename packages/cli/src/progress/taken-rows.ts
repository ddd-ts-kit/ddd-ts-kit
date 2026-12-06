import { cellsOf } from './cells-of';
import { placedSlicesIn } from './placed-slices-in';
import { RULE_LINE } from './rule-line';

/** The rows and rule lines taken out of a file of the plan, and the text it keeps. */
export interface TakenRows {
  /** The text without them; a table whose every row was taken loses its header too. */
  readonly left: string;
  /** The header and separator of the first table a row was taken from; undefined when none was. */
  readonly header: readonly [string, string] | undefined;
  /** The lines of the rows taken, as written. */
  readonly rows: readonly string[];
  /** The rule lines of the rows taken (`- #US5.02: ...`), as written. */
  readonly rules: readonly string[];
}

/** The id of a row whose rows and rule lines are taken. */
export type TakesRow = (id: string) => boolean;

/**
 * Takes out of the text of a file of the plan the rows whose id `takes`, and their rule lines,
 * each as written: what the move to a file per story and the archive of a closed story carry.
 */
export function takenRows(text: string, takes: TakesRow): TakenRows {
  const lines = text.split('\n');
  const rows = (placedSlicesIn(text) ?? []).filter(({ row }) => takes(row.id)).map(({ line }) => line - 1);
  const rules = lines.flatMap((line, index) => (takes(RULE_LINE.exec(line)?.[1] ?? '') ? [index] : []));
  const tables = [...new Set(rows.map((row) => tableStart(lines, row)))];
  const emptied = tables.filter((start) => tableRows(lines, start).every((row) => rows.includes(row)));
  const [first] = tables;

  const dropped = new Set([...rows, ...rules, ...emptied.flatMap((start) => [start, start + 1])]);

  for (const heading of emptiedHeadings(lines, dropped)) {
    dropped.add(heading);
  }

  return {
    left: collapsed(lines.filter((_, index) => !dropped.has(index))).join('\n'),
    header: first === undefined ? undefined : [lines[first] ?? '', lines[first + 1] ?? ''],
    rows: rows.map((index) => lines[index] ?? ''),
    rules: rules.map((index) => lines[index] ?? ''),
  };
}

/** The index of the header of the table that holds the row at `row`: the first line of its block of `|` lines. */
function tableStart(lines: readonly string[], row: number): number {
  let start = row;

  while (start > 0 && isTableLine(lines[start - 1] ?? '')) {
    start -= 1;
  }

  return start;
}

/**
 * The headings below the title whose section held a line taken and keeps none but blank lines: a
 * section of rules whose every line went to the file of its story.
 */
function emptiedHeadings(lines: readonly string[], dropped: ReadonlySet<number>): number[] {
  const headings = lines.flatMap((line, index) => (/^#{2,6}\s/.test(line) ? [index] : []));

  return headings.filter((heading, order) => {
    const end = headings[order + 1] ?? lines.length;
    const section = Array.from({ length: end - heading - 1 }, (_, index) => heading + 1 + index);

    return (
      section.some((index) => dropped.has(index)) &&
      section.every((index) => dropped.has(index) || (lines[index] ?? '').trim() === '')
    );
  });
}

/** The indexes of the rows of the table that starts at `start`. */
function tableRows(lines: readonly string[], start: number): number[] {
  return Array.from({ length: tableLength(lines, start) - 2 }, (_, index) => start + 2 + index).filter(
    (index) => cellsOf(lines[index] ?? '').length > 0,
  );
}

/** How many lines the table that starts at `start` holds, header and separator counted. */
function tableLength(lines: readonly string[], start: number): number {
  const end = lines.findIndex((line, index) => index > start && !isTableLine(line));

  return (end === -1 ? lines.length : end) - start;
}

function isTableLine(line: string): boolean {
  return line.trim().startsWith('|');
}

/** The lines with no run of more than one blank line: where a table or a section was taken out. */
function collapsed(lines: readonly string[]): string[] {
  return lines.filter((line, index) => line.trim() !== '' || (lines[index - 1] ?? '').trim() !== '');
}
