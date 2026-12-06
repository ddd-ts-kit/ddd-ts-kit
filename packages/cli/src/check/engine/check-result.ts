import type { Violation } from '../model/violation';

export interface CheckResult {
  readonly violations: Violation[];
  readonly errorCount: number;
  readonly warningCount: number;
  /** Violations silenced by a directive that gives a reason. */
  readonly suppressedCount: number;
  readonly suppressionCount: number;
  readonly fileCount: number;
  /**
   * Compared with a base (`check --changed-since`, `verify-slice`): the findings the base already
   * reported, listed apart and in no count; the others are the change's.
   */
  readonly before?: readonly Violation[];
}
