import type { DraftFile } from './draft-file';
import { DraftTable } from './draft-table';

/** A line of the timeline of `discovery.md`: its id in the `#` column (`15`, `15b`) and the line of the file it is on. */
export interface TimelineLine {
  readonly id: string;
  readonly line: number;
  readonly command: string;
  readonly event: string;
  readonly policy: string;
}

/**
 * The lines that carry an id, of every table under `## Timeline` with the columns `#`, `Command`
 * and `Domain event` (a timeline split by `###` subheadings included); undefined when the draft
 * has no such section or no such table.
 */
export function timelineOf(discovery: DraftFile): TimelineLine[] | undefined {
  const tables = DraftTable.allIn(discovery.section('Timeline')?.lines ?? []).filter((found) =>
    found.has('#', 'command', 'domain event'),
  );

  return tables.length === 0
    ? undefined
    : tables.flatMap((table) =>
        table.rows
          .filter((row) => /^\d+[a-z]?$/i.test(table.cell(row, '#')))
          .map((row) => ({
            id: table.cell(row, '#').toLowerCase(),
            line: row.line,
            command: table.cell(row, 'command'),
            event: table.cell(row, 'domain event'),
            policy: table.cell(row, 'then'),
          })),
      );
}
