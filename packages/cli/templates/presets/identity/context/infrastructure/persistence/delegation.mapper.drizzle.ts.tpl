import type { AuditStamp } from '@ddd-ts-kit/kernel/application';
import { aggregateMapper } from '@ddd-ts-kit/kernel/infrastructure';
import { Delegation } from '{{alias.context}}/domain/aggregates/delegation.aggregate{{alias.ext}}';
import { DelegationPeriod } from '{{alias.context}}/domain/value-objects/delegation-period.vo{{alias.ext}}';
import { MemberRight } from '{{alias.context}}/domain/vocabularies/member-right.vocabulary{{alias.ext}}';
import type { delegations } from '{{alias.context}}/infrastructure/persistence/{{context.kebab}}.schema{{alias.ext}}';

const SEPARATOR = ',';

type DelegationRow = typeof delegations.$inferSelect;

export type DelegationColumns = Omit<DelegationRow, 'version' | keyof AuditStamp>;

export const DelegationMapper = aggregateMapper({
  toDomain(row: DelegationRow): Delegation {
    return Delegation.rehydrate(row.id, {
      organisationId: row.organisationId,
      delegatorId: row.delegatorId,
      delegateId: row.delegateId,
      rights: rightsOf(row.rights),
      period: DelegationPeriod.create(row.startsAt, row.endsAt),
      endedAt: row.endedAt ?? undefined,
    });
  },

  toRow(saved: Delegation): DelegationColumns {
    const state = saved.toState();

    return {
      id: saved.id,
      organisationId: state.organisationId,
      delegatorId: state.delegatorId,
      delegateId: state.delegateId,
      rights: state.rights.join(SEPARATOR),
      startsAt: state.period.startsAt,
      endsAt: state.period.endsAt,
      endedAt: state.endedAt ?? null,
    };
  },
});

/** The rights of a stored delegation, those the vocabulary no longer names left out. */
function rightsOf(stored: string): MemberRight[] {
  const lent = stored.split(SEPARATOR);

  return Object.values(MemberRight).filter((right) => lent.includes(right));
}
