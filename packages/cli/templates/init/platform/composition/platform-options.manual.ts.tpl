{{#if errors.sentry}}
{{#if files.any}}
import type { ErrorReporter, FileStorage, JobSettings } from '@ddd-ts-kit/kernel/application';
{{/if}}
{{#unless files.any}}
import type { ErrorReporter, JobSettings } from '@ddd-ts-kit/kernel/application';
{{/unless}}
{{/if}}
{{#unless errors.sentry}}
{{#if files.any}}
import type { FileStorage, JobSettings } from '@ddd-ts-kit/kernel/application';
{{/if}}
{{#unless files.any}}
import type { JobSettings } from '@ddd-ts-kit/kernel/application';
{{/unless}}
{{/unless}}
{{#if persistence.hasDatabase}}
import type { ReadModelTablesAtStart } from '@ddd-ts-kit/kernel/read-model';
{{/if}}
import type { QueueWorkerOptions } from '@ddd-ts-kit/scheduling';
import type { ConsumerTrace } from '@ddd-ts-kit/tracing';
{{#if search.opensearch}}
import type { AppConfig } from '{{alias.platform}}/config/app-config{{alias.ext}}';
{{/if}}
import type { EventProvider } from '{{alias.platform}}/events/event-provider{{alias.ext}}';
{{#if housekeeping.any}}
import type { Housekeeping } from '{{alias.platform}}/jobs/housekeeping{{alias.ext}}';
{{/if}}
import type { LogSettings } from '{{alias.platform}}/observability/create-logger{{alias.ext}}';
{{#if cache.redis}}
import type { RedisServices } from '{{alias.platform}}/redis/open-redis{{alias.ext}}';
{{/if}}
import type { ResilienceSettings } from '{{alias.platform}}/resilience/resilience-settings{{alias.ext}}';

interface JobsOptions {
  readonly start?: boolean;
  /** What configuration changes of a job, by job name: what `job-settings.ts` answers. */
  readonly settings?: Readonly<Record<string, JobSettings>>;
}

/** What the platform is built on, beyond the storage: chosen in `main.ts`, defaulted for the tools and the tests. */
export interface PlatformOptions {
  /** The provider integration events are delivered to: the broker in `main.ts`, the process itself for the tools and most tests. */
  readonly events: EventProvider;
  /** Where log entries go; left out, the application writes nothing. */
  readonly log?: LogSettings;
{{#if housekeeping.any}}
  /** How long the platform keeps what it is done with, in days: the configuration in `main.ts`; left out (the tools, the tests), thirty. */
  readonly housekeeping?: Housekeeping;
{{/if}}
{{#if errors.sentry}}
  /** Where unexpected failures are reported: the reporter of `errors.ts` in `main.ts`; left out (the tools, the tests), nowhere. */
  readonly errors?: ErrorReporter;
{{/if}}
  /** The policy around every adapter that leaves the process; left out, `resilience/default-resilience-settings.ts`. */
  readonly resilience?: ResilienceSettings;
  /** Whether this process runs the scheduled jobs and consumes the background jobs, and the settings of the scheduled ones; left out (the tools, the tests), no job runs by time. */
  readonly jobs?: JobsOptions;
  /**
   * Whether this composition registers the jobs of the platform itself. They belong to one process of a deployment, the
   * whole application: a service passes `false`, or each of its containers would run them on the same database. Default: `true`.
   */
  readonly platformJobs?: boolean;
{{#if tenancy.any}}
  /** The ids of the tenants that exist (`TENANTS`): a job declared `per-tenant` runs once for each. Left out (the tools, the tests), none, and such a job runs for nobody. */
  readonly tenants?: readonly string[];
{{/if}}
  /** Concurrency per queue, polling interval and grace period of the worker of the background jobs; left out, one attempt at a time per queue. */
  readonly queues?: Pick<QueueWorkerOptions, 'concurrency' | 'pollIntervalMs' | 'graceMs'>;
  /** Whether a consumed event continues the trace of its publication (the default) or starts one linked to it. */
  readonly traceConsumers?: ConsumerTrace;
{{#if persistence.hasDatabase}}
  /**
   * What the start does with a listed read model table that cannot hold the trace of a deleted row. Left out, it
   * refuses to start, with every such table and the migration to write; `'reported'` logs them as one error
   * and starts, for a deployment that starts the application before its migrations ran.
   */
  readonly readModelTables?: ReadModelTablesAtStart;
{{/if}}
{{#if cache.redis}}
  /** The Redis protocol server; left out, the cache, the lock and the limiter stay in the memory of the process. */
  readonly redis?: RedisServices;
{{/if}}
{{#if files.any}}
  /** Where the content of files lives: the storage of `main.ts`; left out (the tools, the tests), the memory of the process. */
  readonly files?: FileStorage;
{{/if}}
{{#if search.opensearch}}
  /** Where the read models of OpenSearch live: the configuration of `main.ts`; left out (the tools, the tests), no node, and a store built then is refused at its first request. */
  readonly search?: AppConfig['search'];
{{/if}}
}
