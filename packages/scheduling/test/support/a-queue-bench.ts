import { AsyncLocalStorageExecutionScope, InMemoryLogger, InMemoryMetrics } from '@ddd-ts-kit/kernel/infrastructure';
import { FixedClock, SequentialIdGenerator } from '@ddd-ts-kit/kernel/testing';
import { QueueWorker, StoredJobQueue, type BackgroundJobRun, type QueueWorkerOptions } from '../../src';
import { ManualJobTimers } from '../../src/testing';
import { UnreliableJobStore } from './unreliable-job-store';

export interface QueueBench {
  readonly clock: FixedClock;
  readonly timers: ManualJobTimers;
  readonly store: UnreliableJobStore;
  readonly scope: AsyncLocalStorageExecutionScope;
  readonly logger: InMemoryLogger;
  readonly metrics: InMemoryMetrics;
  readonly ids: SequentialIdGenerator;
  readonly queue: StoredJobQueue;
  readonly worker: QueueWorker;
  /** Every attempt the worker recorded, with what it threw. */
  readonly runs: { readonly run: BackgroundJobRun; readonly error: unknown }[];
}

type BenchOptions = Partial<Pick<QueueWorkerOptions, 'concurrency' | 'graceMs' | 'pollIntervalMs'>> & {
  readonly traceparent?: () => string | undefined;
  readonly logger?: InMemoryLogger;
  /** The queue of a multi-tenant project. */
  readonly tenant?: boolean;
};

/** A worker and a queue on one in-memory store, at 2026-03-02T10:00:00Z, time moved by the test. */
export function aQueueBench(options: BenchOptions = {}): QueueBench {
  const clock = new FixedClock(new Date('2026-03-02T10:00:00.000Z'));
  const timers = new ManualJobTimers(clock);
  const store = new UnreliableJobStore();
  const scope = new AsyncLocalStorageExecutionScope();
  const logger = options.logger ?? new InMemoryLogger();
  const metrics = new InMemoryMetrics();
  const runs: { run: BackgroundJobRun; error: unknown }[] = [];
  const { traceparent, tenant, logger: _logger, ...tuning } = options;
  const ids = new SequentialIdGenerator('job');

  const queue = new StoredJobQueue({
    store,
    clock,
    ids,
    scope,
    ...(traceparent === undefined ? {} : { traceparent }),
    ...(tenant === undefined ? {} : { tenant }),
  });

  const worker = new QueueWorker({
    store,
    clock,
    scope,
    timers,
    logger,
    metrics,
    ...tuning,
    onRun: (run, error) => runs.push({ run, error }),
  });

  return { clock, timers, store, scope, logger, metrics, ids, queue, worker, runs };
}
