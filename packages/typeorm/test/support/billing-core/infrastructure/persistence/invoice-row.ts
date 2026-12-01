import type { AuditStamp, TenantScoped } from '@ddd-ts-kit/kernel/application';
import type { InvoiceState } from '../../domain/invoice';

export interface InvoiceRow extends InvoiceState, TenantScoped, AuditStamp {
  version: number;
}
