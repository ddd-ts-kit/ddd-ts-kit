import type { DraftFile } from './draft-file';
import { plainWords } from './plain-words';

/** A row of the draft context map: the downstream context depends on the upstream one. */
export interface MapRow {
  readonly downstream: string;
  readonly upstream: string;
  readonly line: number;
}

/** The rows of the first table of `context-map.md` with the columns `Downstream` and `Upstream`; undefined when it has none. */
export function mapRowsOf(map: DraftFile): MapRow[] | undefined {
  const table = map.table('downstream', 'upstream');

  return table?.rows
    .map((row) => ({
      downstream: plainWords(table.cell(row, 'downstream')),
      upstream: plainWords(table.cell(row, 'upstream')),
      line: row.line,
    }))
    .filter((row) => row.downstream !== '' && row.upstream !== '');
}
