import { CONCURRENCY_CONFLICT, type ConcurrencyReason } from '@ddd-ts-kit/kernel';

/**
 * What a write guarded by what was read is refused with when somebody else wrote first: the code
 * of a lost update, and the reason that promises the unit of work can go on.
 */
export const STALE_WRITE = {
  code: CONCURRENCY_CONFLICT,
  reason: 'stale-write',
} as const satisfies { readonly code: string; readonly reason: ConcurrencyReason };
