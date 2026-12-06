import type { MergeFinding } from './merge-finding';

/** Whether a finding is a fault of the merged plan rather than a loss: no `Lost-Accepted:` trailer accepts it. */
export function isPlanFinding(kind: MergeFinding['kind']): boolean {
  return kind === 'row-id-twice' || kind === 'row-open-in-archive';
}
