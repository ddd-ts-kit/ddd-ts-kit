import { aggregateMapper } from '@ddd-ts-kit/kernel/infrastructure';
import { Delegation } from '@/contexts/identity/domain/aggregates/delegation.aggregate';
import { Desk } from '@/contexts/identity/domain/value-objects/desk.vo';
import type {
  DelegationColumns,
  DelegationRow,
} from '@/contexts/identity/infrastructure/persistence/delegation-row.schema';

export const DelegationMapper = aggregateMapper({
  toDomain(row: DelegationRow): Delegation {
    return Delegation.rehydrate(row.id, {
      registeredAt: row.registered_at,
      desk: Desk.create(row.practice_id, row.practitioner_id),
      assistantId: row.assistant_id,
      availabilityIncluded: row.availability_included,
      endsAt: row.ends_at ?? undefined,
      ended: row.ended_at === null || row.end_cause === null ? undefined : { at: row.ended_at, cause: row.end_cause },
    });
  },

  toRow(saved: Delegation): DelegationColumns {
    const state = saved.toState();

    return {
      id: saved.id,
      registered_at: state.registeredAt,
      practice_id: state.desk.practiceId,
      practitioner_id: state.desk.practitionerId,
      assistant_id: state.assistantId,
      availability_included: state.availabilityIncluded,
      ends_at: state.endsAt ?? null,
      ended_at: state.ended?.at ?? null,
      end_cause: state.ended?.cause ?? null,
    };
  },
});
