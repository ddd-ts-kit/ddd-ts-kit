import { createHash } from 'node:crypto';
import type { Violation } from '../model/violation';

/** A finding with its fingerprint. */
export interface Fingerprinted {
  readonly violation: Violation;
  readonly fingerprint: string;
}

/**
 * Each finding of a list, in its order, with its fingerprint: its rule, its file and what it
 * reports, never its line, so that a finding that merely moves keeps it; its rank among the
 * identical ones before it tells those apart. A GitLab report carries it, and `check
 * --changed-since` compares with it what the base already reported, each finding read as `read`
 * gives it (its file before a move, its message without the numbers that shift with a line).
 */
export function fingerprinted(
  violations: readonly Violation[],
  read: (violation: Violation) => Pick<Violation, 'ruleId' | 'file' | 'message'> = (violation) => violation,
): Fingerprinted[] {
  const seen = new Map<string, number>();

  return violations.map((violation) => {
    const { ruleId, file, message } = read(violation);
    const identity = [ruleId, file, message].join('\n');
    const rank = seen.get(identity) ?? 0;

    seen.set(identity, rank + 1);

    return { violation, fingerprint: createHash('sha256').update(`${identity}\n${rank}`).digest('hex') };
  });
}
