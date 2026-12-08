**English** · [Français](README.fr.md)

# @ddd-ts-kit/testing

Readable tests without mocks: test data builders, given / when / then scenarios for
aggregates, an in-memory harness for handlers, an end-to-end harness over HTTP and the event
bus, and contract suites that hold fakes and real adapters to the same behaviour. Business
logic is tested with no infrastructure at all, and the same builders carry to the tests that
run the whole application.

```
npm i -D @ddd-ts-kit/testing
```

| Entry | Holds | Imports |
|---|---|---|
| `@ddd-ts-kit/testing` | builders, scenarios, `createTestBuses`, `InMemoryRepository`, `earlierVersionOf`, `expectOrderIndependence` | no runner, no library |
| `@ddd-ts-kit/testing/faker` | generated data for builders | `@faker-js/faker` (optional peer) |
| `@ddd-ts-kit/testing/e2e` | HTTP client, `settled`, `eventually`, `collectEvents`, `pending` | Node only: no HTTP framework, no container |
| `@ddd-ts-kit/testing/contracts` | contract suites of the kernel ports, `ContractSuite` to write another | the runner you pass |
| `@ddd-ts-kit/testing/vitest` | `decorators()`, the Vite plugin that lets Vitest run standard decorators, and `decoratorCoverage()` | Node only; runs the `tsc` of the project |
| `@ddd-ts-kit/testing/coverage` | `governedCoverage()`, `governedJestCoverage()`, `unaffectedContexts()`: the coverage the runner measures and its floor, read from `ddd-ts-kit.config.json` | Node only |
| `@ddd-ts-kit/testing/budget`, `/budget/vitest`, `/budget/jest` | the time budget of each level of specs, read from `ddd-ts-kit.config.json`, and the reporters that hold each spec file to it | Node only; the runner |
| `@ddd-ts-kit/testing/setup/vitest`, `/setup/jest` | the setup file of the runner: before each test, the sequences start again at 1 and the data generator at its seed | the runner (`vitest`, an optional peer; the `beforeEach` Jest makes global) |
| `@ddd-ts-kit/testing/mutation` | `governedMutation()`: what Stryker mutates, the ignorer of the kit that leaves the texts of refusals out, the static mutants ignored and the floor, read from `ddd-ts-kit.config.json` | Node only |

The main entry, `/contracts` and `/e2e` follow the
[test levels](../../docs/ARCHITECTURE.md#7-test-levels); the builders serve every level, and the
other entries are set up once in the runner config:

![The four test levels and what the package gives each one: given / when / then, givenEvents, givenProcess and expectRefusal for a domain spec; createTestBuses, InMemoryRepository and the execution context builders for an application spec; the contract suites for an adapter spec, run on the fake and on the real adapter; startTestServer, the HTTP client, expectProblem, collectEvents and eventually for an end-to-end spec. The same builders feed every level, and the vitest, coverage and faker entries are set up once in the runner config](https://raw.githubusercontent.com/ddd-ts-kit/ddd-ts-kit/main/docs/assets/diagrams/testing-package-overview.svg)

## A first test

One aggregate, its builder and two scenarios, in one file for the reading (a project gives the
aggregate its file under `domain/` and the builder its file under `test/builders/`):

<!-- checked sample -->
```ts
import { AggregateRoot, DomainRefusal, NamedDomainEvent } from '@ddd-ts-kit/kernel';
import { Builder, given, resetSequences, sequence, type Defaults } from '@ddd-ts-kit/testing';
import { beforeEach, expect, it } from 'vitest';

// The model under test.
const OrderingCodes = { OrderAlreadyPaid: 'ORDER_ALREADY_PAID' } as const;

class OrderAlreadyPaid extends DomainRefusal {
  readonly code = OrderingCodes.OrderAlreadyPaid;

  static forOrder(orderId: string) {
    return OrderAlreadyPaid.refusal(`Order ${orderId} is already paid.`, { orderId });
  }
}

class OrderPaid extends NamedDomainEvent('ordering.order.paid') {
  constructor(
    aggregateId: string,
    occurredAt: Date,
    readonly amount: number,
  ) {
    super(aggregateId, occurredAt);
  }
}

class Order extends AggregateRoot {
  private paid = false;

  private constructor(
    id: string,
    readonly amount: number,
  ) {
    super(id);
  }

  static place(id: string, amount: number): Order {
    return new Order(id, amount);
  }

  get isPaid(): boolean {
    return this.paid;
  }

  pay(at: Date): void {
    if (this.paid) {
      throw OrderAlreadyPaid.forOrder(this.id);
    }

    this.paid = true;
    this.record(new OrderPaid(this.id, at, this.amount));
  }
}

// The builder: valid defaults once, then methods named in the ubiquitous language.
const at = new Date('2026-03-01T10:00:00.000Z');

interface OrderProps {
  readonly id: string;
  readonly amount: number;
  readonly paid: boolean;
}

class OrderBuilder extends Builder<OrderProps, Order> {
  protected defaults(): Defaults<OrderProps> {
    return { id: sequence('order'), amount: 30, paid: false };
  }

  protected construct(props: OrderProps): Order {
    const order = Order.place(props.id, props.amount);

    if (props.paid) {
      order.pay(at);
    }

    return order;
  }

  paid(): this {
    return this.with('paid', true);
  }
}

const anOrder = (): OrderBuilder => new OrderBuilder();

// The specs: one intention, then the facts it recorded or the refusal.
beforeEach(() => {
  resetSequences();
});

it('records the payment of a placed order', () => {
  given(anOrder())
    .when((order) => order.pay(at))
    .thenEvents([{ name: 'ordering.order.paid', amount: 30 }]);
});

it('refuses to pay an order twice', () => {
  given(anOrder().paid())
    .when((order) => order.pay(at))
    .thenError('ORDER_ALREADY_PAID', { orderId: 'order-1' })
    .thenState((order) => expect(order.isPaid).toBe(true));
});
```

No database, no container, no mock: the second test reads "given a paid order, when it is paid,
then it is refused with `ORDER_ALREADY_PAID`, and it is still paid". The sections below take
each piece in turn.

## Builders

A builder declares valid defaults once; a test states only what matters to the rule it checks.
Every step returns a new, immutable builder, so a base builder can be shared between tests.

For an aggregate, write a class: its methods are named in the ubiquitous language, and
`construct` goes through the public API, so a test can never start from an invalid state.

```ts
// contexts/ordering/test/builders/order.builder.ts
import { Builder, sequence, type Buildable, type Defaults } from '@ddd-ts-kit/testing';

interface OrderProps {
  id: string;
  customer: Customer;
  lines: readonly Line[];
  paid: boolean;
}

class OrderBuilder extends Builder<OrderProps, Order> {
  protected defaults(): Defaults<OrderProps> {
    return { id: sequence('order'), customer: aCustomer(), lines: [aLine()], paid: false };
  }

  protected construct(props: OrderProps): Order {
    const order = Order.place(props.id, props.customer, props.lines);
    if (props.paid) {
      order.pay();
    }
    return order;
  }

  placedBy(customer: Buildable<Customer>): this {
    return this.with('customer', customer);
  }

  withLine(line: Buildable<Line>): this {
    return this.adding('lines', line);
  }

  paid(): this {
    return this.with('paid', true);
  }
}

export const anOrder = (): OrderBuilder => new OrderBuilder();
```

```ts
const order = anOrder().paid().withLine(aLine().with('sku', 'sku-1')).build();
const orders = anOrder().placedBy(aCustomer().named('Ada')).buildMany(3);
```

![How a builder makes its value: the defaults declared once and what the test stated are merged by props(), which draws each sequence, lazy and generated value and builds each nested builder; build() hands the properties to construct, which goes through the public API and gives an aggregate valid by construction, and buildRequest(), a method the project writes on its own builder, gives the request payload of an end-to-end spec from the same properties](https://raw.githubusercontent.com/ddd-ts-kit/ddd-ts-kit/main/docs/assets/diagrams/testing-package-builder.svg)

For plain data (payloads, DTOs, simple value objects) the functional form is enough. It gives
the generic `with(key, value)` and `withMany(partial)`, both checked against the properties:

```ts
import { defineBuilder, lazy, sequence } from '@ddd-ts-kit/testing';

export const aLine = defineBuilder<Line>({
  defaults: { sku: sequence('sku'), quantity: 1 },
});

export const anEmail = defineBuilder<{ value: string }, Email>({
  defaults: { value: sequence('email', (n) => `user${n}@example.com`) },
  build: ({ value }) => Email.create(value),
});

aLine().with('quantity', 3).build(); // { sku: 'sku-1', quantity: 3 }
```

- A builder is accepted wherever a value is: `.with('customer', aCustomer().named('Ada'))`,
  and inside arrays: `.with('lines', [aLine(), { sku: 'pen', quantity: 2 }])`.
- `sequence('order')` yields `order-1`, `order-2`... at each build; `lazy(() => new Date())`
  computes a default at each build. A value given with `with` consumes nothing.
- Plain data (an object literal, a list) is copied at each build, in the defaults and in what
  `with` was given: changing a built value never changes the next one. An instance of a class (a
  `Date`, a value object, an aggregate) is handed as it is.
- A test does not depend on the ones before it: the runner config `init` writes lists the setup
  entry of the package, `setupFiles: ['@ddd-ts-kit/testing/setup/vitest']` or
  `setupFilesAfterEnv: ['@ddd-ts-kit/testing/setup/jest']`, which calls `restartTestData()` before
  each test: every sequence starts again at 1 and the data generator of `/faker` at its seed.
  Without the entry, call `resetSequences()` in `beforeEach`, as the sample above does.
- What a build needs is a property of the builder's props. A step copies the builder without
  running its constructor: a field declared `private` or `readonly` follows the copy, a JavaScript
  `#private` field does not and throws a `TypeError` when the copy reads it, so a builder class
  declares none.
- The class form keeps `with`, `withMany` and `adding` protected on purpose: the public
  surface of an aggregate builder is the language of the domain, not its property names.

Instead of creating the whole object in every test, where the one value the rule depends on is
lost among the others, and where a new argument of `Order.place` breaks every test:

```ts
const order = Order.place('order-1', { id: 'customer-1', name: 'Grace Hopper' }, [{ sku: 'sku-1', quantity: 1 }]);
order.pay();
```

write what the test is about, and let the builder hold the rest in one place:

```ts
const order = anOrder().paid().build();
```

## Generated data

```
npm i -D @faker-js/faker
```

<!-- checked sample -->
```ts
import { defineBuilder, sequence } from '@ddd-ts-kit/testing';
import { generated } from '@ddd-ts-kit/testing/faker';

// From the domain of the context.
interface CustomerProps {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly birthDate: Date;
}

declare class Customer {
  static register(props: CustomerProps): Customer;
}

export const aCustomer = defineBuilder<CustomerProps, Customer>({
  defaults: {
    id: sequence('customer'),
    name: generated((faker) => faker.person.fullName()),
    email: generated((faker) => faker.internet.email().toLowerCase()),
    birthDate: generated((faker) => faker.date.birthdate({ mode: 'age', min: 18, max: 90 })),
  },
  build: (props) => Customer.register(props),
});

aCustomer().build();                              // a different, valid customer at each build
aCustomer().with('email', 'ada@example.com');     // stated: the rule under test depends on it
```

The defaults are generated yet valid: each generator is constrained to what the domain accepts
(an adult, a lower-case address), and `build` still goes through `Customer.register`.

**The rule: generated data for the fields a test does not care about, explicit values for
what the rule under test depends on.** A test never asserts a generated value it did not
state, and never relies on a generated value falling on the right side of a rule.

Instead of leaving the value the rule is about to the generator, so that the test passes
because of a default nobody reads:

```ts
it('lets an adult buy wine', () => {
  const customer = aCustomer().build();                               // adult because the default says so today
  expect(customer.mayBuy(wine, today)).toBe(true);
});
```

state it, with a date the reader can check:

```ts
it('lets an adult buy wine', () => {
  const customer = aCustomer().with('birthDate', new Date('2008-05-01')).build();
  expect(customer.mayBuy(wine, new Date('2026-05-01'))).toBe(true);  // 18 on that day
});
```

Every `generated` value is drawn from one generator per test file, `dataGenerator()`. Its seed
comes from `TEST_SEED`, else it is random, and it is always known (`dataGenerator().seed`):

<!-- checked sample -->
```ts
// vitest setup file
import { beforeEach, onTestFailed } from 'vitest';
import { reportSeedOnFailure } from '@ddd-ts-kit/testing/faker';

reportSeedOnFailure({ beforeEach, onTestFailed });
// under a failed test: Generated data seed: 1837264. Replay this file with TEST_SEED=1837264.
```

| Call | Does |
|---|---|
| `generated((faker) => value)` | a default or a `with` value drawn at each build |
| `dataGenerator()` | the current generator: `seed`, `faker`, `restart()` |
| `createDataGenerator({ seed?, locales?, referenceDate? })` | a generator of its own; relative dates are computed from a fixed `referenceDate`, so a seed replays them too |
| `useDataGenerator(generator)` | makes `generated` draw from it, for instance a fixed seed in one suite |
| `reportSeedOnFailure(runner, log?)` | prints the seed under each failed test |

## Scenarios

```ts
import { given, scenario } from '@ddd-ts-kit/testing';

it('records the payment of a placed order', () => {
  given(anOrder().withLine(aLine().with('quantity', 2)))
    .when((order) => order.pay())
    .thenEvents([{ name: 'ordering.order.paid', amount: 30 }]);
});

it('refuses to pay an order twice', () => {
  given(anOrder().paid())
    .when((order) => order.pay())
    .thenError('ORDER_ALREADY_PAID')
    .thenNoEvent()
    .thenState((order) => expect(order.status).toBe('paid'));
});
```

`given` takes an aggregate or its builder and leaves the events of the arrangement aside, so only
the events of `when` are asserted; it reads them and takes nothing off the aggregate. Outside a
scenario, `recordedBy(aggregate)` reads what an aggregate recorded and has yet to announce
(`expect(recordedBy(order)).toEqual([new OrderPlaced('o-1', at)])`), and
`withoutRecordedEvents(aggregate)` hands the aggregate with none, for a builder that arranges a
state through intentions. An aggregate has no method for either: its version and its events are
the infrastructure's. `scenario(() => aggregate)` is
the same with the arrangement as a function, replayed from a fresh aggregate at each `when`, as
`given(builder)` is. An aggregate already built is given to one `when`: a second `when` on the same
`given(aggregate)` would act on what the first one left, and throws a `TypeError` that says so.

| Assertion | Passes when |
|---|---|
| `thenEvents([...])` | exactly these events, in order; each described by its name, its class, or the properties that matter: a subset at any depth, an object of a list included (a list is read position by position and has the expected number of items). A matcher names at least one property: `{}` is refused, since any event would match it |
| `thenEventNames([...])` | exactly these names, in order |
| `thenNoEvent()` | nothing was recorded |
| `thenError(code)`, `thenError(code, facts)` | the action refused with that code, whatever the class of the error, carrying these facts when given (it may carry others) |
| `thenError(ErrorClass, code?)` | the action threw an instance of that class: for an error that is one class, as 0.2 wrote them |
| `thenState((aggregate) => ...)` | your own assertions on the aggregate pass |

Failures are `AssertionError`s of `node:assert` with the expected and recorded events side by
side, so they read well under any runner. An error raised by `when` is never swallowed: every
assertion but `thenError` fails on it. Once `thenError` asserted it, the others read what the action
left behind, the events recorded before the throw included: `.thenError('ORDER_ALREADY_PAID').thenNoEvent()`
is a refusal that recorded nothing. When `when` (or the arrangement) is asynchronous, the
chain is a promise: `await given(order).when(async (o) => ...).thenEventNames([...])`.

### An event-sourced aggregate

`givenEvents(rehydrate, events)` rebuilds the aggregate by replaying its history, without a
database, and the scenario goes on as above: one command, then the events it recorded or the
refusal.

```ts
givenEvents((id, history) => AttendanceRecord.rehydrate(id, history), [opened, noShowNoted, noShowNoted])
  .when((record) => record.noteNoShow('appointment-9', now))
  .thenEvents([NoShowNoted, AttendanceRecordBarred]);
```

`expectSnapshotEquivalence({ events, rehydrate, policy, state })` proves the snapshots of an
aggregate: for every version of the history, the aggregate rebuilt from the snapshot its policy
would store and the events after it has the state and the version of the full replay.

## Process steps

```ts
import { givenProcess } from '@ddd-ts-kit/testing';

givenProcess<DeadlineState>(undefined)
  .when((current) => deadlines.requested(booked, current))
  .thenState({ appointmentId: 'appointment-1', confirmBefore: '2026-03-01T12:00:00.000Z' })
  .thenTimeouts([{ name: 'deadline', at: deadline }])
  .thenCommands([]);
```

A step of a process manager is a function of its state and of what happened: `givenProcess(state)`
(or `undefined` for an instance that does not exist) runs it and asserts its decision without a
store, a queue or a bus. `thenIgnored()`, `thenState(state)`, `thenCommands([...])` (each by its
class or by the properties that matter), `thenTimeouts([...])`, `thenCancelled([...])` and
`thenEnded()` chain; a failure is an `AssertionError` that reads as the one of a scenario does: a
sentence, then the commands or the timeouts expected and decided side by side, and where they
differ, positions counted from 1 (`command 1.invoiceId: expected 'invoice-2', decided 'invoice-1'`).

## Events in any order, and delivered twice

A broker delivers at least once and promises no order across aggregates, so a projection ends on
the same read model however its events arrive. `expectOrderIndependence` proves it without naming
each order by hand:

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

`events` are the facts that write the same lines, in the order they happened. `project` delivers
the list it receives to a new projection over an empty read model and answers what the read model
keeps, one line or several: here `arrange` starts a test application that holds the projection
and the fake of its port, an `InMemoryReadModelStore`, as the other tests of the spec do. It is
called for the order given, then for every order, then for every order with each event delivered
twice in a row, and what it answers must equal, each time, what it answered for the order given.
The first delivery that differs fails with an `AssertionError` that names it, each event by its
place in the order given and its type, and holds both read models as `actual` and `expected`:
`Delivered as #2 shipping.parcel.sent, #1 shipping.parcel.packed, the events end on another read model than in the order given.`
Three events are 24 deliveries, four are 120. The law says the orders agree, not on what: a test
of the order given still asserts the line.

| Helper | Gives |
|---|---|
| `everyOrderOf(events)` | every order of the list, the given one first; a `RangeError` over `MOST_EVENTS_IN_EVERY_ORDER`, six events (720 orders, a seventh would make 5040) |
| `withEachReplayed(events)` | one delivery per event, that event arriving twice in a row, the order kept |

Both serve a reaction that keeps no read model, an integration event handler or a process
manager: `for (const delivery of everyOrderOf([booked, cancelled]))` delivers each order to new
fakes, and the test asserts the outcome it expects of all.

## Refusals

A business refusal is known by its code, and carries its facts as data: a test asserts both,
never a message and never the class of one refusal.

```ts
import { expectRefusal } from '@ddd-ts-kit/testing';

expectRefusal(() => calendar.slotFor('consultation', startsAt, now), 'BOOKING_TOO_LATE', { notice: 120 });
expectRefusal(Email.create('ada@'), 'INVALID_EMAIL');
await expectRefusal(() => commands.execute(command), 'SLOT_TAKEN', { calendarId: 'calendar-1' });
```

`expectRefusal(subject, code, facts?)` reads an action, which it runs, a `Result`, or an error
already caught. A promise, the one an action returns or one given in its place
(`await expectRefusal(commands.execute(command), 'SLOT_TAKEN')`), is awaited and what it answers is
read the same way, a `Result` included: the assertion is then a promise to await. It answers the
error, and fails with an `AssertionError` that names what was refused instead, or the facts
that differ, one line each. The facts given must be carried with those values; the refusal may
carry others.

The code is any string. A caller that names the codes it may expect has the compiler check each
one and the editor complete it: `expectRefusal<SchedulingCode>(() => appointment.cancel(at), 'APPOINTMENT_ENDED')`,
and `expectProblem<SchedulingCode | KitCode>(response, { status: 409, code: 'SLOT_TAKEN' })` end to end. A
member of a code list needs no type argument: `expectRefusal(() => Email.create(raw), KitCodes.InvariantViolation)`.

Instead of asserting the wording of a message, which breaks when it is rephrased, or the class
of the error, which says nothing of its facts and is not what a client reads:

```ts
expect(() => order.pay(at)).toThrow('Order order-1 is already paid.');
expect(() => order.pay(at)).toThrow(OrderAlreadyPaid);
```

assert the code, stable for every client, and the facts the refusal carries:

<!-- checked sample -->
```ts
import { DomainRefusal } from '@ddd-ts-kit/kernel';
import { expectRefusal } from '@ddd-ts-kit/testing';

const OrderingCodes = { OrderAlreadyPaid: 'ORDER_ALREADY_PAID' } as const;

class OrderAlreadyPaid extends DomainRefusal {
  readonly code = OrderingCodes.OrderAlreadyPaid;

  static forOrder(orderId: string) {
    return OrderAlreadyPaid.refusal(`Order ${orderId} is already paid.`, { orderId });
  }
}

const order = {
  id: 'order-1',
  pay(): void {
    throw OrderAlreadyPaid.forOrder(this.id);
  },
};

expectRefusal(() => order.pay(), 'ORDER_ALREADY_PAID', { orderId: 'order-1' });
```

## Handlers

```ts
import { createTestBuses, InMemoryRepository, snapshots } from '@ddd-ts-kit/testing';

// domain/repositories/order.repository.ts: the port is an abstract class
export abstract class OrderRepository extends Repository<Order> {}

// test/fakes/in-memory-order.repository.ts: the fake implements the port, it never extends it
class InMemoryOrderRepository extends InMemoryRepository<Order> implements OrderRepository {
  constructor() {
    super(snapshots({ toSnapshot: (order) => order.toSnapshot(), fromSnapshot: Order.rehydrate }));
  }
}

it('places an order and announces it', async () => {
  const { commandBus, domainEvents, dispatching, eventBus, clock, ids, publishedEvents } = createTestBuses();
  const orders = dispatching(new InMemoryOrderRepository());
  const publisher = new OrderPlacedPublisher(eventBus, ids);

  domainEvents.on('ordering.order.placed', (event) => publisher.handle(event));
  commandBus.register(PlaceOrder, new PlaceOrderHandler(orders, ids, clock));

  const id = await commandBus.execute(new PlaceOrder('sku-1'));

  expect(orders.count()).toBe(1);
  expect(publishedEvents('ordering.order.placed')).toMatchObject([{ payload: { orderId: id } }]);
});
```

The handler only saves: `await this.orders.save(order); return order.id;`. `dispatching(fake)`
gives the fake what the application gives every repository: once `save` (or any method handed
the aggregate) resolved, the events the aggregate recorded are handed over to `domainEvents`.

![A handler spec on createTestBuses: the spec executes a command on the command bus, which runs it in the unit of work; the real handler saves into the repository fake wrapped by dispatching, which keeps a copy while the recorded events wait; once the handler has returned, domainEvents hands the events to a before-commit handler, which publishes an integration event on the in-memory event bus; when execute has resolved, the spec reads the state of the fake and the published events](https://raw.githubusercontent.com/ddd-ts-kit/ddd-ts-kit/main/docs/assets/diagrams/testing-package-handler-spec.svg)

A handler spec has the production timing. `commandBus` runs every command in `unitOfWork`
(an `InMemoryUnitOfWork`), as the bus of the application does: the events of every save wait
until the command handler has returned, then are dispatched in recording order, and
`execute` resolves once the handlers of both phases ran. A handler that fails in the
`before-commit` phase rejects `execute`, and a failed command leaves nothing in the fakes, as a
transaction that rolls back: `InMemoryRepository`, the outbox, read model, process, checkpoint,
snapshot and event stores in memory undo what it wrote (a `RollbackMap` does it for a fake of
your own), and the aggregates it saved are given back. `eventBus.published` keeps what a handler
published straight on the bus: the bus stands for a broker, which no transaction covers; in the
application a publisher writes to the outbox instead. Called outside a command,
`orders.save(order)` dispatches before it resolves.

```ts
domainEvents.on('ordering.order.placed', (event) => board.refresh(event.aggregateId), { phase: 'after-commit' });

await commandBus.execute(new PlaceOrder('sku-1'));       // resolves even when the handler above failed

expect(domainEvents.afterCommitFailures).toEqual([]);    // { error, event } of each failure, the last hundred
```

With `createTestApplication` of `@ddd-ts-kit/di` there is nothing to call: the fake given for a
repository port announces to `app.domainEvents` with the same timing, and the declared domain
event handlers react, each in its phase.

`InMemoryRepository` is a fake, not a mock: a working repository over a Map that keeps its own
copy of what is saved (through `snapshots({ toSnapshot, fromSnapshot })` or `{ clone }`) and
enforces optimistic concurrency on `version`, raising `ConcurrencyError` (code
`CONCURRENCY_CONFLICT`). Assert its state with `all()` and `count()`.

The fake of a tenant-scoped aggregate is confined as its adapter is: `super(snapshots({ ... }),
{ confinedTo: scope })` keeps every read and every write to the tenant of the work in progress in
`scope`. A tenant finds, lists and counts what it saved only, a save under an id another tenant
holds is refused with `ConcurrencyError`, an elevation widens reads and no write, and work that
names no tenant is refused (`NoCurrentTenantError`). It passes `tenantIsolationContract`, and
`generate repository` writes it so for a tenant-scoped aggregate, with a scope that defaults to
`oneTenantScope()`, the work of a member of `acme`: a spec about one tenant builds the fake alone,
a spec about a leak between tenants hands it the `executionScope` of its harness and changes
tenant with `asTenant`.

### A fake, not a mock

Instead of a mock, which checks the calls the handler made and nothing of their effect:

```ts
const orders = { findById: vi.fn(), save: vi.fn() };
await new PlaceOrderHandler(orders, ids, clock).execute(new PlaceOrder('sku-1'));
expect(orders.save).toHaveBeenCalledTimes(1); // still green if the order could never be read back
```

run the real handler through the bus on a fake, and assert what is true afterwards:

<!-- checked sample -->
```ts
import { AggregateRoot, Repository } from '@ddd-ts-kit/kernel';
import { Command, type Clock, type CommandHandler, type IdGenerator } from '@ddd-ts-kit/kernel/application';
import { createTestBuses, InMemoryRepository, snapshots } from '@ddd-ts-kit/testing';
import { expect, it } from 'vitest';

// From the domain of the context.
interface OrderSnapshot {
  readonly id: string;
  readonly sku: string;
}

declare class Order extends AggregateRoot {
  static place(id: string, sku: string, at: Date): Order;
  static rehydrate(snapshot: OrderSnapshot): Order;
  toSnapshot(): OrderSnapshot;
}

abstract class OrderRepository extends Repository<Order> {}

// From the application layer: the use case under test.
class PlaceOrder extends Command<string> {
  constructor(readonly sku: string) {
    super();
  }
}

class PlaceOrderHandler implements CommandHandler<PlaceOrder> {
  constructor(
    private readonly orders: OrderRepository,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(command: PlaceOrder): Promise<string> {
    const order = Order.place(this.ids.next(), command.sku, this.clock.now());

    await this.orders.save(order);

    return order.id;
  }
}

// From test/fakes/: a working repository, held to the same contract suite as the adapter.
class InMemoryOrderRepository extends InMemoryRepository<Order> implements OrderRepository {
  constructor() {
    super(snapshots({ toSnapshot: (order) => order.toSnapshot(), fromSnapshot: Order.rehydrate }));
  }
}

it('places an order', async () => {
  const { commandBus, dispatching, domainEvents, ids, clock } = createTestBuses();
  const orders = dispatching(new InMemoryOrderRepository());
  const heard: string[] = [];

  domainEvents.on('ordering.order.placed', async (event) => void heard.push(event.aggregateId));
  commandBus.register(PlaceOrder, new PlaceOrderHandler(orders, ids, clock));

  const id = await commandBus.execute(new PlaceOrder('sku-1'));

  expect((await orders.findById(id))?.toSnapshot()).toEqual({ id, sku: 'sku-1' });
  expect(heard).toEqual([id]);
});
```

The mock breaks when the handler calls another method of the port for the same effect, and stays
green when the saved order cannot be found again; the fake does neither. The
[`test/no-mocks`](../eslint-plugin/docs/rules/test-no-mocks.md) rule reports `vi.fn`,
`vi.mock` and their kin in the tests of a context.

### When a handler of an event fails

`eventBus.publish` runs every handler of the event, then rejects with the failure of a single
handler as it is, so a spec asserts its class or its `code`
(`rejects.toMatchObject({ code: 'CONCURRENCY_CONFLICT' })`); several failures come together in
an `AggregateError`.

### A background job enqueued by an earlier version

The worker reads a stored payload with the schema of the job before each run, and `enqueue`
reads it too: a payload of an earlier shape cannot be enqueued through the class of this
version. `earlierVersionOf(Job)` is the job as an earlier version declared it, its name and a
schema that reads any payload, so that a spec enqueues that payload and shows the job dead:
`jobQueue.enqueue(earlierVersionOf(ClearCalendarBackgroundJob), { calendarId: 'calendar-1' })`,
then `INVALID_JOB_PAYLOAD` at the next run. See [Background jobs](../../docs/concepts/background-jobs.md).

### Who is acting

`createTestBuses()` also gives `executionScope` and `actorContext`, the two doubles of the
kernel kept together, for the fakes and adapters that stamp audit columns or scope by tenant.
The default is the user `test-user`, correlation `test-correlation`, origin `test`.

```ts
import { aSession, anExecutionContext, createTestBuses, scoped } from '@ddd-ts-kit/testing';

const { executionScope } = createTestBuses({ executionContext: anExecutionContext().as(ada).build() });
const orders = new DrizzleOrderRepository(database, executionScope, clock);

await orders.save(order); // stamped by ada, in her tenant
await scoped(executionScope, anExecutionContext().as(bob).ofTenant('globex'), () => orders.findById(order.id));
```

| Builder | Default | Says |
|---|---|---|
| `aSession()` | a user of its own, opened with a password at the test epoch, never expiring | `of(actor)`, `identifiedBy`, `issuedAt`, `expiringAt`, `authenticatedBy`, `withSecondFactor`, `impersonatedBy`, `inLocale`, `inTimeZone`, `withExtensions` |
| `anExecutionContext()` | the work of a user of its own, origin `test`, correlation of its own | `as(actor)`, `inSession(session)`, `ofTenant`, `elevatedOver(tenants, reason?)`, `correlatedBy`, `causedBy`, `from(origin)`, `dueBy`, `inLocale`, `withExtensions` |

Both are classes on `Builder`, immutable like every builder, and accept a builder wherever an
actor or a session is expected (`aSession().of(anActor().withRole('accountant'))` with the
actor builder of `@ddd-ts-kit/auth/testing`). `scoped(scope, context, work)` runs a block in a
context given as a value or as a builder, with any `ExecutionScope`; `asTenant(scope, 'acme',
work)` runs it as a member of a tenant, `oneTenantScope()` is a scope fixed on the work of a member
of one tenant (`acme` unless named), and `elevatedOver('all')` builds the context of platform
staff under an elevation, without the audit entry `acrossTenants` writes.

## End to end

The whole application, real adapters included, driven from the outside: requests in, responses
and integration events out. Nothing here knows the HTTP framework or how the application is
composed; `start` says it.

<!-- checked sample -->
```ts
import { createServer, type RequestListener } from 'node:http';
import { listenOnRandomPort, startTestServer } from '@ddd-ts-kit/testing/e2e';
import { afterAll } from 'vitest';

// From the project: its composition root, its HTTP framework, a token of the test identity provider.
declare function composeApplication(): object;
declare function expressApp(app: object): RequestListener;
declare const testToken: string;

const app = composeApplication();                   // the composition root of main.ts
const server = await startTestServer({
  start: () => listenOnRandomPort(createServer(expressApp(app))),
  // Fastify: async () => ({ url: await fastify.listen({ port: 0 }), close: () => fastify.close() })
  headers: { authorization: `Bearer ${testToken}` },
});
afterAll(() => server.close());
```

| Call | Does |
|---|---|
| `createHttpClient(baseUrl)` | the client alone, for a server the project starts itself: what the `test/e2e/support/start-application.ts` of a generated project uses, on its own `composeApplication(persistence, options)` |
| `client.get / post / put / patch / delete` | JSON in, `{ status, headers, body }` out; `body` is parsed when the content type is JSON, text otherwise; a 4xx or 5xx is a response, not an exception |
| `client.post(path, body, { headers })`, `client.withHeaders(headers)` | headers for one call, or a client for another caller |
| `expectStatus(response, 201)` | hands the response back, or fails showing the body, where the API says why |
| `expectProblem(response, { status, code, facts })` | asserts an RFC 9457 `application/problem+json` answer and returns the document; `code` and `facts` are optional, and `facts` names the facts the document must expose, as JSON writes them (a date is its ISO text). When it fails, it shows what was expected, what was received and the body, where the API says why |
| `settled(sources, { timeoutMs = 2000, intervalMs = 10 })` | resolves as soon as every source counts no pending work; when the time is up, fails naming each source still pending, how much it holds and how much of it failed |
| `eventually(assertion, { timeoutMs = 2000, intervalMs = 20 })` | retries until the assertion passes; when the time is up, fails quoting the last error |
| `pending(body)` | holds an acceptance scenario written before its code: passes while an assertion of `body` fails, fails once `body` passes (remove the wrapper) or stops on anything but an assertion (the scenario is broken); `it('#US5.02 AC1 ...', pending(async () => { ... }))`. An assertion is read by its shape, never by `instanceof Error`: an `AssertionError` of `node:assert`, which Jest loads in another realm than the spec, or a failed matcher of Vitest or Jest, also as the cause of the failure of `eventually`. A wait `until` or `settled` gives up fails as an assertion, so a scenario that waits for a projection or for the outbox is held like any other |
| `collectEvents(subscriber, types)` | records published integration events: `received(type?)`, `waitFor(type, predicate?, options?)`, `stop()` |

The assertions are those of `node:assert`: they read the same under any runner.

**Wait for what a request left behind, never a fixed time.** What happens after the answer (the
outbox relayed, the handlers it reaches, what they store in turn) is awaited with `settled`,
then asserted at once. Each source counts its pending work, from the moment it is started until
it has finished: the `stats()` of an outbox store are such a count, since a record stays pending
while the relay publishes it and the handlers it reaches run. The `test/e2e/support/start-application.ts`
of a generated project offers it as `application.settled()`, on the outbox of its database. A use case
no route reaches, started by the handler of an integration event of an upstream, is started as the
relay of that upstream would start it: `await application.publish([event])`, the event built from its
declaration in the published language, then `await application.settled()`.

<!-- checked sample -->
```ts
import type { OutboxStore } from '@ddd-ts-kit/events';
import { collectEvents, expectStatus, settled, type HttpClient } from '@ddd-ts-kit/testing/e2e';
import type { IntegrationEventSubscriber } from '@ddd-ts-kit/kernel/application';
import { expect } from 'vitest';

// From the project: the client of the application, its outbox and where its events are heard.
declare const client: HttpClient;
declare const outbox: OutboxStore;
declare const events: IntegrationEventSubscriber;

const issued = collectEvents(events, ['billing.invoice.issued']);

expectStatus(await client.post('/invoices', { customerId: 'customer-1' }), 201);
await settled({ outbox: () => outbox.stats() }); // "Still pending after 2000 ms: outbox: 1 (1 failed, waiting for a retry)"

expect(issued.received('billing.invoice.issued')).toHaveLength(1);
```

`settled` knows only the sources it is given: what a broker server delivers to its consumers
after the relay handed it over is awaited with `collectEvents(...).waitFor`, and a projection
read through the API with `eventually`.

**Arrange through the API.** An end-to-end test creates its state the way a client would,
never by writing rows. The builder that gives the aggregate to unit tests gives the request
payload here, from the same properties and the same vocabulary:

```ts
class OrderBuilder extends Builder<OrderProps, Order> {
  // defaults(), construct() and the methods of the ubiquitous language, as above

  buildRequest(): PlaceOrderRequest {
    const { customer, lines } = this.props();   // the defaults and what the test stated, resolved
    return { customerId: customer.id, lines };
  }
}

const { body: order } = expectStatus(await client.post<OrderView>('/orders', anOrder().withLine(aLine()).buildRequest()), 201);
```

**Reset between tests.** The harness names the contract and leaves the implementation to the
project and its driver:

<!-- checked sample -->
```ts
import type { DatabaseReset } from '@ddd-ts-kit/testing/e2e';
import { beforeEach } from 'vitest';

// PostgreSQL, with any client exposing `query`: every table of the application schemas.
export function truncateAllTables(db: { query(sql: string): Promise<{ rows: { name: string }[] }> }, schemas: string[]): DatabaseReset {
  return {
    async reset() {
      const { rows } = await db.query(
        `select quote_ident(schemaname) || '.' || quote_ident(tablename) as name
           from pg_tables where schemaname in (${schemas.map((schema) => `'${schema}'`).join(', ')})`,
      );
      if (rows.length > 0) {
        await db.query(`truncate ${rows.map((row) => row.name).join(', ')} restart identity cascade`);
      }
    },
  };
}

declare const database: DatabaseReset; // truncateAllTables(pool, ['ordering', 'billing']), made once

beforeEach(() => database.reset());
```

## Three levels with the same vocabulary

One rule, "an order that is already paid cannot be paid again", at three of the four
[test levels](../../docs/ARCHITECTURE.md#7-test-levels) (the adapter level is the contract
suites, below). The builder is the same; only what runs underneath changes.

```ts
// 1. Domain: the aggregate alone. Milliseconds, no double.
it('refuses to pay an order twice', () => {
  given(anOrder().paid())
    .when((order) => order.pay(at))
    .thenError('ORDER_ALREADY_PAID');
});

// 2. Application: the real handler through the bus, fakes for the ports.
it('refuses to pay an order twice', async () => {
  const orders = new InMemoryOrderRepository();
  const app = createTestApplication({ modules: [orderingModule], fakes: [fake(OrderRepository, orders)] });
  const order = anOrder().paid().build();
  await orders.save(order);

  await expect(app.commandBus.execute(new PayOrder(order.id))).rejects.toMatchObject({ code: 'ORDER_ALREADY_PAID' });
  expect(app.eventBus.published).toEqual([]);
});

// 3. End to end: HTTP, the real database and broker, generated data, state made through the API.
it('refuses to pay an order twice', async () => {
  const events = collectEvents(broker, [OrderPaid]);
  const { body: order } = expectStatus(await client.post<OrderView>('/orders', anOrder().buildRequest()), 201);
  expectStatus(await client.post(`/orders/${order.id}/payment`), 204);

  expectProblem(await client.post(`/orders/${order.id}/payment`), { status: 409, code: 'ORDER_ALREADY_PAID' });

  await events.waitFor(OrderPaid, (event) => event.payload.orderId === order.id);
  await eventually(async () => expect((await client.get<OrderView>(`/orders/${order.id}`)).body.status).toBe('paid'));
  expect(events.received(OrderPaid)).toHaveLength(1);
});
```

Level 2 uses `createTestApplication` and `fake` of `@ddd-ts-kit/di`: the port, an abstract
class, is what the fake is bound under. With another container,
`createTestBuses()` above gives the same buses to register the handler on. At level 3 the
customer of `anOrder()` is generated, the order line is whatever the default says, and the
only values the test states are the ones the rule depends on: the order is paid, then paid
again.

When several specs of a context repeat the arrangement of level 2, the test application or
the buses with the same fakes, it is written once in `test/worlds/` of the context:
`npx ddd-ts-kit generate test-world <context>` writes `a<Name>World({ now, idPrefix, given })`,
which builds every fake of `test/fakes/`, lets `given` store what the spec starts from, and
returns each fake under the name of its port ([Testing strategy, worlds](../../docs/concepts/testing-strategy.md#worlds)).

## Contract suites

A fake is only worth trusting if it behaves like the adapter it stands for. Each suite takes
the runner's functions and a factory, and is run against both.

![One contract suite, two subjects: repositoryContract runs the same tests against the in-memory fake, which the handler specs use, and against the Drizzle adapter on a real database, which production uses; both implement the repository port of the domain, so what a handler spec proves on the fake holds for production](https://raw.githubusercontent.com/ddd-ts-kit/ddd-ts-kit/main/docs/assets/diagrams/testing-package-contract-suite.svg)

<!-- checked sample -->
```ts
// contexts/ordering/test/integration/order-repository.contract.spec.ts
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { AggregateRoot, Repository } from '@ddd-ts-kit/kernel';
import type { InMemoryRepository } from '@ddd-ts-kit/testing';
import { repositoryContract } from '@ddd-ts-kit/testing/contracts';

// From the context and its test folder.
interface Line {
  readonly sku: string;
  readonly quantity: number;
}

declare class Order extends AggregateRoot {
  addLine(line: Line): void;
  toSnapshot(): object;
}

declare const anOrder: () => { build(): Order };
declare const aLine: () => { build(): Line };
// The fake of the Handlers section: it extends InMemoryRepository, it never extends the port.
declare class InMemoryOrderRepository extends InMemoryRepository<Order> {
  constructor();
}
declare function freshDrizzleRepository(): Promise<Repository<Order>>;

const runner = { describe, it, expect, beforeEach, afterEach };
const options = {
  createAggregate: () => anOrder().build(),
  mutate: (order: Order) => order.addLine(aLine().build()),
  idOf: (order: Order) => order.id,
  stateOf: (order: Order) => order.toSnapshot(),
};

repositoryContract(runner, { ...options, name: 'InMemoryOrderRepository', createRepository: () => new InMemoryOrderRepository() });
repositoryContract(runner, { ...options, name: 'DrizzleOrderRepository', createRepository: () => freshDrizzleRepository() });
```

| Suite | Holds |
|---|---|
| `repositoryContract` | save then find, unknown id, update, isolation of the stored copy, optimistic concurrency (any error with code `CONCURRENCY_CONFLICT` and reason `stale-write`), and with `createAggregateTaking` a new aggregate that takes a unique value of another refused with code `CONFLICT`, nothing stored, and with `createAggregateAgain` a new aggregate saved several times at once: one save writes it and the others are refused with code `CONCURRENCY_CONFLICT`, never for its unique value, and with `createRepositoryInUnitOfWork` a stale write replayed in its unit of work: inside one `run`, the save of a copy somebody else wrote since is refused with code `CONCURRENCY_CONFLICT` and reason `stale-write`, then a fresh load sees the other write, its save is accepted, and the run commits both changes |
| `tenantIsolationContract` | one repository under a strategy of tenant isolation: what a tenant saved is hidden from another; another tenant saving under the same id leaves it untouched, by an update or (given `createAggregateAgain(aggregate)`, a new aggregate under the same id) by an insert; platform staff elevated over every tenant write nothing, and read the other tenant's aggregate when `elevatedReads` is true (shared tables, row-level security); a write of work that names no tenant is refused (`NoCurrentTenantError`) and a read is refused or finds nothing. Without `mutate`, the case of the update under a held id stays pending. `createRepository(scope)` reads the tenant from the scope it is given, on storage where the tenants `acme` and `globex` exist. To prove row-level security itself, run it against a repository that writes no tenant condition |
| `eventBusContract` | any `EventBus` provider: routing by type, several subscribers, unsubscribe, exact envelope round trip (`traceparent`, `correlationId`, `tenantId`), an event received as JSON carries it and never the object that was published (a `Date` of the payload as its text), handler failure surfaces. Redeliveries are accepted; return `settle()` from `createBus` for providers that deliver asynchronously |
| `unitOfWorkContract` | any `UnitOfWork`, called through `run` without a command bus: domain events wait for the end and are dispatched before the commit, so handlers see every save and what they write, the outbox included, commits with it; a failure in a save, in the work, in a handler or in the commit (a deferred constraint) leaves nothing behind, and so does a nested `run` that failed although the work caught its failure; run inside the unit of work of another database it opens its own, both phases around its own commit; `after-commit` handlers run once the rows are committed, never otherwise. An adapter not built on `unitOfWorkOver` fails here |
| `outboxStoreContract` | any outbox store: order, limit, lease, concurrent claims, published, failed, postponed without an attempt, dead, `retryDead`, purge; with `carriesTenant: true`, the tenant of each event kept |
| `processedEventStoreContract` | any `ProcessedEventStore`: once per consumer and event, also under concurrent deliveries |
| `eventStoreContract` | any `EventStore`: a stream created at version 0 and read back in order, numbered from 1, with its type, shape version, data, metadata and instant; an append at a version the stream no longer has (behind or ahead) refused with `CONCURRENCY_CONFLICT`, reason `stale-write`, and nothing kept of it; one of two appends at the same version through; streams numbered apart; the whole store read in the order of the appends, positions rising from 1, after a position and within a limit; `head()`; with `createTenantStore`, a stream kept to the tenant of its first append from whatever version it is read, work that names no tenant refused before it reads or appends, an aggregate of another tenant answered as an unknown id |
| `eventStoreUnitOfWorkContract` | a transactional `EventStore` with the outbox of its database under one `UnitOfWork`: the stream and the outbox records published for its events commit together; nothing left in the outbox for an append rolled back, nor for one refused by a concurrency conflict. `createStoreInUnitOfWork()` answers `{ unitOfWork, store, outbox }` |
| `processStoreContract` | any `ProcessStore` of process managers: an instance as saved (JSON state, armed timeouts, end), a version that is not the next one refused with `CONCURRENCY_CONFLICT`, reason `stale-write`, one of two first saves winning, with `createUnitOfWork` nothing left by a rolled back save, and with `createStoreInTenant` an instance hidden from another tenant, two tenants each with an instance under the same key, and work that names no tenant refused |
| `jobStoreContract` | any `JobStore` of background jobs: due jobs earliest first and each to one claim, delayed jobs, idempotency keys scoped by tenant (two tenants never share one), a job already kept under the same id answered as a duplicate and left as it was added, the tenant and the subject `find` shows, the lease and its heartbeats, reports heard only from the claim that holds the job (progress, checkpoint handed to the next attempt, success, retry, dead and revived, release), a lease never handed twice (a job released or revived is claimed under a new one, and the run left behind is not heard), cancellation of a waiting and of a running job, purge. With `createUnitOfWork` (over the same context as the store just created), a job added, cancelled or revived in a unit of work that rolls back is left as it was, and one that commits is added, cancelled or revived. The claims ask for a lease of 30 s |
| `cacheContract` | any `Cache`: round trip of every shape of value, a copy of its own (a value changed after it was written or after it was read is not what the cache holds), a value given back as JSON carries it (a `Date` as its text), isolation of entries, deletion, time to live |
| `cachePurgerContract` | any `CachePurger` with its shared cache (`store`, `holds`): a tag purges what it names and nothing else, a kind reaches each element, the tenants stay apart, purging is idempotent |
| `lockContract` | any `Lock`: one holder at a time also under concurrent requests, release, expiry, a late release ignored, growing fencing token, `waitMs` |
| `jobSchedulerContract` | any `JobScheduler`: registration and description, a duplicate name and an unreadable schedule refused, `runNow` (also for a disabled job, an unknown name rejected), nothing by time before `start` or after `stop`, no overlap by default, a failing job answered `failed` with its code while the others go on, the execution context of a run |
| `loggerContract` | any `Logger`: every level with its message and fields of every shape, level and message that no field forges, children that add their fields and nest, fields read at each entry, an entry below the level dropped without reading a field, `isLevelEnabled` answering what is written (for a child too), no throw on a circular field or a getter that throws, at the top of the fields included; an `Error` passed as a field written as its description (`type`, `code` of a `DomainError`, `message`, own `stack`, `cause`, eight errors deep at most), its message replaced when the logger scrubs unless it is a `DomainError`; every entry in the sink once `flush()` resolves, and what is logged afterwards written like the others and in the sink after a second flush. `createLogger({ level, fields, scrubMessages })` answers the logger and `lines()`, what its sink received as `{ level, message, fields }`. One capability flag, `redacts`, for a logger that hides field names: `createLogger` then also receives `redact`, and a name added there is hidden whatever its case, at the top of an entry and one level below, in the fields of an entry, of a child and read at each entry, with the credential keys. `InMemoryLogger` takes the three options, records the fields as given, and passes the rest of the suite |
| `criteriaContract` | any translator of criteria, the in-memory evaluator included: a table of criteria and the ids each answers, in order, over eight fixed rows. Every operator on every type it applies to, decimals as numbers, instants to the millisecond and across zones, case and the characters a `LIKE` would trip on, nulls under each operator, `and`, `or`, `not` and what a negation does to a null, sorts with ties and nulls in both directions, offset pages with their total, every sort walked by cursor one and two rows at a time, the four kinds of access scope, and hostile values. `createReadModel(rows)` answers `{ search(scopedCriteria) }` over exactly those rows, read with `criteriaContractDefinition` |
| `readModelStoreContract` | any `ReadModelTable` under `TableReadModelStore`: rows of every type round trip, the current row handed to a later event, an event applied once, never one older than the row, order by event id at the same instant and by version when given, concurrent writes ending on the latest, deletions that last and leave their trace under a key the table does not hold yet (the older creation delivered after it is stale, also when both arrive at once), a deleted row that keeps no data (`stored`, which reads the table beside the store) and frees a unique value (`uniqueTitle`), writers that insert one row at once of which one takes it and none is refused for the unique value they all write, in the table and in the copy of a rebuild, one of several rows that take a unique value at once and the others refused, listing by criteria and scope, and `ProjectionRebuild`: rebuilt from the source alone, no event lost while it exports (on a row already copied and on one not yet), stale and new events after the swap, deletions during and before it (of a row not copied yet, of a key never held), a failed export leaving the table as it was, the table still itself after two rebuilds. `createTableInUnitOfWork()` answers `{ table, unitOfWork }`; `SourceOfTruth` is the fake of the source |
| `readModelContract` | the read model port a context declares over `ReadModelStore<Row>`, on rows of its own, fake or adapter (`generate read-model` writes the spec): a row read back as written, nothing for an unknown key or a change that answers nothing, an event delivered twice or older than the row ignored, a deletion an older event does not undo, also when the deletion is delivered first, under a key not held yet, a search that lists the rows held and none removed; with `change(row)`, the current row handed to a later event and what it writes kept (pending without it). `createStore()` answers the store, `createRow(key)` a valid row |
| `readModelTablesContract` | the read model table of every ORM package and the trace of a deleted row, on PostgreSQL: what `ReadModelTables` says of a listed table is what its store says before its first trace, the same state from the same reading, and a table found ready takes a trace; the verdict follows the columns the store maps, whatever else the table holds (a key that is not the primary key, a tenant column, a column the database fills), and names what no migration opens (a part of the primary key, an identity or a generated column, a table that is not there); the migration of a refusal, run as it is and twice, makes the table ready and touches nothing else; its validation holds no lock that stops readers (`pg_locks`); a constraint not validated or checking something else is a warning, and one of the kit's name that only looks like the kit's is read as another check and never dropped by the migration; a field of a domain that refuses NULL is refused, another check on a field and a view are warnings; a table that cannot be read is told under its name while the others are read; a table nobody lists is never read; the start refused or reported. `createTables()` answers `{ table, execute, transaction }`, the table of the package over a `ReadModelTableShape`; `tenantColumn`, `renamedStamps` and `definition` say what its definition names |
| `readModelRowsContract` | the rows half of `readModelStoreContract`, for a store without a rebuild yet (`@ddd-ts-kit/opensearch`): the same rows, order, deletion, writes at once and search cases, without `ProjectionRebuild`. `createTable()` answers `{ table }` |
| `fileStorageContract` | any `FileStorage`: content round trip with size, media type and checksum, several mebibytes streamed, a write beyond `maxBytes` refused leaving the previous content, keys that could leave their place refused, deletion, copy, move, listing by prefix, signed download and upload links that expire, refuse a changed signature or another media type, and are never signed for more than an hour, a download served as an attachment even without a name. `follow` sends a request to a link: `fetch` by default, `followServed(storage)` for a storage the application serves |
| `rateLimiterContract` | any `RateLimiter`: limit, `remaining` and `retryAfterMs`, refused calls not counted, sliding window, isolation of keys, concurrent calls |

The cache, lock, rate limiter and file storage suites also take `elapse(ms)`, which makes time
pass for the subject: advance the clock it reads, or really wait when the time is a server's. The job
scheduler suite takes it from `createScheduler`, with the scheduler and the scope it runs its
jobs in: `{ scheduler, scope, elapse }`. It asks for a few seconds at most, with jobs of every
second.

The unit of work suite takes `createUnitOfWork`, called before each test, which answers a
`UnitOfWorkUnderContract` over an empty table and an empty outbox:
`{ unitOfWork, outbox, insert(id), insertRefusedAtCommit(id), ids(), committedIds?(), close?() }`.
The table holds an identifier under a primary key and a reference to a row of the same table
that the database checks at commit only (a deferred constraint): `insertRefusedAtCommit` writes
a row the commit refuses. Give `committedIds`, what another connection sees, where the
database serves several connections: the suite then also proves that the rows of a
`before-commit` handler are invisible from outside the transaction and visible to the
`after-commit` handlers.

The repository suite takes `createRepositoryInUnitOfWork`, called before each test of the
replay, which answers a `RepositoryInUnitOfWork`:
`{ unitOfWork, repository, elsewhere, whereItRuns?(), close?() }`. `repository` reads and
writes through the unit of work, in its transaction inside `run`; `elsewhere` is the same
storage as somebody else reaches it, outside the unit of work and on a connection of its own:
each of its saves is committed when it resolves. The suite opens a `run`, loads an aggregate,
lets `elsewhere` change it and commit, and holds the reason `stale-write` to its promise: the
save of the stale copy is refused, and the same run loads again, sees the other write, saves,
and ends with both changes stored. Give `whereItRuns`, where a statement of the unit of work
runs (`txid_current()` and `pg_backend_pid()` on PostgreSQL): the suite then also proves that
the accepted save ran where the run began, never in a transaction opened behind its back.
Give the option where the storage serves several connections, a real server and not PGlite,
which is one session; without it these cases are not run, and without `mutate` they stay
pending. In memory, one `InMemoryRepository` is both `repository` and `elsewhere`, with an
`InMemoryUnitOfWork`. The cases run at the isolation the unit of work opens its transactions
at: above READ COMMITTED, PostgreSQL gives the transaction up and there is nothing to replay
([Persistence](../../docs/tools/persistence.md#optimistic-concurrency-and-one-contract-for-the-fake-and-the-adapter)).

The suites use only `describe`, `it`, `beforeEach`, `expect(...).toBe` and `toEqual`
(`afterEach` is optional), which the globals of vitest and jest both provide: that part of a
runner is the `ContractRunner` type.

A package that holds a port of its own publishes its contract on the same base, `ContractSuite`:
a subject created anew before each test and closed after it when it has a `close()` and the runner
an `afterEach`, and `it`, `expect`, `afterEach` bound to the runner.
`holds(condition, otherwise)` asserts what is no value to compare, and fails with the sentence
that says what the adapter did: the author of an adapter reads `the key is still refused after
its holder released it`, never `expected false to be true`. The suites of the package are written
so.

<!-- checked sample -->
```ts
import { ContractSuite, type Awaitable, type ContractRunner } from '@ddd-ts-kit/testing/contracts';

// The port the package holds.
export interface Geocoder {
  locate(address: string): Promise<{ readonly latitude: number; readonly longitude: number } | undefined>;
}

export function geocoderContract(runner: ContractRunner, options: { name: string; createGeocoder(): Awaitable<Geocoder> }): void {
  new GeocoderSuite(runner, () => options.createGeocoder()).describe(`${options.name} (geocoder contract)`);
}

class GeocoderSuite extends ContractSuite<Geocoder> {
  protected tests(): void {
    this.it('answers undefined for an address it does not know', async () => {
      this.expect(await this.subject.locate('nowhere')).toBe(undefined);
    });

    this.it('locates London north of the equator', async () => {
      const found = await this.subject.locate('10 Downing Street, London');

      this.holds((found?.latitude ?? 0) > 0, `London was located at the latitude ${String(found?.latitude)}`);
    });
  }
}
```

## Secrets an adapter must not show

An adapter is logged, spread into a diagnostic and serialised by code that knows nothing of
what it holds. `expectNoSecret(adapter, [password, url])` asserts that none of the given values
shows through `JSON.stringify`, an object spread, the values `Object.keys` leads to, or
`util.inspect` at any depth, hidden properties included. The failure names the view and the
rank of the secret, never its value.

<!-- checked sample -->
```ts
import { KafkaEventBus } from '@ddd-ts-kit/kafka';
import { expectNoSecret } from '@ddd-ts-kit/testing';
import { it } from 'vitest';

declare const brokers: string;
declare const password: string;

it('shows no credential', () => {
  const bus = new KafkaEventBus({ brokers, client: { 'sasl.password': password } });

  expectNoSecret(bus, [password]);
});
```

## Standard decorators under Vitest

Vitest 5 (Vite 8, Oxc) lowers legacy decorators and does not lower standard (TC39) ones: a
spec that imports a `.ts` file holding `@CommandHandler(...)` or `@Retry(...)` stops on a
syntax error. `decorators()` closes that gap, and only that one.

<!-- checked sample -->
```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import { decorators } from '@ddd-ts-kit/testing/vitest';

export default defineConfig({ plugins: [decorators()] });
```

- **What it does.** A `.ts`, `.mts` or `.cts` file with a line that starts with a decorator is
  compiled by the TypeScript compiler of the project before the runner reads it; every other
  file is left to the runner. Imports are kept as written, for the runner to resolve.
- **Which options it follows.** `target`, `useDefineForClassFields`, `verbatimModuleSyntax`
  and `experimentalDecorators`, read from the `tsconfig.json` nearest to each file (the one
  the runner follows too), or from the `tsconfig` option. A target of `ESNext` would leave
  the decorators in place, so `ES2024` stands in for it.
- **It steps aside in the legacy mode.** Under `experimentalDecorators: true` it answers
  nothing and the runner lowers the decorators itself. A project on class-validator or NestJS
  may keep the plugin in its config or drop it: the result is the same.
- **Source maps.** The map names the real file and holds its text: stack traces, breakpoints
  and coverage point at the source.
- **Cache.** One entry per file content, compiler and options, under the cache directory of
  Vite (`cacheDir` option to move it). A file is compiled once, then read back: about 60 ms
  with the native TypeScript 7 and 220 ms with TypeScript 6 the first time, nothing after. An
  entry that lost its output or its map (a cleanup, a copy cut short) is compiled again and
  replaced.
- **Which compiler.** The `tsc` of the `typescript` package the project installs, from 5.6,
  the native TypeScript 7 included: it runs the compiler binary, not its JavaScript API,
  which the native compiler does not have. `compiler` names another package or a path.

| Option | Default |
|---|---|
| `tsconfig` | the nearest `tsconfig.json` above each file |
| `compiler` | `typescript` |
| `cacheDir` | `ddd-ts-kit-decorators` in the cache directory of Vite |

It does not type-check (the build does), and it does not touch `.tsx`.

## Coverage thresholds read from the config

`@ddd-ts-kit/testing/coverage` gives the test runner what it measures and the floor it is held
to, read from the `coverage` key of `ddd-ts-kit.config.json` (the reference when the key is
absent), so that no threshold is written in a runner config:

<!-- checked sample -->
```ts
// vitest.config.ts
import { governedCoverage } from '@ddd-ts-kit/testing/coverage';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  test: { coverage: { provider: 'v8', reporter: ['text', 'lcov'], ...governedCoverage(mode) } },
}));
```

- `include`: the layers of every context the run executes, the files no spec loads included.
  `--mode unit` measures `domain`, `application` and `presentation`, `--mode integration`
  measures `infrastructure`, any other mode the four.
- `exclude`: the `<layer>.declarations.ts` the generator writes in the layers of a
  declared context, derived from the tree and never loaded by a spec of an adapter.
- `thresholds`: one entry per context and layer that holds a source file, and one per layer of
  each module of its model (`<module>/domain/`), so a context cannot hide behind another, nor a
  module behind another, and an empty layer is held to nothing until its first file.
- A partial run measures and holds only the contexts named in `DDD_TS_KIT_AFFECTED` (comma
  separated, as [`ddd-ts-kit affected`](../cli/README.md#affected) computes them for a pull
  request); unset, the run covers every context. `unaffectedContexts()` answers the directories
  of the other contexts, ending in `/`, for the runner to exclude their specs:
  ``exclude: unaffectedContexts().map((directory) => `${directory}**`)``.
- `governedJestCoverage()` gives the same as `collectCoverageFrom` and `coverageThreshold`.
- `REFERENCE_COVERAGE` is the reference: domain 90/85/90/90, application 85/80/85/85,
  presentation 80/70/80/80, infrastructure 70/60/70/70 (statements, branches, functions, lines).

Add `decoratorCoverage()` of `@ddd-ts-kit/testing/vitest` to `plugins`, after `decorators()` when
the project has it: the statements a compiler writes to apply decorators hold code no test can
reach. Under the legacy mode with `emitDecoratorMetadata` it is a branch for every type a decorated
class names; under the standard mode, the two `access` closures of every decorated member, which
only a decorator that reads them calls. The plugin marks these statements with the hint the `v8`
provider reads, as the provider does by itself for SWC.

## Time budget of the specs

`@ddd-ts-kit/testing/budget/vitest` and `@ddd-ts-kit/testing/budget/jest` are reporters: named in
`reporters` of the runner config, or passed with `--reporter`, they read the `budget` key of
`ddd-ts-kit.config.json` (5000 ms for a unit spec file and 30000 ms for an integration spec file when
the key is absent), name the slowest spec of each level at the end of the run, and warn when a spec file took more than its budget, failing the run once `"enforce": true` is set under `budget`, since a duration depends on the load of the machine:

<!-- checked sample -->
```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { reporters: ['default', '@ddd-ts-kit/testing/budget/vitest'] },
});
```

- A spec under `test/integration/` of a context, and a spec of the platform, are held to the
  integration budget; every other spec of the contexts to the unit budget; the specs of the
  application outside the contexts (`test/e2e`, `test/acceptance`, `test/architecture`) to none.
- The time of a spec file is the time of its tests and hooks, the loading of its modules left out: that is the import of the graph of the application, shared by the files and paid by whichever runs first.
- `@ddd-ts-kit/testing/budget` gives the reading to a tool of your own: `budgetSettings(root)`,
  `levelOf(file)`, `overBudget(specs, budget)`, `budgetLines(reading, budget)`, and
  `REFERENCE_BUDGET`.

## Mutation score read from the config

`@ddd-ts-kit/testing/mutation` gives Stryker what it mutates, what it leaves out and the floor the
run is held to, read from the `mutation` key of `ddd-ts-kit.config.json` (80 for the domain layer
and 75 for the application layer when the key is absent), so that the Stryker config of a project
writes no glob and no number:

<!-- checked sample -->
```ts
// stryker.config.mjs
import { governedMutation } from '@ddd-ts-kit/testing/mutation';

export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.mutation.config.ts' },
  coverageAnalysis: 'perTest',
  ...governedMutation(),
};
```

- `mutate`: the domain and application layers of every context, at their level and in the modules
  of its model, the generated declarations and the specs left out.
- `appendPlugins` and `ignorers`: the ignorer of the kit, `refusal-texts`. A test asserts a refusal
  by its code and never by its text (`test/refusal-by-code`), so a mutant of such a text would
  survive by design: the message of `refusal(..)`, a text handed to a factory of a class that
  refuses (`InvalidSlot.forRule('ends after it starts')`), the message of `super(..)` in an error
  class and of `new ..Error(..)` are left out, with the reason in the report. A class refuses when
  the file imports it from the errors of its context or from the kernel under a name that says so;
  every other string of the domain stays measured, the name of an event, a status, a code, a key.
  A text a helper returns before the factory is called is not recognised: throw where the rule is
  checked, or leave the survivor alive and say why.
- `ignoreStatic`: the static mutants, in code that runs once when the module loads, are ignored;
  a rule written as a declaration is proven by the test that states it alone.
- `thresholds`: the lowest floor, which the whole run is held to; `ddd-ts-kit mutation` then holds
  each layer of each context to its own from the json report, the ignored mutants shown beside each
  score. `REFERENCE_MUTATION` is the reference: domain 80, application 75.
- `incremental`, `incrementalFile` and `force`: a full run by default, the truth of the night. With
  `DDD_TS_KIT_MUTATION_SINCE=<ref>` in the environment, as the job of a pull request sets it to the
  merge base of the change, the run is incremental: the results of the last report, kept in
  `reports/mutation/incremental.json`, are reused for what the change leaves alone, and the run
  takes the time of its initial test run. Stryker diffs the mutated sources (the domain and application layers) and the specs alone, so the run is forced whole when the change touches other code the tests lean on: a route, an adapter, a fake, a builder, a world, the platform, a dependency, a config. A change kept to the model and the use cases reads fast; most features touch a route too.

## See also

- [Testing strategy](../../docs/concepts/testing-strategy.md): why fakes and not mocks, the four
  levels, what to test where
- [Test runners](../../docs/tools/test-runners.md): Vitest or Jest, and what each gives with the kit
- [`@ddd-ts-kit/di`, tests](../di/README.md#tests): `createTestApplication` and `fake`, the
  application spec with the container
- [`@ddd-ts-kit/kernel`](../kernel/README.md): the aggregates, ports and in-memory adapters the
  builders and fakes work with
