import type { ContextRow } from './contexts-of';
import type { DraftFinding } from './drafts-report';
import type { Held } from './held';
import type { MapRow } from './map-rows-of';
import { ownersByLine } from './owners-by-line';
import { plainWords } from './plain-words';
import { type Policy, policiesOf } from './policies-of';
import type { TimelineLine } from './timeline-of';

/** A policy of a line of the timeline, with the line of its event and the line of its command when the timeline has it. */
interface Reaction {
  readonly policy: Policy;
  readonly at: TimelineLine;
  readonly cause: TimelineLine;
  readonly reaction: TimelineLine | undefined;
}

/** What a reaction is judged against: the owners of each line, the map, the discovery as a finding names it. */
interface Around {
  readonly owners: ReadonlyMap<string, readonly string[]>;
  readonly map: Held<readonly MapRow[]>;
  readonly file: string;
}

/**
 * A policy of the timeline whose event and command lines belong to two contexts needs a row of
 * the context map between them, in either direction: an error at the line of the policy
 * otherwise. A policy is followed only when its command is one of the `Command` column, and
 * those that are not are counted in one warning; a side without exactly one owner is left to
 * the ownership check.
 */
export function checkPolicies(
  timeline: Held<readonly TimelineLine[]>,
  contexts: readonly ContextRow[],
  map: Held<readonly MapRow[]>,
): DraftFinding[] {
  const around: Around = { owners: ownersByLine(timeline.holds, contexts), map, file: timeline.file };

  const reactions = timeline.holds.flatMap((line) =>
    policiesOf(line).map((policy) => reactionOf(policy, line, timeline.holds)),
  );

  return [
    ...notFollowed(
      reactions.filter(({ reaction }) => reaction === undefined),
      timeline.file,
    ),
    ...reactions.flatMap((reaction) => crossing(reaction, around)),
  ];
}

/** An error when the reaction goes from one context to another with no row of the map between them. */
function crossing({ policy, at, cause, reaction }: Reaction, { owners, map, file }: Around): DraftFinding[] {
  const ownerOf = (line: TimelineLine): string | undefined => only(owners.get(line.id) ?? []);
  const upstream = ownerOf(cause);
  const downstream = reaction === undefined ? undefined : ownerOf(reaction);

  if (upstream === undefined || downstream === undefined || upstream === downstream) {
    return [];
  }

  const pair = [upstream, downstream].toSorted().join();

  return map.holds.some((row) => [row.downstream, row.upstream].toSorted().join() === pair)
    ? []
    : [
        {
          severity: 'error',
          check: 'policy',
          file,
          line: at.line,
          message: `The policy "${policy.text}" goes from ${upstream} to ${downstream}, and ${map.file} has no row between them.`,
          fix: `Add a row to ${map.file} with ${downstream} downstream of ${upstream}, its pattern and what crosses, or move one of the two lines into the other context.`,
        },
      ];
}

/** The line of its event (its own when the event names no other) and the line of its command, if the timeline has it. */
function reactionOf(policy: Policy, at: TimelineLine, timeline: readonly TimelineLine[]): Reaction {
  const named = (cell: string, text: string): boolean => cell !== '' && plainWords(cell) === plainWords(text);

  return {
    policy,
    at,
    cause: timeline.find((other) => named(other.event, policy.event)) ?? at,
    reaction: timeline.find((other) => named(other.command, policy.command)),
  };
}

/** One warning for the policies whose command is no cell of the `Command` column, at the first of them. */
function notFollowed(reactions: readonly Reaction[], file: string): DraftFinding[] {
  const [first] = reactions;

  return first === undefined
    ? []
    : [
        {
          severity: 'warning',
          check: 'policy',
          file,
          line: first.at.line,
          message: `${reactions.length} ${reactions.length === 1 ? 'policy is' : 'policies are'} not followed, their command being no cell of the Command column: ${reactions.map(({ policy, at }) => `"${policy.text}" (line ${at.id})`).join(', ')}.`,
          fix: 'Write each as whenever <event as in Domain event>, <command as in Command>, so that the check can follow it.',
        },
      ];
}

function only(owners: readonly string[]): string | undefined {
  return owners.length === 1 ? owners[0] : undefined;
}
