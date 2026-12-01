import type { AuditStamp } from '@ddd-ts-kit/kernel/application';
import { aggregateMapper } from '@ddd-ts-kit/kernel/infrastructure';
import { Account } from '{{alias.context}}/domain/aggregates/account.aggregate{{alias.ext}}';
import { DisplayName } from '{{alias.context}}/domain/value-objects/display-name.vo{{alias.ext}}';
import { EmailAddress } from '{{alias.context}}/domain/value-objects/email-address.vo{{alias.ext}}';
import type { accounts } from '{{alias.context}}/infrastructure/persistence/{{context.kebab}}.schema{{alias.ext}}';

type AccountRow = typeof accounts.$inferSelect;

export type AccountColumns = Omit<AccountRow, 'version' | keyof AuditStamp>;

export const AccountMapper = aggregateMapper({
  toDomain(row: AccountRow): Account {
    return Account.rehydrate(row.id, {
      email: EmailAddress.create(row.email),
      displayName: DisplayName.create(row.displayName),
      status: row.status,
      provisionedAt: row.provisionedAt,
      deactivatedAt: row.deactivatedAt ?? undefined,
    });
  },

  toRow(saved: Account): AccountColumns {
    const state = saved.toState();

    return {
      id: saved.id,
      email: state.email.value,
      displayName: state.displayName.value,
      status: state.status,
      provisionedAt: state.provisionedAt,
      deactivatedAt: state.deactivatedAt ?? null,
    };
  },
});
