import type { BoundarySignal } from './boundary-signal';

/** `status --boundaries` for a reader: one line per signal, what it is about, the fact, the skill to open. */
export function formatBoundaries(signals: readonly BoundarySignal[]): string {
  if (signals.length === 0) {
    return 'Boundary signals: none';
  }

  return [
    `Boundary signals: ${signals.length}, each a reason to look at a boundary again with its owner, never a failure`,
    ...signals.map(({ subject, fact, skill }) => `  ${subject}: ${fact} (skill ddd-ts-kit:${skill})`),
  ].join('\n');
}
