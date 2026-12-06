import type { Violation } from '../model/violation';

/** The order findings are reported in: by file, then line, then rule. */
export function byPlace(a: Violation, b: Violation): number {
  return a.file.localeCompare(b.file) || a.line - b.line || a.ruleId.localeCompare(b.ruleId);
}
