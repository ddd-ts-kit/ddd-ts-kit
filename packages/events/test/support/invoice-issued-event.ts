import type { IntegrationEvent } from '@ddd-ts-kit/kernel/application';
import { at, invoiceIssued } from './events';

export function invoiceIssuedEvent(id: string): IntegrationEvent {
  return invoiceIssued.create({ invoiceId: `inv-${id}`, orderId: 'order-1' }, { id, occurredAt: at });
}
