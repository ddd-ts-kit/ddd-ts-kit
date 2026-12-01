import type { BackgroundJob, BackgroundJobOptions, BackgroundJobPayloadSchema } from '@ddd-ts-kit/kernel/application';
import type { BackgroundJobRun } from '@ddd-ts-kit/scheduling';

/** A background job class: named by its static `jobName`, built from what its constructor takes, its stored payload read with its static `payload`. */
export interface BackgroundJobClass<Deps extends readonly unknown[]> {
  readonly jobName: string;
  readonly payload: BackgroundJobPayloadSchema<unknown>;
  new (...deps: Deps): BackgroundJob<unknown>;
}

/** Where a context registers its background jobs; the application starts it when this process runs the jobs. */
export interface BackgroundJobs {
  /** Registers a job under its static `jobName`, built once from its dependencies; each attempt is observed from outside (its span), named after the job and its context. */
  register<const Deps extends readonly unknown[]>(
    job: BackgroundJobClass<Deps>,
    deps: Deps,
    options?: BackgroundJobOptions,
  ): void;

  start(): Promise<void>;

  stop(): Promise<void>;

  /** Runs every job due now until none is left and answers the attempts: for a test, or a command run once. Not while the worker runs. */
  runDue(): Promise<BackgroundJobRun[]>;
}
