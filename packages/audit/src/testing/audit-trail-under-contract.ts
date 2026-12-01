import type { AuditReader, AuditTrail } from '@ddd-ts-kit/kernel/application';

export interface AuditTrailUnderContract extends AuditTrail, AuditReader {}
