import type { TimelineLine } from './timeline-of';

/** One reaction of a `Then (policy)` cell: whenever the event happened, the command is given. */
export interface Policy {
  readonly event: string;
  readonly command: string;
  /** The clause as written, for a reader. */
  readonly text: string;
}

/**
 * The reactions of the policy cell of a line, one per clause between semicolons, as the
 * discover-domain skill writes them: `whenever Order placed, Reserve stock`. A clause without
 * `whenever` reacts to the event of the clause before it, or to the event of its own line.
 */
export function policiesOf(line: TimelineLine): Policy[] {
  let event = line.event;

  return line.policy
    .split(';')
    .map((clause) => clause.trim())
    .filter((clause) => clause !== '')
    .map((clause) => {
      const whenever = /^whenever\s+([^,]+),\s*(.+)$/i.exec(clause);

      event = whenever?.[1] ?? event;

      return { event, command: (whenever?.[2] ?? clause).replace(/^then\s+/i, ''), text: clause };
    });
}
