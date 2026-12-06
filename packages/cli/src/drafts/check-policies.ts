import type { ContextRow } from './contexts-of';
import type { DraftFinding } from './drafts-report';
import type { Held } from './held';
import type { MapRow } from './map-rows-of';
import { ownersByLine } from './owners-by-line';
import { plainWords } from './plain-words';
import { type Policy, policiesOf } from './policies-of';
import type { TimelineLine } from './timeline-of';

/**
 * A policy of the timeline whose event and command lines belong to two contexts needs a row of
 * the context map between them, in either direction: an error at the line of the policy
 * otherwise. A policy is followed only when its command is one of the `Command` column and each
 * side has exactly one owner (the ownership check reports the others).
 */
export function checkPolicies(
  timeline: Held<readonly TimelineLine[]>,
  contexts: readonly ContextRow[],
  map: Held<readonly MapRow[]>,
): DraftFinding[] {
  const owners = ownersByLine(timeline.holds, contexts);
  const ownerOf = (line: TimelineLine): string | undefined => only(owners.get(line.number) ?? []);

  const related = (one: string, other: string): boolean =>
    map.holds.some((row) => [row.downstream, row.upstream].toSorted().join() === [one, other].toSorted().join());

  return timeline.holds.flatMap((line) =>
    policiesOf(line).flatMap((policy): DraftFinding[] => {
      const [cause, reaction] = sidesOf(policy, line, timeline.holds);
      const upstream = ownerOf(cause);
      const downstream = reaction === undefined ? undefined : ownerOf(reaction);

      if (upstream === undefined || downstream === undefined || upstream === downstream) {
        return [];
      }

      return related(upstream, downstream)
        ? []
        : [
            {
              severity: 'error',
              check: 'policy',
              file: timeline.file,
              line: line.line,
              message: `The policy "${policy.text}" goes from ${upstream} to ${downstream}, and ${map.file} has no row between them.`,
              fix: `Add a row to ${map.file} with ${downstream} downstream of ${upstream}, its pattern and what crosses, or move one of the two lines into the other context.`,
            },
          ];
    }),
  );
}

/** The line of its event (its own when the event names no other) and the line of its command, if the timeline has it. */
function sidesOf(
  policy: Policy,
  line: TimelineLine,
  timeline: readonly TimelineLine[],
): [TimelineLine, TimelineLine | undefined] {
  const named = (cell: string, text: string): boolean => cell !== '' && plainWords(cell) === plainWords(text);

  return [
    timeline.find((other) => named(other.event, policy.event)) ?? line,
    timeline.find((other) => named(other.command, policy.command)),
  ];
}

function only(owners: readonly string[]): string | undefined {
  return owners.length === 1 ? owners[0] : undefined;
}
