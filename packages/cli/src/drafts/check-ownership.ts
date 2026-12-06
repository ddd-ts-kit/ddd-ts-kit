import type { ContextRow } from './contexts-of';
import type { DraftFinding } from './drafts-report';
import type { Held } from './held';
import { ownedSpans } from './owned-spans';
import { ownersByLine } from './owners-by-line';
import type { TimelineLine } from './timeline-of';

/** Where the two drafts the check reads are, as a finding names them. */
interface OwnershipFiles {
  readonly discovery: string;
  readonly contexts: string;
}

/**
 * Each line of the timeline with a domain event belongs to one context of `contexts.md`: none
 * or two is an error at the line of the timeline. A number an `Owns` cell writes that is no line
 * of the timeline is an error at the row of the context, and a cell with no number a warning.
 */
export function checkOwnership(
  timeline: Held<readonly TimelineLine[]>,
  contexts: Held<readonly ContextRow[]>,
): DraftFinding[] {
  const owners = ownersByLine(timeline.holds, contexts.holds);
  const files = { discovery: timeline.file, contexts: contexts.file };

  return [
    ...timeline.holds
      .filter((line) => line.event !== '')
      .flatMap((line) => ownerFindings(line, owners.get(line.number) ?? [], files)),
    ...contexts.holds.flatMap((context) => cellFindings(context, timeline.holds, contexts.file)),
  ];
}

function ownerFindings(line: TimelineLine, owners: readonly string[], files: OwnershipFiles): DraftFinding[] {
  const what = `line ${line.number} of the timeline (${line.event})`;
  const at = { severity: 'error', check: 'ownership', file: files.discovery, line: line.line } as const;

  if (owners.length === 0) {
    return [
      {
        ...at,
        message: `${what} is owned by no context of ${files.contexts}.`,
        fix: `Add ${line.number} to the Owns cell of the context whose language it speaks.`,
      },
    ];
  }

  return owners.length === 1
    ? []
    : [
        {
          ...at,
          message: `${what} is owned by ${owners.length} contexts: ${owners.join(', ')}.`,
          fix: `Keep ${line.number} in the Owns cell of one of them, the one whose rules decide it.`,
        },
      ];
}

function cellFindings(context: ContextRow, timeline: readonly TimelineLine[], file: string): DraftFinding[] {
  const spans = ownedSpans(context.owns ?? '');
  const at = { check: 'ownership', file, line: context.line } as const;

  if (spans === undefined) {
    return [
      {
        ...at,
        severity: 'warning',
        message: `The Owns cell of ${context.name} ("${context.owns ?? ''}") names no line of the timeline.`,
        fix: 'Write the numbers of the # column of the timeline it owns, as 1 to 4, 9.',
      },
    ];
  }

  const numbers = new Set(timeline.map((line) => line.number));
  const written = [...new Set(spans.flatMap(({ from, to }) => [from, to]))];

  return written
    .filter((number) => !numbers.has(number))
    .map((number) => ({
      ...at,
      severity: 'error',
      message: `${context.name} owns ${number}, which is no line of the timeline.`,
      fix: 'Write in its Owns cell the numbers of the # column of the timeline.',
    }));
}
