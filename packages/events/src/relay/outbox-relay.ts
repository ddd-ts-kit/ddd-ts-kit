import {
  safely,
  type Clock,
  type IntegrationEvent,
  type IntegrationEventPublisher,
  type Metrics,
} from '@ddd-ts-kit/kernel/application';
import type { OutboxRecord } from '../outbox/outbox-record';
import type { OutboxStore } from '../outbox/outbox-store';
import type { ClaimWindow } from './claim-window';
import { errorCode } from './error-code';
import type { EventKey } from './event-key';
import type { HoldUntil } from './hold-until';
import { KeyOrder } from './key-order';
import type { OutboxBackoff } from './outbox-backoff';
import type { OutboxOrdering } from './outbox-ordering';
import type { OutboxRelayFailure } from './outbox-relay-failure';
import type { RecordGroup } from './record-group';
import type { RelaySignal } from './relay-signal';

export interface OutboxRelayOptions {
  readonly store: OutboxStore;
  /** The real provider: a broker adapter, or the in-memory bus in a single process. */
  readonly publisher: IntegrationEventPublisher;
  readonly clock: Clock;
  /** Default 100. */
  readonly batchSize?: number;
  /** Attempts after which a record is dead. Default 8. */
  readonly maxAttempts?: number;
  readonly backoff?: OutboxBackoff;
  /** Observability hook. It receives codes only, so it is safe to log as is. What it throws is dropped. */
  readonly onFailure?: (failure: OutboxRelayFailure) => void;
  /**
   * Makes a started relay tick as soon as the store says something was appended, so
   * `intervalMs` can be long. Bursts are coalesced: one tick runs, at most one is queued.
   * The interval stays the safety net: a missed notification delays, it never loses.
   */
  readonly wakeOn?: RelaySignal;
  /** Default `none`. `per-key` needs `keyOf` and a single running relay. */
  readonly ordering?: OutboxOrdering;
  /** The ordering key of an event, typically its aggregate id. No key: no ordering. */
  readonly keyOf?: (event: IntegrationEvent) => string | undefined;
  /**
   * After each tick, the depth of the store as the gauges `outbox_pending`, `outbox_failed` and
   * `outbox_dead`, from `store.stats()`. Left out, the store is not asked.
   */
  readonly metrics?: Metrics;
}

export interface OutboxTickResult {
  readonly published: number;
  readonly failed: number;
}

interface Tick extends ClaimWindow {
  readonly groups: readonly RecordGroup<OutboxRecord>[];
  readonly published: string[];
  readonly settled: Set<string>;
  failed: number;
}

/**
 * Moves stored events to the provider, at least once.
 *
 * By default ordering is NOT guaranteed, not even per aggregate: a failed event is retried
 * later while its successors go out, and several relays may run side by side. Consumers must
 * not rely on the order of arrival; carry a sequence or a version in the payload when order
 * matters.
 *
 * With `ordering: 'per-key'` the records of one key go out in the order this relay first saw
 * them, and a failed one holds its successors back until it is published or dead. The memory
 * of it lives in the relay: run a single relay, and expect a record in backoff to be
 * overtaken once if the process restarts meanwhile. A dead record no longer blocks its key.
 */
export class OutboxRelay {
  private readonly store: OutboxStore;

  private readonly publisher: IntegrationEventPublisher;

  private readonly clock: Clock;

  private readonly batchSize: number;

  private readonly maxAttempts: number;

  private readonly backoff: Required<OutboxBackoff>;

  private readonly onFailure: (failure: OutboxRelayFailure) => void;

  private readonly wakeOn: RelaySignal | undefined;

  private readonly order: KeyOrder<OutboxRecord>;

  private readonly metrics: Metrics | undefined;

  private timer: ReturnType<typeof setTimeout> | undefined;

  private running: Promise<unknown> | undefined;

  private wakeSubscription: { unsubscribe(): void } | undefined;

  private wakeQueued = false;

  private intervalMs = 0;

  private started = false;

  constructor(options: OutboxRelayOptions) {
    this.store = options.store;
    this.publisher = options.publisher;
    this.clock = options.clock;
    this.batchSize = options.batchSize ?? 100;
    this.maxAttempts = options.maxAttempts ?? 8;
    this.backoff = backoffOf(options.backoff);
    // A hook that throws must not abort a tick or stop the relay.
    this.onFailure = (failure) => safely(() => options.onFailure?.(failure));
    this.wakeOn = options.wakeOn;
    this.order = new KeyOrder(orderingKeyOf(options));
    this.metrics = options.metrics;
  }

  async tick(): Promise<OutboxTickResult> {
    const tick = await this.claim();

    try {
      for (const group of tick.groups) {
        await this.relayGroup(group, tick);
      }
    } catch (error) {
      this.order.suspend(tick.groups, tick.settled);

      // The store failed mid-batch: what did go out must not go out twice for that. A store that
      // cannot mark it either is reported, and the tick still fails with its first error.
      await this.markPublished(tick).catch((unmarked: unknown) => {
        this.onFailure({ kind: 'tick', code: errorCode(unmarked) });
      });

      throw error;
    }

    await this.markPublished(tick);
    await this.measure();

    return { published: tick.published.length, failed: tick.failed };
  }

  /**
   * Runs a tick, waits `intervalMs` or a wake-up, runs the next: ticks never overlap. Started
   * again while the last tick of a `stop()` is still in progress, it runs its first tick after it.
   */
  start(options: { readonly intervalMs: number }): void {
    if (this.started) {
      return;
    }

    this.started = true;
    this.intervalMs = options.intervalMs;

    this.wakeSubscription = this.wakeOn?.subscribe(() => {
      this.wake();
    });

    this.wake();
  }

  /** Stops scheduling and resolves once the tick in progress, if any, has finished. */
  async stop(): Promise<void> {
    this.started = false;
    this.wakeQueued = false;
    this.wakeSubscription?.unsubscribe();
    this.wakeSubscription = undefined;
    clearTimeout(this.timer);
    this.timer = undefined;
    await this.running;
  }

  private async markPublished(tick: Tick): Promise<void> {
    if (tick.published.length > 0) {
      await this.store.markPublished(tick.published, this.clock.now());
    }
  }

  private async measure(): Promise<void> {
    if (this.metrics === undefined) {
      return;
    }

    const { pending, failed, dead } = await this.store.stats();

    this.metrics.gauge('outbox_pending').set(pending);
    this.metrics.gauge('outbox_failed').set(failed);
    this.metrics.gauge('outbox_dead').set(dead);
  }

  private async claim(): Promise<Tick> {
    const now = this.clock.now();
    const records = await this.store.claimBatch(this.batchSize, now);

    return {
      now,
      complete: records.length < this.batchSize,
      groups: this.order.groups(records),
      published: [],
      settled: new Set(),
      failed: 0,
    };
  }

  private async relayGroup(group: RecordGroup<OutboxRecord>, tick: Tick): Promise<void> {
    let hold = this.order.holdOf(group, tick);

    for (const record of group.records) {
      hold = hold === undefined ? await this.relayRecord(record, group.key, tick) : await this.holdBack(record, hold);

      tick.settled.add(record.event.id);
    }
  }

  /** Publishes one record; when it fails and has a key, says until when its successors wait. */
  private async relayRecord(record: OutboxRecord, key: string | undefined, tick: Tick): Promise<HoldUntil | undefined> {
    try {
      // One by one: a batch publication would make one poisoned event fail its neighbours.
      await this.publisher.publish([record.event]);
    } catch (error) {
      tick.failed += 1;

      const retryAt = await this.recordFailure(record, key, errorCode(error));

      return key === undefined ? undefined : retryAt;
    }

    tick.published.push(record.event.id);
    this.order.settle(key, record.event.id);

    return undefined;
  }

  private async recordFailure(record: OutboxRecord, key: string | undefined, code: string): Promise<Date | undefined> {
    const { attempts } = record;
    const dead = attempts >= this.maxAttempts;

    const nextAttemptAt = dead ? null : new Date(this.clock.now().getTime() + this.delayAfter(attempts));

    if (nextAttemptAt === null) {
      this.order.settle(key, record.event.id);
    } else {
      this.order.block(key, record.event.id, nextAttemptAt);
    }

    await this.store.markFailed(record.event.id, { code }, nextAttemptAt);

    const { id: eventId, type: eventType } = record.event;

    this.onFailure({ kind: 'publish', eventId, eventType, code, attempts, dead });

    return nextAttemptAt ?? undefined;
  }

  private delayAfter(attempts: number): number {
    const { baseMs, factor, maxMs } = this.backoff;

    return Math.min(maxMs, baseMs * factor ** Math.max(0, attempts - 1));
  }

  /** Puts a record back behind the head of its key, untried: it waits, it did not fail. */
  private async holdBack(record: OutboxRecord, hold: HoldUntil): Promise<HoldUntil> {
    // The lease of the head, which the relay cannot know, ends no later than the one this claim gave.
    await this.store.postpone(record.event.id, hold === 'lease-expiry' ? record.nextAttemptAt : hold);

    return hold;
  }

  private wake(): void {
    if (!this.started) {
      return;
    }

    if (this.running !== undefined) {
      this.wakeQueued = true;

      return;
    }

    clearTimeout(this.timer);
    this.loop();
  }

  private loop(): void {
    this.running = this.tick()
      .catch((error: unknown) => {
        this.onFailure({ kind: 'tick', code: errorCode(error) });
      })
      .finally(() => {
        this.running = undefined;
        this.scheduleNext();
      });
  }

  private scheduleNext(): void {
    if (!this.started) {
      return;
    }

    if (this.wakeQueued) {
      this.wakeQueued = false;
      this.loop();

      return;
    }

    this.timer = setTimeout(() => {
      this.loop();
    }, this.intervalMs);
  }
}

function backoffOf(backoff: OutboxBackoff = {}): Required<OutboxBackoff> {
  return {
    baseMs: backoff.baseMs ?? 1_000,
    factor: backoff.factor ?? 2,
    maxMs: backoff.maxMs ?? 300_000,
  };
}

function orderingKeyOf(options: OutboxRelayOptions): EventKey {
  const withoutKey: EventKey = () => undefined;

  return options.ordering === 'per-key' ? (options.keyOf ?? withoutKey) : withoutKey;
}
