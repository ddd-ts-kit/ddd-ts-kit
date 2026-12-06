import { formatCheck } from '../check/engine/format-check';
import { formatMergeVerification } from '../merge/lost/format-merge-verification';
import type { ScriptRun } from './script-run';
import type { SliceVerification } from './slice-verification';

const MERGES_WILL_BLOCK =
  '  restore each loss above before the commit: a later minor version fails the slice on them; `npx ddd-ts-kit verify-merge` alone already exits 1 on them';

const MIGRATIONS_BLOCK =
  "  put each migration above after the trunk's before the push: `npx ddd-ts-kit verify-merge` exits 1 on them, `--warn` included, and so does the pre-push hook";

/** The verification of a slice as a short report: each step, what failed with its cause, then what to do next. */
export function formatSliceVerification(verification: SliceVerification): string {
  const { check, context, since } = verification;
  const before = check.before?.length ?? 0;

  const checked = [
    check.errorCount === 0 ? 'ok' : `${check.errorCount} error(s)`,
    ...(check.warningCount > 0 ? [`${check.warningCount} warning(s)`] : []),
    ...(before > 0 ? [`${before} finding(s) the base already had, listed apart`] : []),
  ];

  return [
    ...step('regenerate', verification.regenerate),
    `check (changed since ${since}): ${checked.join(', ')}`,
    ...(check.violations.length + before > 0 ? indented(formatCheck(check, 'text')) : []),
    ...step(`tests of ${context}`, verification.tests),
    ...mergesLines(verification),
    ...nearTheLimitLines(verification),
    ...nextLines(verification),
    ...leftOutLines(verification),
    ...citedRemovalLines(verification),
  ].join('\n');
}

function step(name: string, run: ScriptRun): string[] {
  return run.ok ? [`${name}: ok`] : [`${name}: failed`, ...indented(run.output)];
}

/**
 * The merges of the branch: none, ok, or what each lost, as `verify-merge` reports it. In this
 * version what a merge lost is reported, loudly, without failing the slice: the check reaches
 * projects as a warning first. A migration that does not follow the trunk's is said apart: the
 * slice does not fail on it either, and the push is refused on it already.
 */
function mergesLines({ merges, since }: SliceVerification): string[] {
  const { errorCount, warningCount } = merges;
  const unordered = merges.migrations.length;
  const lost = errorCount - unordered;

  const counted = [
    ...(lost === 0 ? [] : [`${lost} error(s), not failing the slice in this version`]),
    ...(unordered === 0 ? [] : [`${unordered} migration(s) out of order, which the push is refused on`]),
    ...(warningCount === 0 ? [] : [`${warningCount} warning(s)`]),
  ];

  const verdict = merges.merges.length + errorCount === 0 ? 'none' : counted.join(', ') || 'ok';

  return [
    `merges since ${since}: ${verdict}`,
    ...(errorCount + warningCount === 0 ? [] : indented(formatMergeVerification(merges))),
    ...(lost === 0 ? [] : [MERGES_WILL_BLOCK]),
    ...(unordered === 0 ? [] : [MIGRATIONS_BLOCK]),
  ];
}

function nearTheLimitLines({ nearTheLimit }: SliceVerification): string[] {
  return nearTheLimit.length === 0
    ? []
    : [
        'near the 350-line limit: the next change to them starts by moving a concept out',
        ...nearTheLimit.map(({ file, lines }) => `  ${file} (${lines})`),
      ];
}

function nextLines({ ok, toStage, leftOut, context, commit }: SliceVerification): string[] {
  if (!ok) {
    return ['next: fix the causes above, then run verify-slice again'];
  }

  if (toStage.length === 0) {
    return leftOut.length === 0
      ? ['next: nothing to commit']
      : [
          `next: nothing of the slice of ${context} to commit; every change is left out below, outside the slice: a shared file is the conductor's, a file of another context its worker's`,
        ];
  }

  const staged = toStage.map((file) => `  ${file}`);

  return commit === undefined
    ? [
        `next: commit the slice, staging these paths one by one: feat(${context}): <the slice in business words>`,
        ...staged,
      ]
    : ['next: stage these paths one by one, then commit the slice with this command:', ...staged, `  ${commit}`];
}

/** Said whether the slice passed or not: an agent must never sweep these into its commit. */
function leftOutLines({ leftOut }: SliceVerification): string[] {
  return leftOut.length === 0
    ? []
    : [
        'left out: changed or new, but not part of the slice; never stage them with it (a person decides about them)',
        ...leftOut.map((file) => `  ${file}`),
      ];
}

/** Said whether the slice passed or not: the documents are corrected by the conductor, never by the slice. */
function citedRemovalLines({ citedRemovals }: SliceVerification): string[] {
  return citedRemovals.length === 0
    ? []
    : [
        'cited by the design of rows not done: names this slice removes (tell the conductor, as notes of your report)',
        ...citedRemovals.map(({ cited, candidates, document, line, rows }) => {
          const now =
            candidates.length === 0 ? '' : ` (now ${candidates.map((candidate) => candidate.name).join(' or ')})`;

          const owners = rows.length === 0 ? '' : ` (${rows.map((id) => `#${id}`).join(', ')})`;

          return `  \`${cited}\`${now}: ${document}:${line}${owners}`;
        }),
      ];
}

function indented(text: string): string[] {
  return text.split('\n').map((line) => `    ${line}`);
}
