import type { TimelineLine } from './timeline-of';

/** One reaction of a `Then (policy)` cell: whenever the event happened, the command is given. */
export interface Policy {
  readonly event: string;
  readonly command: string;
  /** The clause as written, for a reader. */
  readonly text: string;
}

/** What opens a policy, in English or in French: `whenever`, `chaque fois que`, `dès que`, `quand`. */
const WHENEVER = /^(?:whenever|chaque\s+fois\s+qu(?:e\s+|')|dès\s+qu(?:e\s+|')|quand\s+)\s*([^,]+),\s*(.+)$/iu;

/** What may open the command after the comma: `then`, `alors`. */
const THEN = /^(?:then|alors)\s+/iu;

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
      const whenever = WHENEVER.exec(clause);

      event = whenever?.[1] ?? event;

      return { event, command: (whenever?.[2] ?? clause).replace(THEN, ''), text: clause };
    });
}
