import type { ContextRow } from './contexts-of';
import { ownedSpans } from './owned-spans';
import type { TimelineLine } from './timeline-of';

/** The contexts whose `Owns` cell names each line of the timeline, in the order of `contexts.md`. */
export function ownersByLine(
  timeline: readonly TimelineLine[],
  contexts: readonly ContextRow[],
): Map<number, string[]> {
  const spans = contexts.map((context) => ({ name: context.name, spans: ownedSpans(context.owns ?? '') ?? [] }));

  return new Map(
    timeline.map(({ number }) => [
      number,
      spans
        .filter((owner) => owner.spans.some(({ from, to }) => from <= number && number <= to))
        .map((owner) => owner.name),
    ]),
  );
}
