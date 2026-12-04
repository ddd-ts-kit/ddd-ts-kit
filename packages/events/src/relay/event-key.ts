import type { IntegrationEvent } from '@ddd-ts-kit/kernel/application';

export type EventKey = (event: IntegrationEvent) => string | undefined;
