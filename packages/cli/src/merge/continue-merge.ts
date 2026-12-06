import fs from 'node:fs';
import path from 'node:path';
import { isRecord } from '../config/values/is-record';
import { PRISMA_SCHEMA_FOLDER } from '../prisma-schema';
import { runScript } from '../slice/run-script';
import { commitMerge } from './commit-merge';
import { gitProcess } from './git-process';
import { lostLinesGate } from './lost-lines-gate';
import type { MergeContext } from './merge-context';
import type { LostLines, MergeReport, Settled, StepRun } from './merge-report';
import { type MergeState, mergeState } from './merge-state';
import { MERGE_STEPS } from './merge-steps';
import { NEXT_STEPS } from './next-steps';
import { settleTableNames } from './settle-table-names';
import { stageRewritten } from './stage-rewritten';
import { unmergedEntries } from './unmerged-entries';

/** How `--continue` goes on. */
export interface ContinueOptions {
  readonly acceptLost: boolean;
  readonly now: Date;
}

const MARKER = /^(?:<{7}|={7}|>{7}|\|{7})(?: |$)/m;

/**
 * Goes on with a merge whose conflicts are settled: refuses while a path is unmerged or keeps
 * conflict markers, runs the steps not done yet (install, migrations, decision records), then
 * regenerate, the lost-lines gate on the uncommitted result, and the commit of the merge's
 * paths. Each stop keeps the merge in progress and its state for the next `--continue`.
 */
export function continueMerge(context: MergeContext, state: MergeState, options: ContinueOptions): MergeReport {
  const unsettled = unsettledPaths(context, state);

  if (unsettled !== undefined) {
    return stopped(context, state, { why: unsettled, next: NEXT_STEPS.resolve });
  }

  let current = state;

  for (const step of (['install', 'migrations', 'adrs'] as const).filter((name) => !state.done.includes(name))) {
    const outcome = MERGE_STEPS[step](context, current, options.now);

    current = {
      ...current,
      report: outcome.report,
      done: outcome.stop === undefined ? [...current.done, step] : current.done,
    };

    if (outcome.stop !== undefined) {
      return stopped(context, current, outcome.stop);
    }

    mergeState.write(context.root, current);
  }

  return checkedAndCommitted(context, current, options);
}

function checkedAndCommitted(context: MergeContext, state: MergeState, options: ContinueOptions): MergeReport {
  // Before the project is regenerated and checked: an index that names one table twice does not compile.
  const named = withNames(context, state);
  const regenerate = regenerated(context);

  stageRewritten(context.repo);

  const withRegenerate: MergeState = { ...named, report: { ...named.report, regenerate } };

  if (regenerate.status === 'failed') {
    return stopped(context, withRegenerate, { why: '`npm run regenerate` failed', next: NEXT_STEPS.regenerate });
  }

  const client = prismaClient(context);

  if (client?.status === 'failed') {
    return stopped(
      context,
      { ...withRegenerate, report: { ...withRegenerate.report, client } },
      { why: '`npm run db:client` failed', next: NEXT_STEPS.client },
    );
  }

  const lostLines = lostLinesGate(context.repo, options.acceptLost);

  const checked: MergeState = {
    ...withRegenerate,
    report: { ...withRegenerate.report, ...(client === undefined ? {} : { client }), lostLines },
  };

  const stop = findingsStop(lostLines);

  if (stop !== undefined) {
    return stopped(context, checked, stop);
  }

  return committed(context, checked);
}

/** Why the findings of the gate stop the merge: what it lost, the row ids it gives twice, the rows left open in the archive. */
function findingsStop({ errors }: LostLines): { why: string; next: string } | undefined {
  const twice = errors.filter(({ kind }) => kind === 'row-id-twice').length;
  const archived = errors.filter(({ kind }) => kind === 'row-open-in-archive').length;
  const lost = errors.length - twice - archived;

  const reasons = [
    ...(lost === 0 ? [] : [`the merge lost ${lost} line(s), row(s) or test(s)`]),
    ...(twice === 0 ? [] : [`${twice} row(s) of the merged slices share their number`]),
    ...(archived === 0 ? [] : [`${archived} row(s) not done went to the archive of the plan`]),
  ];

  return reasons.length === 0 ? undefined : { why: reasons.join(', and '), next: nextOf(lost, twice) };
}

/** What to do first: restore what was lost, then number the rows, then take the rows out of the archive. */
function nextOf(lost: number, twice: number): string {
  if (lost > 0) {
    return NEXT_STEPS.lostLines;
  }

  return twice > 0 ? NEXT_STEPS.rowNumbers : NEXT_STEPS.openInArchive;
}

/**
 * The state with what the merge says of the names of the schema index now: a `--continue` after
 * one that stopped settles them again, and what an earlier run said of them gives way to what
 * holds now, each sentence once.
 */
function withNames(context: MergeContext, state: MergeState): MergeState {
  const earlier = new Set(state.names ?? []);
  const kept = state.report.automatic.filter(({ how }) => !earlier.has(how));
  const settled = tableNames(context, state);
  const said = settled.filter((one) => !kept.some(({ file, how }) => file === one.file && how === one.how));

  return { ...state, report: { ...state.report, automatic: [...kept, ...said] }, names: settled.map(({ how }) => how) };
}

/**
 * The names of the schema index, settled between the two sides. Nothing of it may stop the merge:
 * what goes wrong is said in the report, the index left as the merge wrote it.
 */
function tableNames(context: MergeContext, { report, ours }: MergeState): Settled[] {
  if (context.config === undefined) {
    return [];
  }

  const file = `${context.repo.prefix}${context.config.platformDir}/database/schema.ts`;

  try {
    return settleTableNames(context, { trunk: report.trunk.commit, ours });
  } catch (error) {
    return [{ file, kind: 'registry', how: `the kit wrote no name in it: settling them failed (${String(error)})` }];
  }
}

/** Commits the paths of the merge, or stops on what blocks it. */
function committed(context: MergeContext, checked: MergeState): MergeReport {
  const commit = commitMerge(context.repo);
  const report = { ...checked.report, leftOut: commit.leftOut };

  if (commit.commit === undefined) {
    const why =
      commit.failure === undefined
        ? "changed paths that are not the merge's"
        : `git commit refused:\n${commit.failure}`;

    return stopped(
      context,
      { ...checked, report },
      { why, next: commit.failure === undefined ? NEXT_STEPS.leftOut : NEXT_STEPS.commit },
    );
  }

  mergeState.remove(context.root);

  const { stop, ...settled } = report;

  return {
    ...settled,
    status: 'committed',
    commit: commit.commit,
    next: checked.toLand ? NEXT_STEPS.landed : NEXT_STEPS.committed,
  };
}

/** The paths still unmerged in the index, or still holding conflict markers; undefined when every one is settled. */
function unsettledPaths({ repo }: MergeContext, { report }: MergeState): string | undefined {
  const unmerged = [...unmergedEntries(repo.top).keys()];

  if (unmerged.length > 0) {
    return `still unmerged: ${unmerged.join(', ')}`;
  }

  const marked = report.forYou
    .map((entry) => entry.file)
    .filter((file) => MARKER.test(readIfPresent(path.join(repo.top, file))));

  return marked.length === 0 ? undefined : `conflict markers left in ${marked.join(', ')}`;
}

/** `npm run regenerate` of the project; skipped without the config of the kit or without the script. */
function regenerated({ root, config }: MergeContext): StepRun {
  if (config === undefined) {
    return { status: 'skipped', output: 'no ddd-ts-kit.config.json: nothing is derived here' };
  }

  if (!hasScript(root, 'regenerate')) {
    return {
      status: 'skipped',
      output: 'package.json has no "regenerate" script: run `npx ddd-ts-kit init --force` to add it',
    };
  }

  const run = runScript({ root, manager: config.stack.packageManager, script: 'regenerate' });

  return run.ok ? { status: 'ok' } : { status: 'failed', output: run.output };
}

/**
 * `npm run db:client` when the merge changed a Prisma schema (the index or the working tree differs from HEAD under
 * prisma/schema): the git-ignored client and the schema of the in-process test database are derived from it. Drizzle,
 * Knex and TypeORM derive nothing of the kind: their test database reads the tracked sources at run time.
 */
function prismaClient({ root, config, repo }: MergeContext): StepRun | undefined {
  if (config?.stack.orm !== 'prisma' || !hasScript(root, 'db:client')) {
    return undefined;
  }

  const changed = gitProcess(repo.top, ['diff', '--name-only', 'HEAD', '--', `${repo.prefix}${PRISMA_SCHEMA_FOLDER}`]);

  if (changed.stdout.trim() === '') {
    return undefined;
  }

  const run = runScript({ root, manager: config.stack.packageManager, script: 'db:client' });

  return run.ok ? { status: 'ok' } : { status: 'failed', output: run.output };
}

function hasScript(root: string, script: string): boolean {
  try {
    const manifest: unknown = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

    return isRecord(manifest) && isRecord(manifest['scripts']) && typeof manifest['scripts'][script] === 'string';
  } catch {
    return false;
  }
}

function stopped(context: MergeContext, state: MergeState, stop: { why: string; next: string }): MergeReport {
  const report: MergeReport = { ...state.report, status: 'stopped', stop: stop.why, next: stop.next };

  mergeState.write(context.root, { ...state, report });

  return report;
}

function readIfPresent(file: string): string {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}
