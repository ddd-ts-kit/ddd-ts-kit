import type { Redis } from 'ioredis';
import type { EventDelivery, IntegrationEvent, IntegrationEventCallback } from '@ddd-ts-kit/kernel/application';
import { bury } from './bury';
import { decode } from './codec/decode';
import type { Entry } from './codec/entry';
import {
  ATTEMPT_FIELD,
  CONSUMER_FIELD,
  DEAD_REASON_FIELD,
  ENTRY_ID_FIELD,
  ERROR_CODE_FIELD,
  REPLAY_FOR_FIELD,
} from './codec/entry-fields';
import type { Delivery } from './delivery';
import { failureCode } from './errors/failure-code';
import { MESSAGING_SYSTEM } from './messaging-system';
import type { RedisStreamsDelivery } from './options/redis-streams-delivery';
import type { RedisStreamsFailure } from './options/redis-streams-failure';
import type { RetryOptions } from './options/retry-options';
import { deadStreamOf } from './topology/dead-stream-of';

export interface SettlementSettings {
  /** The consumer name, which is the name of its group. */
  readonly consumer: string;

  readonly instance: string;

  readonly retry: Required<RetryOptions>;

  readonly onFailure: (failure: RedisStreamsFailure) => void;

  readonly onDelivery: (delivery: RedisStreamsDelivery) => void;
}

/** The handlers of an event type; nothing for a type the consumer never subscribed to. */
export interface HandlersByType {
  handlersOf(type: string): ReadonlySet<IntegrationEventCallback> | undefined;
}

export const POISON_ENTRY = 'POISON_ENTRY';

/** The code of an entry that used its deliveries up without a handler answering: its consumers crashed on it. */
export const ATTEMPTS_EXHAUSTED = 'ATTEMPTS_EXHAUSTED';

/**
 * What becomes of a delivered entry: acknowledged once every handler resolved; left pending
 * after a failure, to be claimed again after the delay; copied to the dead stream when its
 * attempts are spent or when it does not hold an envelope; kept for the next handler, counted
 * as no attempt, when every handler of its type left.
 */
export class Settlement {
  constructor(
    private readonly client: Redis,
    private readonly settings: SettlementSettings,
    private readonly subscriptions: HandlersByType,
  ) {}

  /** Never rejects: an entry that could not be settled stays pending and is delivered again. */
  async settle(delivery: Delivery): Promise<void> {
    try {
      await this.decide(delivery);
    } catch {
      return;
    }
  }

  private async decide(delivery: Delivery): Promise<void> {
    if (this.isForAnotherConsumer(delivery.entry)) {
      await this.acknowledge(delivery);

      return;
    }

    const event = decode(delivery.entry);

    if (event === undefined) {
      await this.buryPoison(delivery);

      return;
    }

    const handlers = this.subscriptions.handlersOf(event.type);

    if (handlers === undefined) {
      // A type this consumer never subscribed to, on a stream that carries several.
      await this.acknowledge(delivery);
    } else if (delivery.attempt > this.settings.retry.maxAttempts) {
      await this.fail(delivery, event, ATTEMPTS_EXHAUSTED);
    } else if (handlers.size === 0) {
      await this.leave(delivery);
    } else {
      await this.handle(delivery, event, handlers);
    }
  }

  /** A replayed dead entry is addressed to the consumer it died for. */
  private isForAnotherConsumer(entry: Entry): boolean {
    const addressee = entry.fields.get(REPLAY_FOR_FIELD);

    return addressee !== undefined && addressee !== this.settings.consumer;
  }

  private async acknowledge({ stream, entry }: Delivery): Promise<void> {
    await this.client.xack(stream, this.settings.consumer, entry.id);
  }

  private async buryPoison(delivery: Delivery): Promise<void> {
    const { stream } = delivery;

    this.settings.onFailure({ kind: 'poison', stream, consumer: this.settings.consumer, code: POISON_ENTRY });
    this.settled(delivery, 'poison');
    await this.bury(delivery, { [ERROR_CODE_FIELD]: POISON_ENTRY, [DEAD_REASON_FIELD]: 'poison' });
  }

  private async handle(
    delivery: Delivery,
    event: IntegrationEvent,
    handlers: ReadonlySet<IntegrationEventCallback>,
  ): Promise<void> {
    const code = await failureOf(handlers, event, this.deliveryOf(delivery));

    if (code === undefined) {
      this.settled(delivery, 'acknowledged');
      await this.acknowledge(delivery);
    } else {
      await this.fail(delivery, event, code);
    }
  }

  private deliveryOf({ stream, attempt }: Delivery): EventDelivery {
    const { consumer, retry } = this.settings;

    return { attempt, maxAttempts: retry.maxAttempts, system: MESSAGING_SYSTEM, destination: stream, consumer };
  }

  private async fail(delivery: Delivery, event: IntegrationEvent, code: string): Promise<void> {
    const { stream, attempt } = delivery;
    const { consumer, retry } = this.settings;
    const dead = attempt >= retry.maxAttempts;

    this.settings.onFailure({
      kind: 'handler',
      stream,
      consumer,
      eventId: event.id,
      eventType: event.type,
      code,
      attempt,
      dead,
    });

    this.settled(delivery, dead ? 'dead' : 'retried');

    if (dead) {
      await this.bury(delivery, { [ERROR_CODE_FIELD]: code, [DEAD_REASON_FIELD]: 'max-attempts' });
    } else {
      await this.postpone(delivery);
    }
  }

  private settled({ stream, attempt }: Delivery, outcome: RedisStreamsDelivery['outcome']): void {
    this.settings.onDelivery({ stream, consumer: this.settings.consumer, attempt, outcome });
  }

  private async bury(delivery: Delivery, reason: Readonly<Record<string, string>>): Promise<void> {
    const { stream, entry, attempt } = delivery;
    const { consumer } = this.settings;

    const annotations = {
      ...reason,
      [ATTEMPT_FIELD]: String(attempt),
      [CONSUMER_FIELD]: consumer,
      [ENTRY_ID_FIELD]: entry.id,
    };

    await bury(this.client, {
      stream,
      group: consumer,
      deadStream: deadStreamOf(stream, consumer),
      entry,
      annotations,
    });
  }

  /**
   * Every handler of the type left: the entry waits for the next one. It stays pending and
   * comes back after the retry delay, as after a failure, with this delivery taken off its
   * counter (`RETRYCOUNT`): finding nobody is no attempt, and never sends an entry to the dead stream.
   */
  private async leave({ stream, entry, attempt }: Delivery): Promise<void> {
    const { consumer, instance } = this.settings;

    await this.client.xclaim(stream, consumer, instance, 0, entry.id, 'RETRYCOUNT', attempt - 1, 'JUSTID');
  }

  /**
   * The entry stays pending; claiming it for ourselves without reading it (`JUSTID`) restarts
   * its idle time and leaves its delivery counter alone, so the retry delay runs from the
   * failure, not from the delivery.
   */
  private async postpone({ stream, entry }: Delivery): Promise<void> {
    await this.client.xclaim(stream, this.settings.consumer, this.settings.instance, 0, entry.id, 'JUSTID');
  }
}

/** Runs every handler, so one that fails does not starve the others; gives the first code. */
async function failureOf(
  handlers: ReadonlySet<IntegrationEventCallback>,
  event: IntegrationEvent,
  delivery: EventDelivery,
): Promise<string | undefined> {
  let code: string | undefined;

  for (const handler of [...handlers]) {
    try {
      await handler(event, delivery);
    } catch (error) {
      code ??= failureCode(error);
    }
  }

  return code;
}
