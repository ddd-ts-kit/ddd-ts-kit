import fs from 'node:fs';
import path from 'node:path';
import { staleNamesAt } from '../citations/stale-names-at';
import { CliError } from '../cli-error';
import { knownCommit } from '../commit/known-commit';
import { runGit } from '../commit/run-git';
import { WORKER_SCOPE_FILE } from '../commit/worker-scope-file';
import type { Config } from '../config';
import { KINDS } from '../generate/kinds';
import { inDialect } from '../package-manager/in-dialect';
import { readStoryPlace } from '../stories/read-story-place';
import { STORY_SCOPE_FILE } from '../stories/story-scope-file';
import { writeInsideProject } from '../workspace/write-inside-project';
import { addWorktree } from './add-worktree';
import { branchExists } from './branch-exists';
import { type BriefedRows, briefedRows } from './briefed-rows';
import { briefingOf } from './briefing-of';
import { designNote } from './design-note';
import { ensureContainsBase } from './ensure-contains-base';
import { type DependencyInstall, installDependencies } from './install-dependencies';
import { isWorktree } from './is-worktree';
import { baseOf } from './base-of';
import { repositoryPrefix } from './repository-prefix';
import { rowsSource } from './rows-source';
import type { WorkerScope } from './worker-scope';
import type { WorkerFile } from './worker-file';
import { workerGenerators } from './worker-generators';
import { worktreeOf } from './worktree-of';

/** What the caller asks for one worker. */
export interface WorkerRequest {
  readonly context: string;
  /** The worktree directory, relative to the project root; by default `.worktrees/<context>` in the project of the main checkout. */
  readonly worktree?: string;
  /** By default `build/<context>`. */
  readonly branch?: string;
  /** The ref the worktree is cut from and checked against; by default the current branch. */
  readonly base?: string;
  /** The ids of the rows to brief, in this order; by default every row of the context still to do. */
  readonly rows?: readonly string[];
  readonly dryRun: boolean;
  /** Whether a worktree this run creates gets its dependencies installed (`--no-install` says no). */
  readonly install: boolean;
  /**
   * In the worktree of a story: the worker builds there, one agent after the other, its scope
   * written in place, its base the base of the story; no worktree, branch or install of its own.
   */
  readonly here?: boolean;
}

/**
 * Gives one worker its place: a git worktree of the project on its own branch, cut from the
 * base, with its dependencies installed, the file that confines it to its context, and its
 * briefing. An existing worktree or branch is kept when it contains the base: only the file is
 * written again.
 */
export function openWorkerScope(root: string, config: Config, request: WorkerRequest): WorkerScope {
  const { context, dryRun } = request;
  const place = placeOf(root, config, request);
  const { project, worktree, branch, trunk, created, inside, placeNote } = place;
  const { slices, plans, notes, checkout } = rowsOfWorker(root, place, request);
  const rows = slices.map((row) => row.id);
  const citations = staleNamesAt(checkout, config, { ref: trunk, commit: place.baseCommit, rows });
  const install = prepareWorktree(root, request, { ...place, rows, manager: config.stack.packageManager });
  const generators = workerGenerators(KINDS);
  const worker = { config, context, project, root: inside, branch, trunk };
  const briefing = briefingOf({ ...worker, generators, slices, plans, citations });

  return {
    dryRun,
    context,
    project,
    worktree,
    root: inside,
    branch,
    trunk,
    created,
    scopeFile: path.join(inside, WORKER_SCOPE_FILE),
    generators,
    slices,
    citations,
    briefing,
    notes: [
      ...notes,
      ...designNote(citations),
      ...citations.notes,
      ...notesOf(root, dryRun ? root : inside, { manager: config.stack.packageManager, install, placeNote }),
    ],
  };
}

/** The rows of the worker, read where its worktree, when it exists, or this checkout has them. */
function rowsOfWorker(root: string, place: Place, request: WorkerRequest): BriefedRows {
  const source = rowsSource(root, place.created ? undefined : place.inside, request.rows);

  return briefedRows(source, request.context, request.rows);
}

/** The place of a worker as `prepareWorktree` needs it. */
interface PreparedPlace extends Place {
  readonly rows: readonly string[];
  readonly manager: Config['stack']['packageManager'];
}

/**
 * Outside a dry run: the worktree it creates, the file that confines the worker, then the clean
 * install of a worktree it created, unless refused; answers that install, if it made one.
 */
function prepareWorktree(root: string, request: WorkerRequest, place: PreparedPlace): DependencyInstall | undefined {
  const { worktree, branch, trunk, baseCommit, created, inside, rows, manager } = place;

  if (request.dryRun) {
    return undefined;
  }

  if (created) {
    addWorktree(root, { worktree, branch, base: baseCommit });
  }

  writeScope(inside, { context: request.context, rows: [...rows], base: trunk, branch }, baseCommit);

  return created && request.install ? installDependencies(inside, manager) : undefined;
}

/** What the worktree got of its dependencies: the install this run made, if it made one. */
interface Dependencies {
  readonly manager: Config['stack']['packageManager'];
  readonly install: DependencyInstall | undefined;
  /** Why the worktree is not under `.worktrees/`, when it is not. */
  readonly placeNote: string | undefined;
}

/** Where the worker works: its worktree, its branch, and the project inside that worktree. */
interface Place {
  readonly project: string;
  readonly worktree: string;
  readonly branch: string;
  /** The base by its name, as the briefing and the scope file keep it. */
  readonly trunk: string;
  /** The commit the base names, which git is given. */
  readonly baseCommit: string;
  /** False when the worktree is already one of the repository. */
  readonly created: boolean;
  readonly inside: string;
  /** Why the worktree is not under `.worktrees/`, when it is not. */
  readonly placeNote?: string;
}

function placeOf(root: string, config: Config, request: WorkerRequest): Place {
  if (request.here === true) {
    return herePlace(root, request);
  }

  const prefix = repositoryPrefix(root);
  const base = baseOf(root, config, request.base);
  const project = path.basename(root);
  const { worktree, note } = worktreeOf(root, request.worktree, request.context);
  const branch = request.branch ?? `build/${request.context}`;
  const created = !isWorktree(root, worktree);

  if (!created) {
    ensureContainsBase(worktree, runGit(worktree, ['branch', '--show-current'])?.trim() || 'HEAD', base);
  } else if (branchExists(root, branch)) {
    ensureContainsBase(root, branch, base);
  }

  return {
    project,
    worktree,
    branch,
    trunk: base.name,
    baseCommit: base.commit,
    created,
    inside: path.join(worktree, prefix),
    ...(note === undefined ? {} : { placeNote: note }),
  };
}

/** The worktree of the story itself, on its branch, the base of the story as the base of the worker. */
function herePlace(root: string, request: WorkerRequest): Place {
  const story = readStoryPlace(root);

  if (story === undefined) {
    throw new CliError(
      `--here briefs a worker inside the worktree of a story, and ${root} holds no ${STORY_SCOPE_FILE}.`,
      'Open the story first (`npx ddd-ts-kit story-scope <code>`), then run worker-scope --here from its worktree; elsewhere a worker gets its own worktree.',
    );
  }

  return {
    project: path.basename(root),
    worktree: root,
    branch: runGit(root, ['branch', '--show-current'])?.trim() || story.branch,
    ...hereBase(root, request.base ?? story.base),
    created: false,
    inside: root,
  };
}

/**
 * The guard of the plugin reads `context`; `status --workers` shows the rest. The commit the base
 * names now is recorded next to it: the base is a moving name, the commit tells later where the
 * branch started.
 */
function writeScope(inside: string, scope: WorkerFile & { readonly base: string }, baseCommit: string): void {
  const { branch, ...recorded } = scope;

  const written: WorkerFile = {
    ...recorded,
    baseCommit,
    ...(branch === undefined ? {} : { branch }),
  };

  writeInsideProject(inside, WORKER_SCOPE_FILE, `${JSON.stringify(written, null, 2)}\n`);
}

function notesOf(root: string, inside: string, dependencies: Dependencies): string[] {
  const ignored = runGit(inside, ['check-ignore', '--quiet', WORKER_SCOPE_FILE]) !== undefined;

  return [
    ...(dependencies.placeNote === undefined ? [] : [dependencies.placeNote]),
    ...(ignored
      ? []
      : [
          `${WORKER_SCOPE_FILE} is not ignored: add \`.ddd-ts-kit/\` to .gitignore on the trunk, so that no worker commits its scope.`,
        ]),
    ...dependencyNotes(root, inside, dependencies),
  ];
}

/** The time a passing install took; for a failed or skipped one, what to run before the worker starts. */
function dependencyNotes(root: string, inside: string, { manager, install }: Dependencies): string[] {
  if (install?.ok === true) {
    return [`dependencies installed in the worktree with \`${install.command}\` (${install.seconds} s).`];
  }

  if (inside === root || (install === undefined && fs.existsSync(path.join(inside, 'node_modules')))) {
    return [];
  }

  const failed = install === undefined ? '' : `\`${install.command}\` failed in the worktree (${install.seconds} s). `;
  const run = `Install the dependencies in the worktree before the worker starts: \`cd ${inside} && ${inDialect('npm ci', manager)}\`.`;
  const output = install === undefined ? [] : install.output.split('\n').map((line) => `  ${line}`);

  return [[`${failed}${run}`, ...output].join('\n')];
}

/** The base of a worker briefed inside a story: `--base`, else the base of the story, with the commit it names. */
function hereBase(root: string, name: string): Pick<Place, 'trunk' | 'baseCommit'> {
  const fix =
    'Fetch it first (`git fetch origin`), or pass a branch, a tag or a commit: `--base <branch, tag or commit>`.';

  return { trunk: name, baseCommit: knownCommit(root, name, fix) };
}
