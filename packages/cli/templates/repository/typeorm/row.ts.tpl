{{#if tenant.scoped}}
import type { AuditStamp, TenantScoped } from '@ddd-ts-kit/kernel/application';
{{/if}}
{{#unless tenant.scoped}}
import type { AuditStamp } from '@ddd-ts-kit/kernel/application';
{{/unless}}

export interface {{aggregate.pascal}}Columns {
  id: string;
{{#if personal.any}}
{{personal.typeormRow}}
{{/if}}
  // TODO(domain): add one field per field of {{aggregate.pascal}}State, as the entity schema of {{context.kebab}}.schema.ts declares it.
}

export interface {{aggregate.pascal}}Row extends {{aggregate.pascal}}Columns, {{#if tenant.scoped}}TenantScoped, {{/if}}AuditStamp {
  version: number;
}
