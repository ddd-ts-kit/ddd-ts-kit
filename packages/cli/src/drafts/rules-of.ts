import type { DraftFile } from './draft-file';
import { DraftTable } from './draft-table';

/** A row of `## Rules and examples`: a rule, the example it accepts and the one it refuses. */
export interface RuleRow {
  readonly line: number;
  readonly rule: string;
  readonly accepted: string;
  readonly refused: string;
}

/**
 * The rows of every table under `## Rules and examples` with the columns `Rule`, `Accepted` and
 * `Refused`, a row of three empty cells left out; undefined when the draft has no such table.
 */
export function rulesOf(discovery: DraftFile): RuleRow[] | undefined {
  const tables = DraftTable.allIn(discovery.section('Rules and examples')?.lines ?? []).filter((found) =>
    found.has('rule', 'accepted', 'refused'),
  );

  return tables.length === 0
    ? undefined
    : tables.flatMap((table) =>
        table.rows
          .map((row) => ({
            line: row.line,
            rule: table.cell(row, 'rule'),
            accepted: table.cell(row, 'accepted'),
            refused: table.cell(row, 'refused'),
          }))
          .filter(({ rule, accepted, refused }) => `${rule}${accepted}${refused}` !== ''),
      );
}
