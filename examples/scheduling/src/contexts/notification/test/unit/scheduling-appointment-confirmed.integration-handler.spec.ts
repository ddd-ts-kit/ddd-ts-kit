import { describe, expect, it } from 'vitest';
import { RoleBasedAuthorizer } from '@ddd-ts-kit/auth';
import { authorizationModule } from '@ddd-ts-kit/auth/di';
import { InMemoryCommandBus } from '@ddd-ts-kit/kernel/infrastructure';
import { appointmentConfirmedV1 } from '@/contexts/scheduling/published-language';
import { notificationPermissions } from '@/contexts/notification/notification.permissions';
import { SchedulingAppointmentConfirmedIntegrationHandler } from '@/contexts/notification/application/integration/handlers/scheduling-appointment-confirmed.integration-handler';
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

describe('When scheduling publishes scheduling.appointment.confirmed', () => {
  it('listens to the type scheduling publishes', () => {
    const handler = new SchedulingAppointmentConfirmedIntegrationHandler(new InMemoryCommandBus());

    expect(handler).toBeInstanceOf(SchedulingAppointmentConfirmedIntegrationHandler);
    expect(SchedulingAppointmentConfirmedIntegrationHandler.eventType).toBe('scheduling.appointment.confirmed');
  });

  it('acts as a system actor named after its consumer name', () => {
    const handler = new SchedulingAppointmentConfirmedIntegrationHandler(new InMemoryCommandBus());

    expect(handler.actor).toMatchObject({ id: 'system:notification.scheduling-appointment-confirmed', type: 'system' });
  });

  it('sends a confirmation to the patient of the appointment', async () => {
    const { application, notificationRepository, mailer } = await arrange();

    await application.eventBus.publish([confirmed('event-1')]);

    expect(mailer.delivered).toEqual([
      { address: 'ada@example.test', recipientId: 'patient-1', kind: 'confirmation', appointmentId: 'appointment-1' },
    ]);

    expect(notificationRepository.all().map((sent) => sent.toState())).toMatchObject([
      { recipientId: 'patient-1', startsAt: new Date(startsAt), cause: 'event-1' },
    ]);
  });

  it('sends one notification when the same event is delivered twice', async () => {
    const { application, notificationRepository, mailer } = await arrange();

    await application.eventBus.publish([confirmed('event-1')]);
    await application.eventBus.publish([confirmed('event-1')]);

    expect(mailer.delivered).toHaveLength(1);
    expect(notificationRepository.count()).toBe(1);
  });

  it('keeps the reminder of the appointment planned for its start', async () => {
    const { application, reminderRepository } = await arrange();

    await application.eventBus.publish([confirmed('event-1')]);

    expect(reminderRepository.all().map((planned) => planned.toState())).toMatchObject([
      { appointmentId: 'appointment-1', startsAt: new Date(startsAt), status: 'planned' },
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

function confirmed(id: string) {
  return appointmentConfirmedV1.create(appointment, { id, occurredAt: new Date('2026-01-02T08:00:00.000Z') });
}
