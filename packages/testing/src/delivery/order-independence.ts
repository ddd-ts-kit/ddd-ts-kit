/** What `expectOrderIndependence` delivers, in every order. */
export interface OrderIndependence<E, R> {
  /** The events that write the same lines, in the order they happened: six at most. */
  readonly events: readonly E[];
  /** Delivers the events, in the order received, to a new projection over an empty read model, and answers what it keeps. */
  project(events: readonly E[]): R | Promise<R>;
}
