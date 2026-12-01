import type { ExecutionScope } from '@ddd-ts-kit/kernel/application';

/**
 * For a read model of tenant data: every row is written with the tenant of the work in
 * progress, in `property`, and every read and write is confined to it, an elevation widening
 * the reads only. Keys stay unique across tenants (the conflict of an insert is on the key
 * alone): a key that two tenants could share (a day, a slug) is a generated id, or carries the
 * tenant (`acme:2026-03-01`). Absent: one read model for every tenant.
 */
export interface TypeOrmReadModelTenant {
  readonly scope: ExecutionScope;
  /**
   * The property of the entity that holds the tenant (`tenantColumn()` declares it). Default `tenantId`. Declared
   * `select: false`, it stays out of the rows a read answers: for a row that does not carry its tenant.
   */
  readonly property?: string;
}
