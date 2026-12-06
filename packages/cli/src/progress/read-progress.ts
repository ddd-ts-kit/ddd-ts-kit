import { runGit } from '../commit/run-git';
import type { Config } from '../config';
import { attributeMarkers } from '../story/attribute-markers';
import { projectContexts } from '../story/project-contexts';
import { unclosedStories } from '../story/unclosed-stories';
import type { Workspace } from '../workspace';
import type { CitedOnTrunk, Progress, RemainingCount, SlicesProgress } from './progress';
import { buildNextOf } from './build-next-of';
import { idsGivenTwice } from './ids-given-twice';
import { readRemaining } from './read-remaining';
import { readSlices, SLICES_FILE } from './read-slices';
import type { Remaining } from './remaining';
import { type Slice, SLICE_STATUS } from './slice';
import { statusRowOf } from './status-row-of';
import { type TrunkCitation, trunkCitations } from './trunk-citations';

const PLAN_FILE = 'docs/architecture/plan.md';

/** What the workers say of the rows: those on their way on a branch, those that landed with one. */
export interface RowsOfWorkers {
  /** The ids of the rows on a worker's branch with commits ahead of its base, which a row not done may wait for. */
  readonly onBranches: ReadonlySet<string>;
  /** The ids of the rows that landed on the trunk with a worker's branch, with the commit that took them in. */
  readonly landed: ReadonlyMap<string, string>;
}

/**
 * What `status` says, read from the plan, the slices table and the markers of the tree; a missing
 * file is not an error.
 */
export function readProgress(ws: Workspace, config: Config, workers: RowsOfWorkers): Progress {
  const slices = readSlices(ws);
  const remaining = readRemaining(ws, config);
  const around = { root: ws.root, ...workers, remaining, contexts: projectContexts(ws, config) };

  const planned = /^Next:[ \t]*(\S.*?)\s*$/m.exec(ws.read(PLAN_FILE) ?? '')?.[1] ?? null;
  const progress = slices === undefined ? null : slicesProgress(slices, around);
  const derived = buildNextOf(planned, progress?.rows ?? []);

  return {
    next: derived ?? planned,
    planNext: derived === undefined || derived === planned ? null : planned,
    slices: progress,
    remaining: countsOf(remaining, Object.keys(config.contexts)),
  };
}

/** What the rows are read against: the project, the branches of the workers and what landed, its markers and its contexts. */
interface Around {
  readonly root: string;
  readonly onBranches: ReadonlySet<string>;
  readonly landed: ReadonlyMap<string, string>;
  readonly remaining: readonly Remaining[];
  readonly contexts: readonly string[];
}

function slicesProgress(
  rows: readonly Slice[],
  { root, onBranches, landed, remaining, contexts }: Around,
): SlicesProgress {
  const ids = [...new Set(rows.map((row) => row.id))];
  const attribute = (markers: readonly Remaining[]) => attributeMarkers(root, markers, { ids, git: runGit });

  const owners = [...new Set(rows.map((row) => row.owner))].sort();
  const notDone = rows.filter((row) => row.status !== SLICE_STATUS.done);

  const landedNotDone = notDone.flatMap((row) => {
    const commit = landed.get(row.id);

    return commit === undefined ? [] : [{ id: row.id, commit }];
  });

  return {
    file: SLICES_FILE,
    rows: rows.map((row) => statusRowOf(row, { rows, onBranches })),
    landedNotDone,
    citedOnTrunk: citedOnTrunk(
      root,
      notDone.filter((row) => !landedNotDone.some(({ id }) => id === row.id)),
    ),
    byStatus: idsByStatus(rows),
    byOwner: Object.fromEntries(owners.map((owner) => [owner, idsByStatus(rows.filter((row) => row.owner === owner))])),
    duplicates: idsGivenTwice(rows),
    unscoped: [...new Set(rows.map((row) => row.id).filter((id) => /^\d+$/.test(id)))],
    unclosed: unclosedStories({ rows, remaining, contexts, attribute }),
  };
}

/** The rows among `open` that a commit of the trunk cites; git is read only when a row is open. */
function citedOnTrunk(root: string, open: readonly Slice[]): CitedOnTrunk[] {
  const cited = open.length === 0 ? new Map<string, TrunkCitation>() : trunkCitations(root);

  return open.flatMap((row) => {
    const citation = cited.get(row.id);

    return citation === undefined ? [] : [{ id: row.id, status: row.status, ...citation }];
  });
}

function idsByStatus(rows: readonly Slice[]): Record<string, string[]> {
  const statuses = [...new Set(rows.map((row) => row.status))].sort();

  return Object.fromEntries(
    statuses.map((status) => [status, rows.filter((row) => row.status === status).map((row) => row.id)]),
  );
}

function countsOf(remaining: readonly Remaining[], declared: readonly string[]): RemainingCount[] {
  const names = [...new Set([...declared, ...remaining.map((left) => left.context)])]
    .filter((name) => name !== '')
    .sort();

  const count = (context: string, kind: Remaining['kind']): number =>
    remaining.filter((left) => left.context === context && left.kind === kind).length;

  const counted = (context: string): RemainingCount => ({
    context,
    domain: count(context, 'domain'),
    platform: count(context, 'platform'),
    test: count(context, 'test'),
    review: count(context, 'review'),
  });

  const elsewhere = counted('');

  const isEmpty = (counts: RemainingCount): boolean =>
    counts.domain + counts.platform + counts.test + counts.review === 0;

  return [...names.map(counted), ...(isEmpty(elsewhere) ? [] : [elsewhere])];
}
