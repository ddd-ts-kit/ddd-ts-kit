import type { LockHolder } from './lock-holder';

/** The folder a command makes beside the lock while it takes it over from the holder it judged stale, one per holder. */
export function takeoverOf(lock: string, { startedAt, pid }: Pick<LockHolder, 'startedAt' | 'pid'>): string {
  return `${lock}.${startedAt}-${pid ?? 'unknown'}.takeover`;
}
