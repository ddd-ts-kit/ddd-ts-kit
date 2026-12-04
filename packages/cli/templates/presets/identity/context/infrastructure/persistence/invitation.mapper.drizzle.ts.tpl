import type { AuditStamp } from '@ddd-ts-kit/kernel/application';
import { aggregateMapper } from '@ddd-ts-kit/kernel/infrastructure';
import { Invitation } from '{{alias.context}}/domain/aggregates/invitation.aggregate{{alias.ext}}';
import { EmailAddress } from '{{alias.context}}/domain/value-objects/email-address.vo{{alias.ext}}';
import type { invitations } from '{{alias.context}}/infrastructure/persistence/{{context.kebab}}.schema{{alias.ext}}';

type InvitationRow = typeof invitations.$inferSelect;

export type InvitationColumns = Omit<InvitationRow, 'version' | keyof AuditStamp>;

export const InvitationMapper = aggregateMapper({
  toDomain(row: InvitationRow): Invitation {
    return Invitation.rehydrate(row.id, {
      organisationId: row.organisationId,
      email: EmailAddress.create(row.email),
      role: row.role,
      tokenHash: row.tokenHash,
      invitedBy: row.invitedBy,
      delegationId: row.delegationId ?? undefined,
      issuedAt: row.issuedAt,
      expiresAt: row.expiresAt,
      status: row.status,
      answeredAt: row.answeredAt ?? undefined,
    });
  },

  toRow(saved: Invitation): InvitationColumns {
    const state = saved.toState();

    return {
      id: saved.id,
      organisationId: state.organisationId,
      email: state.email.value,
      role: state.role,
      tokenHash: state.tokenHash,
      invitedBy: state.invitedBy,
      delegationId: state.delegationId ?? null,
      issuedAt: state.issuedAt,
      expiresAt: state.expiresAt,
      status: state.status,
      answeredAt: state.answeredAt ?? null,
    };
  },
});
