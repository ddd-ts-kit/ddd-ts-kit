import { AssertionError } from 'node:assert';
import { describe, expect, it } from 'vitest';
import { defineCriteria, stampOf, type IntegrationEvent, type ReadModelWrite } from '@ddd-ts-kit/kernel/application';
import { InMemoryReadModelStore } from '@ddd-ts-kit/kernel/read-model';
import { MOST_EVENTS_IN_EVERY_ORDER, everyOrderOf, expectOrderIndependence, withEachReplayed } from '../src';

type Parcel = { readonly id: string; readonly status: string; readonly deliveries: number };
type ParcelFact = IntegrationEvent<{ readonly parcelId: string }>;

const parcelCriteria = defineCriteria<Parcel>({
  fields: { id: { type: 'string' }, status: { type: 'string' }, deliveries: { type: 'number' } },
  defaultSort: [{ field: 'id', direction: 'asc' }],
  tieBreaker: 'id',
});

const packed = fact('shipping.parcel.packed', '00');
const sent = fact('shipping.parcel.sent', '10');
const received = fact('shipping.parcel.received', '20');

/** Keeps how each parcel stands: every fact says the whole line, under its own stamp. */
class ParcelsProjection {
  constructor(protected readonly parcels: InMemoryReadModelStore<Parcel>) {}

  on(event: ParcelFact): Promise<ReadModelWrite> {
    const id = event.payload.parcelId;

    return this.parcels.upsertIfNewer(id, stampOf(event), () => ({ id, status: event.type, deliveries: 1 }));
  }
}

/** Forgets the stamp of the fact: the last one delivered wins, whenever it happened. */
class LastDeliveredWins extends ParcelsProjection {
  protected delivered = 0;

  override on(event: ParcelFact): Promise<ReadModelWrite> {
    const id = event.payload.parcelId;

    this.delivered += 1;
    const stamp = { eventId: `delivery-${this.delivered}`, occurredAt: new Date(this.delivered) };

    return this.parcels.upsertIfNewer(id, stamp, () => this.line(id, event));
  }

  protected line(id: string, event: ParcelFact): Parcel {
    return { id, status: event.type, deliveries: 1 };
  }
}

/** Says the same of every fact, so any order agrees, and counts a fact delivered twice as two. */
class CountsEachDelivery extends LastDeliveredWins {
  protected override line(id: string): Parcel {
    return { id, status: 'known', deliveries: this.delivered };
  }
}

describe('everyOrderOf', () => {
  it('gives every order of a short list, the given one first', () => {
    expect(everyOrderOf(['a', 'b', 'c'])).toEqual([
      ['a', 'b', 'c'],
      ['a', 'c', 'b'],
      ['b', 'a', 'c'],
      ['b', 'c', 'a'],
      ['c', 'a', 'b'],
      ['c', 'b', 'a'],
    ]);
  });

  it('gives the one order of a single event, and of none', () => {
    expect(everyOrderOf(['a'])).toEqual([['a']]);
    expect(everyOrderOf([])).toEqual([[]]);
  });

  it('takes six events and refuses a seventh, saying how many it was given', () => {
    const six = ['a', 'b', 'c', 'd', 'e', 'f'];

    expect(MOST_EVENTS_IN_EVERY_ORDER).toBe(6);
    expect(everyOrderOf(six)).toHaveLength(720);

    expect(() => everyOrderOf([...six, 'g'])).toThrow(
      new RangeError('everyOrderOf takes at most 6 events, 7 were given: keep the events that write the same line.'),
    );
  });
});

describe('withEachReplayed', () => {
  it('gives one delivery per event, that event arriving twice in a row', () => {
    expect(withEachReplayed(['a', 'b', 'c'])).toEqual([
      ['a', 'a', 'b', 'c'],
      ['a', 'b', 'b', 'c'],
      ['a', 'b', 'c', 'c'],
    ]);

    expect(withEachReplayed([])).toEqual([]);
  });
});

describe('expectOrderIndependence', () => {
  it('passes for a projection that stamps each line, in every order and under every replay', async () => {
    const deliveries: number[] = [];

    await expectOrderIndependence({
      events: [packed, sent, received],
      project: async (events) => {
        deliveries.push(events.length);

        return projected(ParcelsProjection, events);
      },
    });

    expect(deliveries.filter((count) => count === 3)).toHaveLength(1 + 6);
    expect(deliveries.filter((count) => count === 4)).toHaveLength(6 * 3);
  });

  it('names the first order that ends on another read model, and holds both', async () => {
    const proof = expectOrderIndependence({
      events: [packed, sent],
      project: (events) => projected(LastDeliveredWins, events),
    });

    await expect(proof).rejects.toThrow(
      'Delivered as #2 shipping.parcel.sent, #1 shipping.parcel.packed, the events end on another read model than in the order given.',
    );

    await expect(proof).rejects.toBeInstanceOf(AssertionError);

    await expect(proof).rejects.toMatchObject({
      actual: { id: 'parcel-1', status: 'shipping.parcel.packed', deliveries: 1 },
      expected: { id: 'parcel-1', status: 'shipping.parcel.sent', deliveries: 1 },
      operator: 'expectOrderIndependence',
    });
  });

  it('names the replay a projection counts twice, once every order agrees', async () => {
    await expect(
      expectOrderIndependence({
        events: [packed, sent],
        project: (events) => projected(CountsEachDelivery, events),
      }),
    ).rejects.toThrow('Delivered as #1 shipping.parcel.packed, #1 shipping.parcel.packed, #2 shipping.parcel.sent,');
  });

  it('names a domain event by its name, and any other value by its place alone', async () => {
    const last = <E>(events: readonly E[]): E | undefined => events.at(-1);

    await expect(
      expectOrderIndependence({ events: [{ name: 'votes.tally.counted' }, 7], project: last }),
    ).rejects.toThrow('Delivered as #2, #1 votes.tally.counted, the events');

    await expect(expectOrderIndependence({ events: [{ votes: 1 }, null], project: last })).rejects.toThrow(
      'Delivered as #2, #1, the events',
    );
  });
});

function fact(type: string, minute: string): ParcelFact {
  return {
    id: `fact-at-${minute}`,
    type,
    version: 1,
    occurredAt: `2026-01-01T10:${minute}:00.000Z`,
    payload: { parcelId: 'parcel-1' },
  };
}

/** What a new projection keeps of the parcel, over an empty read model, once the events are delivered. */
async function projected(
  Projection: typeof ParcelsProjection,
  events: readonly ParcelFact[],
): Promise<Parcel | undefined> {
  const parcels = new InMemoryReadModelStore(parcelCriteria);
  const projection = new Projection(parcels);

  for (const event of events) {
    await projection.on(event);
  }

  return parcels.get('parcel-1');
}
