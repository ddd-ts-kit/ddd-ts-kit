/** The most events `everyOrderOf` takes: six make 720 orders, a seventh would make 5040. */
export const MOST_EVENTS_IN_EVERY_ORDER = 6;

/**
 * Every order a short list of events may be delivered in, the given one first:
 * `everyOrderOf([placed, paid])` is `[[placed, paid], [paid, placed]]`. Refuses a list longer than
 * `MOST_EVENTS_IN_EVERY_ORDER`: keep the events that write the same line, not a whole history.
 */
export function everyOrderOf<E>(events: readonly E[]): E[][] {
  if (events.length > MOST_EVENTS_IN_EVERY_ORDER) {
    throw new RangeError(
      `everyOrderOf takes at most ${MOST_EVENTS_IN_EVERY_ORDER} events, ${events.length} were given: keep the events that write the same line.`,
    );
  }

  return ordersOf(events);
}

function ordersOf<E>(events: readonly E[]): E[][] {
  if (events.length <= 1) {
    return [[...events]];
  }

  return events.flatMap((first, at) =>
    ordersOf([...events.slice(0, at), ...events.slice(at + 1)]).map((rest) => [first, ...rest]),
  );
}
