import { runGit } from '../commit/run-git';
import type { Config } from '../config';
import { attributeMarkers } from '../story/attribute-markers';
import { projectContexts } from '../story/project-contexts';
import { unclosedStories } from '../story/unclosed-stories';
import type { Workspace } from '../workspace';
import type { CitedOnTrunk, OpenInArchive, Progress, RemainingCount, SlicesProgress } from './progress';
import { buildNextOf } from './build-next-of';
import { idsGivenTwice } from './ids-given-twice';
import { readRemaining } from './read-remaining';
import { planFiles } from './plan-files/plan-files';
import { readArchivedSlices } from './read-archived-slices';
import { readFiledSlices } from './read-filed-slices';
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

/** What `status` is asked: the rows of the workers, and with `archived` the rows of the archive listed too. */
export interface ProgressRequest extends RowsOfWorkers {
  readonly archived?: boolean;
}

/**
 * What `status` says, read from the plan, the slices tables and the markers of the tree; a missing
 * file is not an error. The rows of the archive are listed with `archived` only, and read anyway
 * as done rows a dependency may name and as ids a new row may not take again.
 */
export function readProgress(ws: Workspace, config: Config, { archived, ...workers }: ProgressRequest): Progress {
  const { slices, ...plan } = plannedRows(ws, archived);
  const remaining = readRemaining(ws, config);
  const around = { root: ws.root, ...workers, ...plan, remaining, contexts: projectContexts(ws, config) };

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

/** The rows the plan lists, with the files read, the file of each row, and the archived rows when they are not listed. */
interface PlannedRows {
  readonly slices: readonly Slice[] | undefined;
  readonly closed: readonly Slice[];
  readonly files: readonly string[];
  readonly fileOf: ReadonlyMap<string, string>;
  readonly openInArchive: readonly OpenInArchive[];
}

function plannedRows(ws: Workspace, archived = false): PlannedRows {
  const filed = readFiledSlices(ws, { archived });
  const archive = readArchivedSlices(ws);

  return {
    slices: filed?.map(({ row }) => row),
    closed: archived ? [] : archive.map(({ row }) => row),
    openInArchive: archive
      .filter(({ row }) => row.status !== SLICE_STATUS.done)
      .map(({ row, file }) => ({ id: row.id, status: row.status, file })),
    files: planFiles(ws, { archived }),
    fileOf: new Map((filed ?? []).map(({ row, file }) => [row.id, file])),
  };
}

/** What the rows are read against: the project, the branches of the workers and what landed, its markers and its contexts. */
interface Around {
  readonly root: string;
  /** The rows of the archive not listed: done, and their ids taken. */
  readonly closed: readonly Slice[];
  /** The files of the plan the rows were read in. */
  readonly files: readonly string[];
  /** The file of the plan that holds each row, by id. */
  readonly fileOf: ReadonlyMap<string, string>;
  readonly openInArchive: readonly OpenInArchive[];
  readonly onBranches: ReadonlySet<string>;
  readonly landed: ReadonlyMap<string, string>;
  readonly remaining: readonly Remaining[];
  readonly contexts: readonly string[];
}

function slicesProgress(
  rows: readonly Slice[],
  { root, onBranches, landed, remaining, contexts, closed, files, fileOf, openInArchive }: Around,
): SlicesProgress {
  const ids = [...new Set(rows.map((row) => row.id))];
  const attribute = (markers: readonly Remaining[]) => attributeMarkers(root, markers, { ids, git: runGit });

  const owners = [...new Set(rows.map((row) => row.owner))].sort();
  const notDone = rows.filter((row) => row.status !== SLICE_STATUS.done);

  const landedNotDone = notDone.flatMap((row) => {
    const commit = landed.get(row.id);

    return commit === undefined ? [] : [{ id: row.id, commit, file: fileOf.get(row.id) ?? '' }];
  });

  return {
    files,
    rows: rows.map((row) => statusRowOf(row, { rows: [...rows, ...closed], onBranches })),
    landedNotDone,
    citedOnTrunk: citedOnTrunk(root, {
      open: notDone.filter((row) => !landedNotDone.some(({ id }) => id === row.id)),
      fileOf,
    }),
    byStatus: idsByStatus(rows),
    byOwner: Object.fromEntries(owners.map((owner) => [owner, idsByStatus(rows.filter((row) => row.owner === owner))])),
    duplicates: idsGivenTwice([...rows, ...closed]),
    openInArchive,
    unscoped: [...new Set(rows.map((row) => row.id).filter((id) => /^\d+$/.test(id)))],
    unclosed: unclosedStories({ rows, remaining, contexts, attribute }),
  };
}

/** The rows among `open` that a commit of the trunk cites; git is read only when a row is open. */
function citedOnTrunk(
  root: string,
  { open, fileOf }: { open: readonly Slice[]; fileOf: ReadonlyMap<string, string> },
): CitedOnTrunk[] {
  const cited = open.length === 0 ? new Map<string, TrunkCitation>() : trunkCitations(root);

  return open.flatMap((row) => {
    const citation = cited.get(row.id);

    return citation === undefined
      ? []
      : [{ id: row.id, status: row.status, file: fileOf.get(row.id) ?? '', ...citation }];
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
