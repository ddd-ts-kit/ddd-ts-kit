import { cellsOf } from '../progress/cells-of';

/** A line of a draft with its number in the file, from 1. */
export interface NumberedLine {
  readonly line: number;
  readonly text: string;
}

/** A row of a table of a draft: its cells and the line of the file it is on. */
export interface DraftRow {
  readonly line: number;
  readonly cells: readonly string[];
}

/** What separates the header of a Markdown table from its rows: `|---|:--:|`. */
const SEPARATOR = /^:?-+:?$/;

/**
 * A Markdown table of a draft, its columns found by the name of their header whatever their
 * order: a column is named by how its header starts, case and backticks aside (`then` finds
 * `Then (policy)`), and a column the table lacks reads as empty cells.
 */
export class DraftTable {
  private constructor(
    readonly line: number,
    private readonly header: readonly string[],
    readonly rows: readonly DraftRow[],
  ) {}

  /** The tables among the lines, in order: a header, its separator, then the rows up to the first line that is no row. */
  static allIn(lines: readonly NumberedLine[]): DraftTable[] {
    const tables: DraftTable[] = [];
    let at = 0;

    while (at < lines.length) {
      const block = rowsFrom(lines, at);
      const [header, separator, ...rows] = block;

      if (header !== undefined && separator !== undefined && separator.cells.every((cell) => SEPARATOR.test(cell))) {
        tables.push(new DraftTable(header.line, header.cells.map(headerName), rows));
      }

      at += Math.max(block.length, 1);
    }

    return tables;
  }

  /** Whether the table has a column for each name. */
  has(...columns: readonly string[]): boolean {
    return columns.every((column) => this.indexOf(column) !== -1);
  }

  /** The cell of the row in the column, trimmed; empty when the table or the row has none. */
  cell(row: DraftRow, column: string): string {
    return row.cells[this.indexOf(column)] ?? '';
  }

  private indexOf(column: string): number {
    return this.header.findIndex((name) => name.startsWith(column));
  }
}

/** The rows that follow each other from `at`; none when the line there is no row. */
function rowsFrom(lines: readonly NumberedLine[], at: number): DraftRow[] {
  const rows: DraftRow[] = [];

  for (const { line, text } of lines.slice(at)) {
    const cells = cellsOf(text);

    if (cells.length === 0) {
      break;
    }

    rows.push({ line, cells });
  }

  return rows;
}

/** `then (policy)` of `` Then (policy) ``. */
function headerName(cell: string): string {
  return cell.replaceAll('`', '').trim().toLowerCase();
}
