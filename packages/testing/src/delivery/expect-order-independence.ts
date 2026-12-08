import { AssertionError } from 'node:assert';
import { isDeepStrictEqual } from 'node:util';
import { everyOrderOf } from './every-order-of';
import type { OrderIndependence } from './order-independence';
import { withEachReplayed } from './with-each-replayed';

/** An event and its place, from one, in the order given. */
interface Placed<E> {
  readonly event: E;
  readonly place: number;
}

/**
 * Proves that a projection ends on the same read model however its events are delivered. The
 * events are projected in the order given, then in every other order, then in every order with
 * each event delivered twice in a row: what `project` answers must equal, each time, what it
 * answered for the order given. Throws an AssertionError at the first delivery that differs,
 * which names it, each event by its place in the order given and its type. Three events are 24
 * deliveries, four are 120, and `everyOrderOf` refuses more than six.
 */
export async function expectOrderIndependence<E, R>(proof: OrderIndependence<E, R>): Promise<void> {
  const expected = await proof.project(proof.events);
  const orders = everyOrderOf(proof.events.map((event, at): Placed<E> => ({ event, place: at + 1 })));

  for (const delivery of [...orders, ...orders.flatMap(withEachReplayed)]) {
    const actual = await proof.project(delivery.map(({ event }) => event));

    if (!isDeepStrictEqual(actual, expected)) {
      throw new AssertionError({
        message: `Delivered as ${delivery.map(named).join(', ')}, the events end on another read model than in the order given.`,
        actual,
        expected,
        operator: 'expectOrderIndependence',
      });
    }
  }
}

function named({ event, place }: Placed<unknown>): string {
  const label = labelOf(event);

  return label === undefined ? `#${place}` : `#${place} ${label}`;
}

/** The type of an integration event, or the name of a domain event. */
function labelOf(event: unknown): string | undefined {
  if (typeof event !== 'object' || event === null) {
    return undefined;
  }

  const labels: unknown[] = [Reflect.get(event, 'type'), Reflect.get(event, 'name')];

  return labels.find((label): label is string => typeof label === 'string');
}
