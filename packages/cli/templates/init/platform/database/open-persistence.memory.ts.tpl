{{#if persistence.signals}}
import { InMemoryOutboxStore, InMemoryRelaySignal } from '@ddd-ts-kit/events';
{{/if}}
{{#unless persistence.signals}}
import { InMemoryOutboxStore } from '@ddd-ts-kit/events';
{{/unless}}
{{#if eventSourcing.on}}
import {
  InMemoryCheckpointStore,
  InMemoryEventStore,
  InMemorySnapshotStore,
  InMemorySubjectKeyStore,
} from '@ddd-ts-kit/kernel/event-sourcing';
import { InMemoryProcessedEventStore, InMemoryUnitOfWork } from '@ddd-ts-kit/kernel/infrastructure';
{{/if}}
{{#unless eventSourcing.on}}
import { InMemoryProcessedEventStore, InMemoryUnitOfWork } from '@ddd-ts-kit/kernel/infrastructure';
{{/unless}}
import type { Persistence } from '{{alias.platform}}/database/persistence{{alias.ext}}';

{{#if orm.custom}}
/**
 * Starts in memory. TODO(platform): replace each of the three adapters by the one of your
 * storage: a UnitOfWork keeping its transaction in an AsyncLocalStorage, an OutboxStore and a
 * ProcessedEventStore writing in that transaction. open-persistence.contract.spec.ts holds
 * them to the contract suites; repositories then receive your connection from here.
 */
{{/if}}
export function openPersistence(): Persistence {
{{#if persistence.signals}}
  const relaySignal = new InMemoryRelaySignal();

  return {
    unitOfWork: new InMemoryUnitOfWork(),
    outbox: new InMemoryOutboxStore({ signal: relaySignal }),
    relaySignal,
{{/if}}
{{#unless persistence.signals}}
  return {
    unitOfWork: new InMemoryUnitOfWork(),
    outbox: new InMemoryOutboxStore(),
{{/unless}}
    processedEvents: new InMemoryProcessedEventStore(),
{{#if eventSourcing.on}}
{{#if tenancy.any}}
    eventSourcing: (scope) => ({
      events: new InMemoryEventStore(scope),
      snapshots: new InMemorySnapshotStore(),
      checkpoints: new InMemoryCheckpointStore(),
      subjectKeys: new InMemorySubjectKeyStore(),
    }),
{{/if}}
{{#unless tenancy.any}}
    eventSourcing: {
      events: new InMemoryEventStore(),
      snapshots: new InMemorySnapshotStore(),
      checkpoints: new InMemoryCheckpointStore(),
      subjectKeys: new InMemorySubjectKeyStore(),
    },
{{/unless}}
{{/if}}
    close: () => Promise.resolve(),
  };
}
