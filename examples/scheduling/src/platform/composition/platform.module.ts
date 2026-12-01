import type { Authenticator } from '@ddd-ts-kit/auth';
import { RelationTupleStore } from '@ddd-ts-kit/auth/rebac';
import { defineContextModule, type ContextModule, type ModuleBuilder } from '@ddd-ts-kit/di';
import { OutboxStore } from '@ddd-ts-kit/events';
import { ErrorMapper, createErrorMapper } from '@ddd-ts-kit/http';
import {
  Cache,
  CheckpointStore,
  EventStore,
  EventSubscribers,
  ExecutionScope,
  Lock,
  Logger,
  Metrics,
  ProcessStore,
  ProcessedEventStore,
  RateLimiter,
  SnapshotStore,
  SubjectKeyStore,
  UnitOfWork,
  type ErrorReporter,
} from '@ddd-ts-kit/kernel/application';
import { PersonalDataCipher } from '@ddd-ts-kit/kernel/event-sourcing';
import type { ReadModelTablesAtStart } from '@ddd-ts-kit/kernel/read-model';
import { KnexContext } from '@ddd-ts-kit/knex';
import { JobStore } from '@ddd-ts-kit/scheduling';
import type { ConsumerTrace } from '@ddd-ts-kit/tracing';
import { createTupleStore } from '@/platform/auth/relationships/create-tuple-store';
import type { Persistence } from '@/platform/database/persistence';
import { readModelTables } from '@/platform/database/read-model-tables';
import type { EventProvider } from '@/platform/events/event-provider';
import type { LogSettings } from '@/platform/observability/create-logger';
import type { RedisServices } from '@/platform/redis/open-redis';
import { defaultPolicy } from '@/platform/resilience/default-policy';
import { defaultResilienceSettings } from '@/platform/resilience/default-resilience-settings';
import type { ResilienceSettings } from '@/platform/resilience/resilience-settings';
import { KnexPersonDirectory } from '@/contexts/identity/infrastructure/persistence/knex-person-directory.reader';
import { KnexAppointmentExport } from '@/contexts/scheduling/calendars/infrastructure/persistence/knex-appointment-export.repository';
import { errorStatuses } from '@/platform/http/error-statuses';
// ddd-ts-kit:imports
import { PersonDirectoryContract } from '@/contexts/identity/published-language';
import { AppointmentExportContract } from '@/contexts/scheduling/published-language';
// /ddd-ts-kit:imports

/** What the platform is built on, beyond the storage: chosen in `main.ts`, defaulted for the tools and the tests. */
export interface PlatformOptions {
  /** The provider integration events are delivered to: the broker in `main.ts`, the process itself for the tools and most tests. */
  readonly events: EventProvider;
  /** Who verifies the credential of a request: the real adapter in `main.ts`, a key of their own in the tests. */
  readonly authenticator: Authenticator;
  /** Where log entries go; left out, the application writes nothing. */
  readonly log?: LogSettings;
  /** The policy around every adapter that leaves the process; left out, `resilience/default-resilience-settings.ts`. */
  readonly resilience?: ResilienceSettings;
  /** Whether a consumed event continues the trace of its publication (the default) or starts one linked to it. */
  readonly traceConsumers?: ConsumerTrace;
  /**
   * What the start does with a listed read model table that cannot hold the trace of a deleted row. Left out, it
   * refuses to start, with every such table and the migration to write; `'reported'` logs them as one error
   * and starts, for a deployment that starts the application before its migrations ran.
   */
  readonly readModelTables?: ReadModelTablesAtStart;
  /** Where unexpected failures are reported: the reporter of `errors.ts` in `main.ts`; left out (the tools, the tests), nowhere. */
  readonly errors?: ErrorReporter;
  /** The Redis protocol server; left out, the cache, the lock and the limiter stay in the memory of the process. */
  readonly redis?: RedisServices;
  /** The networks served, each a tenant (ADR-0003): a job declared per tenant runs once for each; left out (the tools), for none. */
  readonly networks?: readonly string[];
}

/**
 * What this platform puts in place of the in-process defaults of the kernel module: the storage
 * and whatever else `main.ts` opened for it. Replacing a provider happens here and nowhere else.
 * `hosted` holds the contexts this application hosts: it checks their read model tables and no other.
 */
export function platformModule(
  persistence: Persistence,
  options: PlatformOptions,
  hosted?: readonly ContextModule[],
): ContextModule {
  const contexts = hosted?.map(({ name }) => name);

  return defineContextModule({
    name: 'platform',
    // Before a consumer is subscribed or a request served, whenever a store is built: each listed read model table of the hosted contexts, read by its own store.
    onStart: ({ resolve }) => readModelTables(persistence, contexts).atStart(resolve(Logger), options.readModelTables),
    // Closed inside `stop()` of the application, after the jobs and the consumers and before the logger is flushed.
    onStop: () => options.events.close(),
    register(builder) {
      builder.rebind(UnitOfWork).toValue(persistence.unitOfWork);
      builder.rebind(ProcessedEventStore).toValue(persistence.processedEvents);
      builder.bind(KnexContext).toValue(persistence.database);
      builder.bind(OutboxStore).toValue(persistence.outbox);
      builder.rebind(JobStore).toValue(persistence.jobs);
      builder.rebind(ProcessStore).toFactory((resolve) => persistence.processes(resolve(ExecutionScope)));
      bindEventSourcing(builder, persistence);
      // One store for the authorizer and for the adapters that keep relationships in sync: an adapter names `RelationTupleStore` in its dependencies and writes in the unit of work of its command.
      builder.bind(RelationTupleStore).toValue(createTupleStore(persistence.database));
      builder.rebind(EventSubscribers).toValue({ forContext: (name) => options.events.forConsumer(name) });
      builder.bind(ErrorMapper).toValue(createErrorMapper(errorStatuses));
      // Cross-cutting behaviour stays out of the contexts. Inside the span and the dispatch the kernel module puts around a binding, outside the aspects a binding states for itself (`ownPolicy`).
      builder.around(['external', 'gateway'], () => defaultPolicy(options.resilience ?? defaultResilienceSettings));

      if (options.redis !== undefined) {
        bindRedis(builder, options.redis);
      }

      // ddd-ts-kit:bindings
      builder
        .bind(PersonDirectoryContract)
        .toFactory((resolve) => new KnexPersonDirectory(persistence.database, resolve(ExecutionScope)));

      builder
        .bind(AppointmentExportContract)
        .toFactory((resolve) => new KnexAppointmentExport(persistence.database, resolve(ExecutionScope)));
      // /ddd-ts-kit:bindings
    },
  });
}

/**
 * The stores of the event-sourced aggregates, in the transaction of the unit of work, and the
 * cipher of their personal data. The cipher resolves the key store by its port: the audit module
 * rebinds it to the keys it wraps, so that an erasure is recorded whoever holds them.
 */
function bindEventSourcing(builder: ModuleBuilder, persistence: Persistence): void {
  const { events, snapshots, checkpoints, subjectKeys } = persistence.eventSourcing;

  builder.bind(EventStore).toValue(events);
  builder.bind(SnapshotStore).toValue(snapshots);
  builder.bind(CheckpointStore).toValue(checkpoints);
  builder.bind(SubjectKeyStore).toValue(subjectKeys);
  builder.bind(PersonalDataCipher).toFactory((resolve) => new PersonalDataCipher(resolve(SubjectKeyStore)));
}

/** One server for the cache, the limiter in front of HTTP and the lock that keeps a scheduled job to one instance. */
function bindRedis(builder: ModuleBuilder, redis: RedisServices): void {
  builder.rebind(Cache).toFactory((resolve) => redis.cache(resolve(Metrics)));
  builder.rebind(RateLimiter).toValue(redis.rateLimiter);
  builder.rebind(Lock).toValue(redis.lock);
}
