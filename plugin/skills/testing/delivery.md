# Events in any order, and delivered twice

Read when filling the order and replay `it.todo` of a projection, an integration event handler
or a process manager, or when reviewing one.

A broker delivers at least once and promises no order across aggregates. The spec a generator
writes names the cases as `it.todo`: for a projection, the same event delivered twice, an older
one delivered late, the fields its event owns, another event arriving first; for an integration
event handler, the same event twice and another fact of the upstream arriving first; for a
process manager, its end arriving before its start.

## A projection: every order and every replay at once

```ts
import { expectOrderIndependence } from '@ddd-ts-kit/testing';

it('ends on the same line in every order of the facts, each delivered twice in turn', async () => {
  await expectOrderIndependence({
    events: [booked, confirmed, completed],
    project: async (events) => {
      const { application, outcomes } = await arrange();

      await application.eventBus.publish(events);

      return outcomes.get('appointment-1');
    },
  });
});
```

- `events`: the facts that write the same lines, in the order they happened. Six at most: three
  are 24 deliveries, four are 120.
- `project`: called once per delivery with the events in the order to deliver. It starts a new
  projection over an empty read model each time (a new world or test application, never the one
  of a `beforeEach`), delivers the list, and answers what the read model keeps, one line or
  several. It may be synchronous.
- It runs the order given, then every other order, then every order with each event delivered
  twice in a row. What `project` answers must equal, each time, what it answered for the order
  given.
- The first delivery that differs fails with an `AssertionError` that names it, each event by its
  place in the order given and its type, with both read models as `actual` and `expected`:
  `Delivered as #2 shipping.parcel.sent, #1 shipping.parcel.packed, the events end on another read model than in the order given.`
- It says that the orders agree, never on what: keep the test of the order given that asserts
  the line. It replaces the order and replay `it.todo` of the projection, each by this one test
  or by a test of its own; never delete one unproven.

A failure is a defect of the projection, never of the test. The two usual ones: a line rewritten
whole from one event, which loses the field another event set, in any order (assign only the
fields the event owns); a stamp per line, under which an older event arriving last is ignored as
a whole and the field only it sets is lost. A test writer changes no production code: report it.

## A handler or a process manager: the same deliveries, your own assertion

A reaction that keeps no read model has nothing to compare; take the deliveries and assert the
effect of each.

| Helper of `@ddd-ts-kit/testing` | Gives |
|---|---|
| `everyOrderOf(events)` | every order of the list, the given one first; a `RangeError` over six events |
| `withEachReplayed(events)` | one delivery per event, that event arriving twice in a row, the order kept |

A test holds no loop (`test/no-logic`): hand the deliveries to `it.each`, each a new world.

```ts
it.each(everyOrderOf([reserved, paid]).map((delivery) => ({ delivery })))(
  'confirms the order once, whichever fact arrives first',
  async ({ delivery }) => {
    const { application, orders } = await arrange();

    await application.eventBus.publish(delivery);

    expect(orders.confirmed('order-1')).toBe(1);
  },
);
```

The whole reference: "Events in any order, and delivered twice" in the README of
`@ddd-ts-kit/testing` (`node_modules/@ddd-ts-kit/testing/README.md`), and
`docs/concepts/delivery-and-idempotency.md` of the kit for why.
