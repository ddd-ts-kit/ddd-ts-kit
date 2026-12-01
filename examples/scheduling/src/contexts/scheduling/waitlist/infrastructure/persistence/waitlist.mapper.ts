import { aggregateMapper } from '@ddd-ts-kit/kernel/infrastructure';
import { Waitlist } from '@/contexts/scheduling/waitlist/domain/aggregates/waitlist.aggregate';
import { Waiter } from '@/contexts/scheduling/waitlist/domain/value-objects/waiter.vo';
import type {
  WaitlistColumns,
  WaitlistRow,
} from '@/contexts/scheduling/waitlist/infrastructure/persistence/waitlist-row.schema';

type StoredWaiter = { readonly patientId: string; readonly appointmentTypeId: string; readonly joinedAt: string };

export const WaitlistMapper = aggregateMapper({
  toDomain(row: WaitlistRow): Waitlist {
    const waiters = (JSON.parse(row.waiters) as StoredWaiter[]).map((stored) =>
      Waiter.create({ ...stored, joinedAt: new Date(stored.joinedAt) }),
    );

    return Waitlist.rehydrate(row.id, {
      registeredAt: row.registered_at,
      calendarId: row.calendar_id,
      day: row.day,
      waiters,
    });
  },

  toRow(saved: Waitlist): WaitlistColumns {
    const state = saved.toState();

    const waiters = state.waiters.map(
      ({ patientId, appointmentTypeId, joinedAt }): StoredWaiter => ({
        patientId,
        appointmentTypeId,
        joinedAt: joinedAt.toISOString(),
      }),
    );

    return {
      id: saved.id,
      registered_at: state.registeredAt,
      calendar_id: state.calendarId,
      day: state.day,
      waiters: JSON.stringify(waiters),
    };
  },
});
