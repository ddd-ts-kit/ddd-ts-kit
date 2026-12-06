import fs from 'node:fs';
import path from 'node:path';
import { checkContextNames } from './check-context-names';
import { checkGlossary } from './check-glossary';
import { checkHotSpots } from './check-hot-spots';
import { checkMapCycles } from './check-map-cycles';
import { checkOwnership } from './check-ownership';
import { checkPolicies } from './check-policies';
import { checkRules } from './check-rules';
import { DraftFile } from './draft-file';
import type { DraftFinding, DraftsReport } from './drafts-report';
import { type ReadDrafts, readDrafts } from './read-drafts';

/** The drafts of steps 1 to 4, in the order of the method, by the name of their file. */
const DRAFTS = ['discovery.md', 'contexts.md', 'glossary.md', 'context-map.md'] as const;

/** Each check, run when what it reads is there. */
const CHECKS: readonly ((read: ReadDrafts) => DraftFinding[])[] = [
  ({ timeline, owning }) => (timeline && owning ? checkOwnership(timeline, owning) : []),
  ({ timeline, owning, map }) => (timeline && owning && map ? checkPolicies(timeline, owning.holds, map) : []),
  ({ rules }) => (rules ? checkRules(rules.holds, rules.file) : []),
  ({ hotSpots }) => (hotSpots ? checkHotSpots(hotSpots.holds, hotSpots.file) : []),
  ({ glossary, contexts }) => (glossary ? checkGlossary(glossary, contexts) : []),
  ({ contexts, glossary, map }) => (contexts ? checkContextNames(contexts, glossary, map) : []),
  ({ map }) => (map ? checkMapCycles(map.holds, map.file) : []),
];

/**
 * The checks of the drafts found in `directory`, each run when the drafts it reads are there
 * and hold what it reads; a section or a table a check cannot find is said once, as a warning.
 * `shownAs` is the folder as a finding names it: `docs/architecture`.
 */
export function checkDrafts(directory: string, shownAs: string): DraftsReport {
  const drafts = DRAFTS.map((name) => draftIn(directory, shownAs, name));
  const { read, unread } = readDrafts(drafts);

  return reportOf(shownAs, drafts, [...unread, ...CHECKS.flatMap((check) => check(read))]);
}

function draftIn(directory: string, shownAs: string, name: string): DraftFile | undefined {
  const file = path.join(directory, name);

  return fs.existsSync(file) ? new DraftFile(path.posix.join(shownAs, name), fs.readFileSync(file, 'utf8')) : undefined;
}

function reportOf(
  shownAs: string,
  drafts: readonly (DraftFile | undefined)[],
  findings: readonly DraftFinding[],
): DraftsReport {
  const files = drafts.flatMap((draft) => (draft === undefined ? [] : [draft.shownAs]));
  const order = (finding: DraftFinding): number => files.indexOf(finding.file);
  const sorted = findings.toSorted((one, other) => order(one) - order(other) || one.line - other.line);

  return {
    directory: shownAs,
    read: files,
    errors: sorted.filter((finding) => finding.severity === 'error').length,
    warnings: sorted.filter((finding) => finding.severity === 'warning').length,
    findings: sorted,
  };
}
