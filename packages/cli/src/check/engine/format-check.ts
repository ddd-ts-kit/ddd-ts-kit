import type { RuleExplanation } from '../model/rule-explanation';
import type { Violation } from '../model/violation';
import type { CheckResult } from './check-result';
import { fingerprinted } from './fingerprinted';
import { byPlace } from './by-place';
import { stdoutJson } from '../../json/stdout-json';

export type CheckFormat = 'text' | 'json' | 'github' | 'gitlab';

/** The reason of each explained rule, by rule id: empty when the check was not asked to explain. */
type Reasons = ReadonlyMap<string, string>;

const CODE_QUALITY_SEVERITIES = { error: 'major', warn: 'minor' } as const;

/** What opens the findings a base already reported, after those of the change, and a notice of one on GitHub. */
const BEFORE = 'Already reported before this change, by the base (not counted):';
const BEFORE_NOTE = 'Already reported before this change, by the base: not counted.';

/**
 * With explanations, text and json add them once per rule after the violations; an annotation of
 * github or gitlab is read alone, on its line of the diff, so it carries the reason of its rule.
 * Compared with a base, what the base already reported follows apart (a notice on GitHub); GitLab,
 * which compares a report with the one of the base itself, gets every finding.
 */
export function formatCheck(
  result: CheckResult,
  format: CheckFormat,
  explanations?: readonly RuleExplanation[],
): string {
  const reasons: Reasons = new Map(explanations?.map((explanation) => [explanation.id, explanation.why]));

  const before = result.before ?? [];

  if (format === 'gitlab') {
    return stdoutJson(codeQualityReport([...result.violations, ...before].sort(byPlace), reasons));
  }

  if (format === 'json') {
    return stdoutJson(jsonOf(result, explanations));
  }

  if (format === 'github') {
    return [
      ...result.violations.map((violation) => githubLine(violation, reasons)),
      ...before.map((violation) =>
        annotation(violation, 'notice', `${BEFORE_NOTE} ${annotationOf(violation, reasons)}`),
      ),
      summaryLine(result),
    ].join('\n');
  }

  const blocks = [
    ...result.violations.map(textLine),
    ...(before.length === 0 ? [] : [BEFORE, ...before.map(textLine)]),
    ...(explanations ?? []).map(explanationBlock),
  ];

  return [...blocks, summaryLine(result)].join('\n\n');
}

function jsonOf(result: CheckResult, explanations: readonly RuleExplanation[] | undefined): Record<string, unknown> {
  return {
    ok: result.errorCount === 0,
    errors: result.errorCount,
    warnings: result.warningCount,
    suppressions: result.suppressionCount,
    suppressed: result.suppressedCount,
    files: result.fileCount,
    violations: result.violations,
    ...(result.before === undefined ? {} : { before: result.before }),
    ...(explanations === undefined ? {} : { explanations }),
  };
}

function summaryLine(result: CheckResult): string {
  return `${plural(result.errorCount, 'error')}, ${plural(result.warningCount, 'warning')}, ${plural(result.suppressionCount, 'suppression')} in ${plural(result.fileCount, 'file')}.`;
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function textLine(violation: Violation): string {
  const label = violation.severity === 'error' ? 'error' : 'warn ';

  return `${violation.file}:${violation.line}  ${label}  ${violation.ruleId}\n  ${violation.message}\n  fix: ${violation.fix}`;
}

function explanationBlock({ id, description, why }: RuleExplanation): string {
  return `${id}\n  ${description}\n  why: ${why}`;
}

function githubLine(violation: Violation, reasons: Reasons): string {
  return annotation(violation, violation.severity === 'error' ? 'error' : 'warning', annotationOf(violation, reasons));
}

function annotation(violation: Violation, level: string, message: string): string {
  return `::${level} file=${escapeProperty(violation.file)},line=${violation.line},title=${escapeProperty(violation.ruleId)}::${escapeData(message)}`;
}

function annotationOf(violation: Violation, reasons: Reasons): string {
  const reason = reasons.get(violation.ruleId);

  return `${violation.message} Fix: ${violation.fix}${reason === undefined ? '' : ` Why: ${reason}`}`;
}

/** GitHub cuts an annotation at the first raw newline or unescaped separator. */
function escapeData(value: string): string {
  return value.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
}

function escapeProperty(value: string): string {
  return escapeData(value).replaceAll(':', '%3A').replaceAll(',', '%2C');
}

/** One issue of a GitLab Code Quality report per violation, under the fingerprint `check --changed-since` compares with too. */
function codeQualityReport(violations: readonly Violation[], reasons: Reasons): Record<string, unknown>[] {
  return fingerprinted(violations).map(({ violation, fingerprint }) =>
    toCodeQualityIssue(violation, fingerprint, reasons),
  );
}

/**
 * One issue of a GitLab Code Quality report. The fingerprint is stable across runs and does not
 * depend on the line, so a violation that merely moves is not reported as fixed and new.
 */
function toCodeQualityIssue(violation: Violation, fingerprint: string, reasons: Reasons): Record<string, unknown> {
  return {
    description: annotationOf(violation, reasons),
    check_name: violation.ruleId,
    fingerprint,
    severity: CODE_QUALITY_SEVERITIES[violation.severity],
    location: { path: violation.file, lines: { begin: violation.line } },
  };
}
