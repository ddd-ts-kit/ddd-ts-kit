import {
  EventSubscribers,
  ExecutionScope,
  IntegrationEventSubscriber,
  ProcessedEventStore,
  UnitOfWork,
  type Subscription,
} from '@ddd-ts-kit/kernel/application';
import type { Token } from '@ddd-ts-kit/kernel/declarations';
import type { ConsumerRuntime } from '../consumer/consumer-runtime';
import { Instrumentation, type InstrumentedConsumer } from '../kernel/instrumentation';
import type { EventConsumption } from '../wiring/event-consumption';
import type { BoundPorts } from './bound-ports';
import { failuresOf } from './failures-of';

/** The integration event handlers of the modules, subscribed while the application runs. */
export class ConsumerSubscriptions {
  private subscriptions: Subscription[] | undefined;

  constructor(
    private readonly consumptions: readonly EventConsumption[],
    private readonly ports: BoundPorts,
  ) {}

  /** Once, however many times the application is started. */
  subscribe(): void {
    this.subscriptions ??= this.subscribed();
  }

  /** Answers what failed: one subscription that cannot be released does not keep the others. */
  unsubscribe(): unknown[] {
    const subscriptions = this.subscriptions ?? [];

    this.subscriptions = undefined;

    return failuresOf(subscriptions.map((subscription) => () => subscription.unsubscribe()));
  }

  private subscribed(): Subscription[] {
    if (this.consumptions.length === 0) {
      return [];
    }

    const runtime = this.runtime();
    const instrument = this.resolveIfBound(Instrumentation)?.consumer;

    return projectionsFirst(this.consumptions).map((consumption) => {
      const handler = consumption.subscribe(this.ports.resolve, runtime);

      return this.subscriberOf(consumption.module).subscribe(
        consumption.type,
        instrument === undefined ? handler : instrument(handler, consumerOf(consumption)),
      );
    });
  }

  private runtime(): ConsumerRuntime {
    const processed = this.resolveIfBound(ProcessedEventStore);
    const scope = this.resolveIfBound(ExecutionScope);

    return {
      ...(processed === undefined ? {} : { processed }),
      ...(scope === undefined ? {} : { scope }),
      ...(this.ports.isBound(UnitOfWork) ? { unitOfWork: this.unitOfWorkOfEachEvent() } : {}),
    };
  }

  /** Resolved at each event, as the command bus does at each command: a test may fake it after the start. */
  private unitOfWorkOfEachEvent(): UnitOfWork {
    return { run: (work) => this.ports.resolve(UnitOfWork).run(work) };
  }

  /** Each context listens through its own subscriber, which is the one bus unless a broker says otherwise. */
  private subscriberOf(context: string): IntegrationEventSubscriber {
    const subscribers = this.resolveIfBound(EventSubscribers);

    return subscribers === undefined ? this.ports.resolve(IntegrationEventSubscriber) : subscribers.forContext(context);
  }

  private resolveIfBound<T>(target: Token<T>): T | undefined {
    return this.ports.isBound(target) ? this.ports.resolve(target) : undefined;
  }
}

/**
 * The consumptions of the projections, then the others, each group in the order of the wiring. The bus of
 * the process awaits its subscribers in the order they subscribed: a handler that reacts to an event then
 * reads the projection the same event feeds. A broker gives each consumer its own queue, and no order.
 */
function projectionsFirst(consumptions: readonly EventConsumption[]): EventConsumption[] {
  return [
    ...consumptions.filter(({ projection }) => projection !== undefined),
    ...consumptions.filter(({ projection }) => projection === undefined),
  ];
}

function consumerOf({ consumer, module, type }: EventConsumption): InstrumentedConsumer {
  return { consumer, context: module, type };
}
