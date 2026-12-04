import type { Clock, ExecutionScope } from '@ddd-ts-kit/kernel/application';
import { Repository } from '@ddd-ts-kit/kernel/declarations';
import { KnexContext, saveTenantAggregate, tenantTable } from '@ddd-ts-kit/knex';
import type { Appointment } from '@/contexts/scheduling/calendars/domain/aggregates/appointment.aggregate';
import { SlotTaken } from '@/contexts/scheduling/calendars/domain/errors/slot-taken.error';
import { AppointmentRepository } from '@/contexts/scheduling/calendars/domain/repositories/appointment.repository';
import { SCHEDULING_SCHEMA } from '@/contexts/scheduling/shared/infrastructure/persistence/scheduling.schema';
import { AppointmentMapper } from '@/contexts/scheduling/calendars/infrastructure/persistence/appointment.mapper';
import {
  APPOINTMENT_SLOT_HELD_ONCE,
  type AppointmentRow,
} from '@/contexts/scheduling/calendars/infrastructure/persistence/appointment-row.schema';
import { AppointmentStatus } from '@/contexts/scheduling/calendars/domain/vocabularies/appointment-status.vocabulary';

/** Tenant data: every statement reaches it through `tenantTable` or `saveTenantAggregate`, confined to the tenant of the work. */
const TABLE = { schema: SCHEDULING_SCHEMA, table: 'appointments' };

const ACTIVE = [AppointmentStatus.Requested, AppointmentStatus.Booked];
/** The SQLSTATE of PostgreSQL for a violated exclusion constraint. */
const EXCLUSION_VIOLATION = '23P01';
/** The SQLSTATE of PostgreSQL for the transaction it ends to break a deadlock. */
const DEADLOCK_DETECTED = '40P01';

@Repository(AppointmentRepository)
export class KnexAppointmentRepository implements AppointmentRepository {
  constructor(
    private readonly database: KnexContext,
    private readonly scope: ExecutionScope,
    private readonly clock: Clock,
  ) {}

  async findById(id: string): Promise<Appointment | undefined> {
    const row = await tenantTable<AppointmentRow>(this.database, this.scope, TABLE).where({ id }).first();

    return row === undefined ? undefined : AppointmentMapper.toDomain(row);
  }

  async heldOn(calendarId: string, from: Date, until: Date): Promise<readonly Appointment[]> {
    const rows = await tenantTable<AppointmentRow>(this.database, this.scope, TABLE)
      .where({ calendar_id: calendarId })
      .whereIn('status', ACTIVE)
      .where('starts_at', '<', until)
      .where('held_until', '>', from)
      .orderBy('starts_at');

    return rows.map((row) => AppointmentMapper.toDomain(row));
  }

  async heldBy(patientId: string, practitionerId: string, instant: Date): Promise<readonly Appointment[]> {
    const rows = await tenantTable<AppointmentRow>(this.database, this.scope, TABLE)
      .where({ patient_id: patientId, practitioner_id: practitionerId })
      .whereIn('status', ACTIVE)
      .where('starts_at', '>', instant)
      .orderBy('starts_at');

    return rows.map((row) => AppointmentMapper.toDomain(row));
  }

  async unconfirmedAt(instant: Date): Promise<readonly Appointment[]> {
    const rows = await tenantTable<AppointmentRow>(this.database, this.scope, TABLE)
      .where({ status: AppointmentStatus.Requested })
      .where('confirm_before', '<=', instant)
      .orderBy('confirm_before');

    return rows.map((row) => AppointmentMapper.toDomain(row));
  }

  /** The storage decides between two bookings of one slot: the one it refuses is told so in the words of the domain, not as a fault. */
  async save(saved: Appointment): Promise<void> {
    try {
      await saveTenantAggregate(this.database, TABLE, {
        aggregate: saved,
        row: AppointmentMapper.toRow(saved),
        scope: this.scope,
        clock: this.clock,
      });
    } catch (error) {
      if (isSlotHeldTwice(error) || (saved.isActive && isDeadlock(error))) {
        throw SlotTaken.forCalendar(saved.calendarId, saved.slot.startsAt);
      }

      throw error;
    }
  }
}

function isSlotHeldTwice(error: unknown): boolean {
  return (
    sqlStateOf(error) === EXCLUSION_VIOLATION &&
    typeof error === 'object' &&
    error !== null &&
    'constraint' in error &&
    error.constraint === APPOINTMENT_SLOT_HELD_ONCE
  );
}

/**
 * Two transactions that write overlapping slots at the same instant each wait for the other to
 * end before the constraint can answer: the server ends one of them, and the other holds the slot.
 */
function isDeadlock(error: unknown): boolean {
  return sqlStateOf(error) === DEADLOCK_DETECTED;
}

function sqlStateOf(error: unknown): unknown {
  return typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
}
