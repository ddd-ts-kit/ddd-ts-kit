import type { DraftsReport } from './drafts-report';

/**
 * `drafts-check` for a reader: each finding as `file:line`, its severity and what is wrong, then
 * its fix on the line below; then one line that counts them over the drafts read.
 */
export function formatDraftsCheck(report: DraftsReport): string {
  const findings = report.findings.flatMap((finding) => [
    `${finding.file}:${finding.line}  ${finding.severity}  ${finding.message}`,
    `  fix: ${finding.fix}`,
  ]);

  const drafts = report.read.map((file) => file.slice(file.lastIndexOf('/') + 1)).join(', ');

  const verdict =
    report.findings.length === 0
      ? `No problem found in ${drafts}.`
      : `${plural(report.errors, 'error')}, ${plural(report.warnings, 'warning')} in ${drafts}.`;

  return [...findings, ...(findings.length === 0 ? [] : ['']), verdict].join('\n');
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
