import { JobScheduler } from '@ddd-ts-kit/kernel/application';
import { definitionOf } from '../jobs/definition-of';
import type { EffectiveJob } from '../jobs/effective-job';
import { Instrumentation } from '../kernel/instrumentation';
import type { BoundPorts } from './bound-ports';

/** The declared jobs on the job scheduler: registered at creation, run by time while the application runs. */
export class JobLifecycle {
  private started = false;

  constructor(
    readonly jobs: readonly EffectiveJob[],
    private readonly ports: BoundPorts,
    private readonly runsByTime: boolean,
  ) {}

  /** Leaves the scheduler alone, unbuilt, in an application without job. */
  register(): void {
    if (this.jobs.length === 0) {
      return;
    }

    const scheduler = this.ports.resolve(JobScheduler);
    const instrument = this.ports.isBound(Instrumentation) ? this.ports.resolve(Instrumentation).job : undefined;

    for (const job of this.jobs) {
      scheduler.register(definitionOf(job, this.ports.resolve, instrument));
    }
  }

  async start(): Promise<void> {
    if (!this.runsByTime || this.jobs.length === 0 || this.started) {
      return;
    }

    this.started = true;
    await this.ports.resolve(JobScheduler).start();
  }

  /** Answers what failed, for the application to go on stopping the rest. */
  async stop(): Promise<unknown[]> {
    if (!this.started) {
      return [];
    }

    this.started = false;

    try {
      await this.ports.resolve(JobScheduler).stop();

      return [];
    } catch (error) {
      return [error];
    }
  }
}
