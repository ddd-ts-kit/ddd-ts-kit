import type { DraftFile } from './draft-file';
import { plainWords } from './plain-words';

/** A row of the table of `contexts.md`: the context it names and what it owns of the timeline. */
export interface ContextRow {
  /** As the other drafts name it: `ordering`. */
  readonly name: string;
  readonly line: number;
  /** The cell `Owns (events of the timeline)` as written (`1 to 4, 9`); undefined when the table has no such column. */
  readonly owns: string | undefined;
}

/** The contexts of the first table of `contexts.md` with a `Context` column; undefined when it has none. */
export function contextsOf(contexts: DraftFile): ContextRow[] | undefined {
  const table = contexts.table('context');
  const owns = table?.has('owns') === true;

  return table?.rows
    .filter((row) => table.cell(row, 'context') !== '')
    .map((row) => ({
      name: plainWords(table.cell(row, 'context')),
      line: row.line,
      owns: owns ? table.cell(row, 'owns') : undefined,
    }));
}
