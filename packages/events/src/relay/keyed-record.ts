import type { IntegrationEvent } from '@ddd-ts-kit/kernel/application';

export interface KeyedRecord {
  readonly event: IntegrationEvent;
}
