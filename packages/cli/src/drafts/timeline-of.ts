import type { DraftFile } from './draft-file';
import { DraftTable } from './draft-table';

/** A line of the timeline of `discovery.md`: its number in the `#` column and the line of the file it is on. */
export interface TimelineLine {
  readonly number: number;
  readonly line: number;
  readonly command: string;
  readonly event: string;
  readonly policy: string;
}

/**
 * The lines of the table under `## Timeline` that carry a number; undefined when the draft has
 * no such section, or no table there with the columns `#`, `Command` and `Domain event`.
 */
export function timelineOf(discovery: DraftFile): TimelineLine[] | undefined {
  const section = discovery.section('Timeline');
  const table = DraftTable.allIn(section?.lines ?? []).find((found) => found.has('#', 'command', 'domain event'));

  return table?.rows.flatMap((row) => {
    const number = /^\d+$/.test(table.cell(row, '#')) ? Number(table.cell(row, '#')) : undefined;

    return number === undefined
      ? []
      : [
          {
            number,
            line: row.line,
            command: table.cell(row, 'command'),
            event: table.cell(row, 'domain event'),
            policy: table.cell(row, 'then'),
          },
        ];
  });
}
