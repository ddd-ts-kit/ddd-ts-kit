/**
 * The deliveries in which one event of the list arrives twice in a row, one per event, the order
 * kept: `withEachReplayed([placed, paid])` is `[[placed, placed, paid], [placed, paid, paid]]`.
 */
export function withEachReplayed<E>(events: readonly E[]): E[][] {
  return events.map((replayed, at) => [...events.slice(0, at + 1), replayed, ...events.slice(at + 1)]);
}
