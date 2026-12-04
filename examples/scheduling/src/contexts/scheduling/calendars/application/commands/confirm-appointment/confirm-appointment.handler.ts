import type { Clock } from '@ddd-ts-kit/kernel/application';
import { CommandHandler } from '@ddd-ts-kit/kernel/declarations';
import { UnknownAppointment } from '@/contexts/scheduling/calendars/domain/errors/unknown-appointment.error';
import type { AppointmentRepository } from '@/contexts/scheduling/calendars/domain/repositories/appointment.repository';
import { ConfirmAppointmentCommand } from '@/contexts/scheduling/calendars/application/commands/confirm-appointment/confirm-appointment.command';

@CommandHandler(ConfirmAppointmentCommand)
export class ConfirmAppointmentHandler implements CommandHandler<ConfirmAppointmentCommand> {
  constructor(
    private readonly appointmentRepository: AppointmentRepository,
    private readonly clock: Clock,
  ) {}

  async execute(command: ConfirmAppointmentCommand): Promise<string> {
    const appointment = await this.appointmentRepository.findById(command.appointmentId);

    if (appointment === undefined) {
      throw UnknownAppointment.forAppointment(command.appointmentId);
    }

    appointment.confirm(this.clock.now());

    await this.appointmentRepository.save(appointment);

    return appointment.id;
  }
}
