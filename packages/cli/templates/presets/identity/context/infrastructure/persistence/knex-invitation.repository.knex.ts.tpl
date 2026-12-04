import type { Knex } from 'knex';
import type { Clock, ExecutionScope } from '@ddd-ts-kit/kernel/application';
{{#if style.declared}}
import { Repository } from '@ddd-ts-kit/kernel/declarations';
{{/if}}
import { type KnexContext, saveAggregate } from '@ddd-ts-kit/knex';
import type { Invitation } from '{{alias.context}}/domain/aggregates/invitation.aggregate{{alias.ext}}';
{{#if style.declared}}
import { InvitationRepository } from '{{alias.context}}/domain/repositories/invitation.repository{{alias.ext}}';
{{/if}}
{{#unless style.declared}}
import type { InvitationRepository } from '{{alias.context}}/domain/repositories/invitation.repository{{alias.ext}}';
{{/unless}}
import { {{context.constant}}_SCHEMA } from '{{alias.context}}/infrastructure/persistence/{{context.kebab}}.schema{{alias.ext}}';
import { InvitationMapper } from '{{alias.context}}/infrastructure/persistence/invitation.mapper{{alias.ext}}';
import type { InvitationRow } from '{{alias.context}}/infrastructure/persistence/invitation-row.schema{{alias.ext}}';

const TABLE = { schema: {{context.constant}}_SCHEMA, table: 'invitations' };

{{#if style.declared}}
@Repository(InvitationRepository)
{{/if}}
export class KnexInvitationRepository implements InvitationRepository {
  constructor(
    private readonly database: KnexContext,
    private readonly scope: ExecutionScope,
    private readonly clock: Clock,
  ) {}

  async findById(id: string): Promise<Invitation | undefined> {
    const row = await tableOf(this.database).where({ id }).first();

    return row === undefined ? undefined : InvitationMapper.toDomain(row);
  }

  async findByTokenHash(tokenHash: string): Promise<Invitation | undefined> {
    const row = await tableOf(this.database).where({ token_hash: tokenHash }).first();

    return row === undefined ? undefined : InvitationMapper.toDomain(row);
  }

  async save(saved: Invitation): Promise<void> {
    await saveAggregate(this.database, TABLE, {
      aggregate: saved,
      row: InvitationMapper.toRow(saved),
      scope: this.scope,
      clock: this.clock,
    });
  }
}

/** A function and not a method: a query builder is thenable, and a method that answers one is read as asynchronous by whatever wraps the adapter (tracing), which then answers a promise. */
function tableOf(database: KnexContext): Knex.QueryBuilder<InvitationRow, InvitationRow[]> {
  const table = database.executor()<InvitationRow, InvitationRow[]>('invitations');

  return table.withSchema({{context.constant}}_SCHEMA);
}
