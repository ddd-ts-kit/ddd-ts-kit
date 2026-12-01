{{#if audit.on}}
import { auditedSubjectKeys, type AuditSource } from '@ddd-ts-kit/audit';
{{/if}}
{{#if tenancy.any}}
{{#unless audit.on}}
import type { ExecutionScope } from '@ddd-ts-kit/kernel/application';
{{/unless}}
{{/if}}
import { PersonalDataCipher, type EventSourcingStores } from '@ddd-ts-kit/kernel/event-sourcing';
{{#if audit.on}}
import type { Audit } from '{{alias.platform}}/audit/create-audit{{alias.ext}}';
{{/if}}
import type { Persistence } from '{{alias.platform}}/database/persistence{{alias.ext}}';

/**
 * The event store as the platform hands it on: the stores an event-sourced repository adapter is
 * given (the events, the snapshots, the checkpoints of the projections the store feeds), the keys
 * of the data subjects and the cipher that seals a personal value of a stored event with the key
 * of its subject. An erasure destroys the key{{#if audit.on}}, and every erasure leaves a dated entry in the audit
 * trail, whoever asks for it{{/if}}. The keys live in the `subject_keys` table of the event store: a
 * deployment that promises erasure keeps them in a store of their own, with a shorter backup
 * retention than the events (docs/concepts/event-sourcing.md of ddd-ts-kit, "Personal data").
 */
export interface EventSourcing extends EventSourcingStores {
  readonly cipher: PersonalDataCipher;
}

{{#if audit.on}}
export function createEventSourcing(persistence: Persistence, audit: Audit, source: AuditSource): EventSourcing {
{{#if tenancy.any}}
  const stores = persistence.eventSourcing(source.scope);
{{/if}}
{{#unless tenancy.any}}
  const stores = persistence.eventSourcing;
{{/unless}}

  const subjectKeys = auditedSubjectKeys(stores.subjectKeys, audit.trail, {
    ...source,
    onLostRecord: audit.onLostRecord,
  });

  return { ...stores, subjectKeys, cipher: new PersonalDataCipher(subjectKeys) };
}
{{/if}}
{{#unless audit.on}}
export function createEventSourcing(persistence: Persistence{{#if tenancy.any}}, scope: ExecutionScope{{/if}}): EventSourcing {
{{#if tenancy.any}}
  const stores = persistence.eventSourcing(scope);
{{/if}}
{{#unless tenancy.any}}
  const stores = persistence.eventSourcing;
{{/unless}}
  const { subjectKeys } = stores;

  return { ...stores, cipher: new PersonalDataCipher(subjectKeys) };
}
{{/unless}}
