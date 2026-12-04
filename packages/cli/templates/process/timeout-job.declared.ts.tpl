import {
  processTimeoutDuePayload,
  type BackgroundJob,
  type BackgroundJobExecution,
  type ProcessRunner,
  type ProcessTimeoutDue,
} from '@ddd-ts-kit/kernel/application';
import { Background } from '@ddd-ts-kit/kernel/declarations';
import { {{name.pascal}}Process } from '{{alias.context}}/application/processes/{{name.kebab}}.process{{alias.ext}}';

@Background()
export class {{name.pascal}}TimeoutBackgroundJob implements BackgroundJob<ProcessTimeoutDue> {
  static readonly jobName = '{{process.timeoutJob}}';

  static readonly payload = processTimeoutDuePayload;

  private readonly {{name.camel}} = new {{name.pascal}}Process();

  constructor(private readonly processes: ProcessRunner) {}

  async run(due: ProcessTimeoutDue, execution: BackgroundJobExecution): Promise<void> {
    const delivered = { ...due, jobId: execution.jobId };

    await this.processes.timeout({{name.pascal}}Process, delivered, (current) => this.{{name.camel}}.timedOut(due.timeout, current));
  }
}
