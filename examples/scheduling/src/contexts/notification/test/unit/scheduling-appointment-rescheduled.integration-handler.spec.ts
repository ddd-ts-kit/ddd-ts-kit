import { describe, expect, it } from 'vitest';
import { RoleBasedAuthorizer } from '@ddd-ts-kit/auth';
import { authorizationModule } from '@ddd-ts-kit/auth/di';
import { InMemoryCommandBus } from '@ddd-ts-kit/kernel/infrastructure';
import { appointmentRescheduledV1 } from '@/contexts/scheduling/published-language';
import { notificationPermissions } from '@/contexts/notification/notification.permissions';
import { SchedulingAppointmentRescheduledIntegrationHandler } from '@/contexts/notification/application/integration/handlers/scheduling-appointment-rescheduled.integration-handler';
import { aReminder } from '@/contexts/notification/test/builders/reminder.builder';
import { aNotificationWorld } from '@/contexts/notification/test/worlds/notification.world';

const authorization = authorizationModule({
  authorizer: new RoleBasedAuthorizer({
    roles: { system: Object.values(notificationPermissions) },
    systemRole: 'system',
  }),
});

const startsAt = '2026-01-10T09:00:00.000Z';

const appointment = {
  appointmentId: 'appointment-1',
  calendarId: 'calendar-1',
  practiceId: 'practice-1',
  practitionerId: 'practitioner-1',
  patientId: 'patient-1',
  startsAt,
  endsAt: '2026-01-10T09:30:00.000Z',
  day: '2026-01-10',
};

describe('When scheduling publishes scheduling.appointment.rescheduled', () => {
  it('listens to the type scheduling publishes', () => {
    const handler = new SchedulingAppointmentRescheduledIntegrationHandler(new InMemoryCommandBus());

    expect(handler).toBeInstanceOf(SchedulingAppointmentRescheduledIntegrationHandler);
    expect(SchedulingAppointmentRescheduledIntegrationHandler.eventType).toBe('scheduling.appointment.rescheduled');
  });

  it('acts as a system actor named after its consumer name', () => {
    const handler = new SchedulingAppointmentRescheduledIntegrationHandler(new InMemoryCommandBus());

    expect(handler.actor).toMatchObject({
      id: 'system:notification.scheduling-appointment-rescheduled',
      type: 'system',
    });
  });

  it('sends a rescheduling to the patient of the appointment', async () => {
    const { application, notificationRepository, mailer } = await arrange();

    await application.eventBus.publish([rescheduled('event-1')]);

    expect(mailer.delivered).toEqual([
      { address: 'ada@example.test', recipientId: 'patient-1', kind: 'rescheduling', appointmentId: 'appointment-1' },
    ]);

    expect(notificationRepository.all().map((sent) => sent.toState())).toMatchObject([
      { recipientId: 'patient-1', startsAt: new Date(startsAt), cause: 'event-1' },
    ]);
  });

  it('sends one notification when the same event is delivered twice', async () => {
    const { application, notificationRepository, mailer } = await arrange();

    await application.eventBus.publish([rescheduled('event-1')]);
    await application.eventBus.publish([rescheduled('event-1')]);

    expect(mailer.delivered).toHaveLength(1);
    expect(notificationRepository.count()).toBe(1);
  });

  it('gives the moved appointment a new reminder, due 24 hours before the new start, even when the previous one was sent', async () => {
    const { application, reminderRepository } = await arrange();

    await reminderRepository.save(
      aReminder()
        .identifiedBy('reminder-1')
        .of('appointment-1')
        .plannedFor(new Date('2026-01-05T09:00:00.000Z'))
        .sent(new Date('2026-01-04T09:00:00.000Z'))
        .build(),
    );

    await application.eventBus.publish([rescheduled('event-1')]);

    expect(reminderRepository.all().map((planned) => planned.toState())).toMatchObject([
      {
        appointmentId: 'appointment-1',
        startsAt: new Date(startsAt),
        dueAt: new Date('2026-01-09T09:00:00.000Z'),
        status: 'planned',
      },
    ]);
  });
});

async function arrange() {
  const arranged = await aNotificationWorld({
    modules: [authorization],
    given: async ({ contacts }) => {
      await contacts.know('patient-1', 'ada@example.test');
    },
  });

  await arranged.application.start();

  return arranged;
}

function rescheduled(id: string) {
  return appointmentRescheduledV1.create(
    { ...appointment, previousStartsAt: '2026-01-05T09:00:00.000Z', previousDay: '2026-01-05' },
    { id, occurredAt: new Date('2026-01-02T08:00:00.000Z') },
  );
}
