import { ProcessRunner } from '@ddd-ts-kit/kernel/application';
import { DomainEventHandler } from '@ddd-ts-kit/kernel/declarations';
import { ConfirmationDeadlineProcess } from '@/contexts/scheduling/calendars/application/processes/confirmation-deadline.process';
import { AppointmentExpired } from '@/contexts/scheduling/calendars/domain/events/appointment-expired.event';

/** The step of the confirmation deadline of an appointment that is expired, in the unit of work that expired it. */
@DomainEventHandler(AppointmentExpired)
export class ConfirmationDeadlineOnExpiredEventHandler implements DomainEventHandler<AppointmentExpired> {
  private readonly process = new ConfirmationDeadlineProcess();

  constructor(private readonly processes: ProcessRunner) {}

  async handle(event: AppointmentExpired): Promise<void> {
    await this.processes.run(ConfirmationDeadlineProcess, event.aggregateId, (current) =>
      this.process.settled(current),
    );
  }
}
