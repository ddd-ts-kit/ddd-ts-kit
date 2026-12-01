import type { IntegrationEventCallback } from '@ddd-ts-kit/kernel/application';

export interface EventSubscription {
  readonly type: string;
  readonly handler: IntegrationEventCallback;
}
