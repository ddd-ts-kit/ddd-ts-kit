import type { AuditSortField, SortDirection } from '@ddd-ts-kit/kernel/application';

export interface SearchOrder {
  readonly field: AuditSortField;
  readonly direction: SortDirection;
}
