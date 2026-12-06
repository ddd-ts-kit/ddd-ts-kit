import { runGit } from '../../commit/run-git';
import { rowIdsTwice } from './row-ids-twice';
import { isPlanFile } from '../../progress/plan-files/is-plan-file';
import { changedPaths } from './changed-paths';
import { commitOf } from '../../commit/commit-of';
import { conflictMarkers } from './conflict-markers';
import { deletedSpecs } from './deleted-specs';
import { droppedAdditions } from './dropped-additions';
import { isGeneratedText } from './is-generated-text';
import { isLineChecked } from './is-line-checked';
import { keptRows } from './kept-rows';
import { lineFindings, type MergeChanges } from './line-findings';
import { lineKey } from './line-key';
import { lostMigrations } from './lost-migrations';
import { lostTests } from './lost-tests';
import type { MergeCheck } from './merge-check';
import type { MergeFinding } from './merge-finding';
import type { MergeRepository } from './merge-repository';
import type { MergeSides } from './merge-sides';
import type { MergeToVerify } from './merge-to-verify';
import { isPlanFinding } from './is-plan-finding';
import { revisionFiles, WORKTREE } from './revision-files';
import { rowsOpenInArchive } from './rows-open-in-archive';
import { sideHunks } from './side-hunks';
import { untouchedByBranch } from './untouched-by-branch';

const WARNINGS: ReadonlySet<MergeFinding['kind']> = new Set(['revived', 'rewritten', 'superseded']);

/**
 * Checks one merge against its base and its two sides: the lines, rows, tests, spec files and
 * migrations it lost, the row ids it gave twice, the conflict markers it left, the lines it
 * brought back. For a merge
 * older than HEAD, an error HEAD no longer shows was repaired by a later commit; an error its
 * `Lost-Accepted:` trailer names was decided. Neither fails. A row id given twice is no removal:
 * no trailer accepts it.
 */
export function verifyMerge(repo: MergeRepository, merge: MergeToVerify): MergeCheck {
  const findings = findingsAt(repo, merge, { result: merge.commit ?? WORKTREE, since: [] });
  const later = laterKeys(repo, merge);
  const errors = findings.filter((finding) => !WARNINGS.has(finding.kind));
  const repaired = later === undefined ? [] : errors.filter((finding) => !later.has(keyOf(finding)));
  const standing = errors.filter((finding) => !repaired.includes(finding));
  const accepted = standing.filter((finding) => isAccepted(finding, merge.accepted));
  const { commit, subject, base, baseFrom, ours, theirs } = merge;

  return {
    ...(commit === undefined ? {} : { commit }),
    subject,
    base,
    baseFrom,
    ours,
    theirs,
    errors: standing.filter((finding) => !accepted.includes(finding)),
    warnings: findings.filter((finding) => WARNINGS.has(finding.kind)),
    accepted,
    repaired,
  };
}

/** What a merge lost, judged at `result`; `since` adds the pairs of revisions whose changes widen the scope. */
function findingsAt(
  repo: MergeRepository,
  merge: MergeToVerify,
  at: { result: string; since: ReadonlyArray<readonly [string, string]> },
): MergeFinding[] {
  const { base, ours, theirs } = merge;
  const pairs = [[base, ours], [base, theirs], [ours, at.result], [theirs, at.result], ...at.since] as const;
  const paths = changedPaths(repo.top, pairs);
  const read = (revision: string): Map<string, string> => revisionFiles(repo.top, revision, paths);
  const sides: MergeSides = { base: read(base), ours: read(ours), theirs: read(theirs), result: read(at.result) };
  const fork = runGit(repo.top, ['merge-base', ours, theirs])?.trim() ?? '';
  const forked = fork === '' ? sides.base : read(fork);
  const plans = paths.filter((file) => file.startsWith(repo.prefix) && isPlanFile(file.slice(repo.prefix.length)));

  const findings = [
    ...lineFindings(linesOf(sides, repo), changesOf(repo.top, merge, at.result), new Set(merge.kitWritten ?? [])),
    ...keptRows(sides, plans, forked),
    ...rowIdsTwice(sides, plans),
    ...rowsOpenInArchive(sides, plans, repo.prefix),
    ...lostTests(sides),
    ...deletedSpecs(sides),
    ...lostMigrations(sides),
    ...conflictMarkers(sides),
  ];

  if (fork === '') {
    return findings;
  }

  return [
    ...untouchedByBranch(findings, { ours: sides.ours, fork: forked }),
    ...droppedAdditions(repo, { fork, ours, theirs, result: at.result }, findings),
  ];
}

/** The hunks of each side against the base, and from each side to the result. */
function changesOf(top: string, { base, ours, theirs }: MergeToVerify, result: string): MergeChanges {
  return {
    fromBase: { ours: sideHunks(top, base, ours), theirs: sideHunks(top, base, theirs) },
    toResult: { ours: sideHunks(top, ours, result), theirs: sideHunks(top, theirs, result) },
  };
}

/** The files whose lines are compared: checked by their path, and written by no tool on any side. */
function linesOf(sides: MergeSides, repo: MergeRepository): MergeSides {
  const all = [sides.base, sides.ours, sides.theirs, sides.result];

  const generated = new Set(
    all.flatMap((files) => [...files].filter(([, content]) => isGeneratedText(content))).map(([file]) => file),
  );

  const kept = (files: ReadonlyMap<string, string>): Map<string, string> =>
    new Map([...files].filter(([file]) => isLineChecked(file, repo) && !generated.has(file)));

  return { base: kept(sides.base), ours: kept(sides.ours), theirs: kept(sides.theirs), result: kept(sides.result) };
}

/** The findings of a committed merge judged at HEAD, when HEAD is a later commit of its branch. */
function laterKeys(repo: MergeRepository, merge: MergeToVerify): Set<string> | undefined {
  const head = commitOf(repo.top, 'HEAD');
  const { commit } = merge;

  if (commit === undefined || head === undefined || head === commit) {
    return undefined;
  }

  if (runGit(repo.top, ['merge-base', '--is-ancestor', commit, head]) === undefined) {
    return undefined;
  }

  return new Set(findingsAt(repo, merge, { result: head, since: [[commit, head]] }).map(keyOf));
}

/**
 * A finding at HEAD is the same one when it points at the same place of a side; a marker, in the
 * same file; a row whose id is given twice, while the result gives that id twice, whatever its
 * rows say now and wherever they stand.
 */
function keyOf({ kind, file, line, text, id }: MergeFinding): string {
  if (kind === 'conflict-marker') {
    return `${kind}|${file}`;
  }

  if (isPlanFinding(kind)) {
    return `${kind}|${file}|${id}`;
  }

  return `${kind === 'rewritten' || kind === 'superseded' ? 'lost-line' : kind}|${file}|${line}|${text}`;
}

/**
 * Whether a trailer names the finding: by its file, or `file:line`, as a person or an earlier
 * version writes it; or by the file, the side and the text of the line, `file@side#hash`, as the
 * kit writes the lines it takes out, so that a loss of the other side at the same line is never
 * accepted for it. A row id given twice, or a row left open in the archive, is nothing a side lost:
 * it is never accepted.
 */
function isAccepted({ kind, file, line, side, text }: MergeFinding, entries: readonly string[]): boolean {
  if (isPlanFinding(kind)) {
    return false;
  }

  return entries.some((entry) => entry === file || entry === `${file}:${line}` || entry === lineKey(file, text, side));
}
