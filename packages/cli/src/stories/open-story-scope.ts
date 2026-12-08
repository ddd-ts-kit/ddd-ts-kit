import { trunkExample } from '../commit/trunk-example';
import path from 'node:path';
import { CliError } from '../cli-error';
import { runGit } from '../commit/run-git';
import type { Config } from '../config';
import { addWorktree } from '../worker/add-worktree';
import { branchExists } from '../worker/branch-exists';
import { commitOf } from '../commit/commit-of';
import { type Base, baseOf } from '../worker/base-of';
import { ensureContainsBase } from '../worker/ensure-contains-base';
import { VERSION } from '../version';
import { writeInsideProject } from '../workspace/write-inside-project';
import { installDependencies } from '../worker/install-dependencies';
import { isWorktree } from '../worker/is-worktree';
import { installNotes } from '../worker/install-notes';
import { repositoryPrefix } from '../worker/repository-prefix';
import { upstreamOf } from '../worker/upstream-of';
import { worktreeOf } from '../worker/worktree-of';
import { storyFileOf } from '../acceptance/story-file-of';
import { Workspace } from '../workspace';
import { openStories } from './open-stories';
import { originOf } from './origin-of';
import { refuseTakenCode } from './refuse-taken-code';
import { readStoryPlace } from './read-story-place';
import type { StoryKind } from './story-kind';
import type { StoryPlace } from './story-place';
import type { StoryScope } from './story-scope';
import { STORY_SCOPE_FILE } from './story-scope-file';

const STORY = /^[A-Za-z0-9][A-Za-z0-9-]*$/;

/** What the caller asks for one story. */
export interface StoryRequest {
  readonly story: string;
  /** The worktree directory, relative to the project root; by default `.worktrees/<story>` in the project of the main checkout. */
  readonly worktree?: string;
  /** By default `story/<story>`, in lower case. One that only origin has is cut from its remote copy: the story resumes it. */
  readonly branch?: string;
  /** The ref the branch is cut from and merges back into; by default the branch the current one follows, else the current one. */
  readonly base?: string;
  /** `story` by default; `fix` for a story built behind locked regression specs. Kept from the file when the story resumes without it. */
  readonly kind?: StoryKind;
  /** Where the story comes from: an accepted intent or an incident record of the project. Kept from the file when the story resumes without it. */
  readonly from?: string;
  /**
   * The session that asks is attended by nobody: it stops before the build. Never kept from the
   * file: a run without it writes the file without the mark, and the session that builds is held to its report.
   */
  readonly headless: boolean;
  readonly dryRun: boolean;
  readonly install: boolean;
}

/** What the story is, where it comes from and whether this run was asked `--headless`, as `story.json` records them. */
interface StoryIdentity {
  readonly kind: StoryKind;
  readonly from?: string;
  readonly headless: boolean;
}

/**
 * Gives one story its place, where one session takes it to its pull request while other sessions
 * take other stories: a git worktree on its own branch cut from the base, its dependencies
 * installed, and `.ddd-ts-kit/story.json`. The worktree of a story already open is kept, and the
 * story resumes there; the story open in another worktree is refused, so that two sessions never
 * take the same one, and so is a code a branch of origin already uses, so that two people never
 * number rows under one code. Names the other open stories and the contexts they change.
 */
export function openStoryScope(root: string, config: Config, request: StoryRequest): StoryScope {
  const story = storyNamed(request.story);
  const prefix = repositoryPrefix(root);
  const base = baseOutsideStory(root, config, request.base);
  const { worktree, note } = worktreeOf(root, request.worktree, story.toLowerCase());
  const inside = path.join(worktree, prefix);
  const all = openStories(root, prefix);

  refuseOpenElsewhere(all, story, inside);

  const created = !isWorktree(root, worktree);
  const target = targetOf(root, { worktree, created, story, asked: request.branch }, base);
  const { seeds, ...identity } = identityOf(root, request, { inside, created });

  const install = request.dryRun
    ? undefined
    : prepare(root, { worktree, inside, created, install: request.install, story, base, target, config, ...identity });

  return {
    story,
    ...identity,
    seeds,
    dryRun: request.dryRun,
    worktree: inside,
    branch: target.branch,
    base: base.name,
    created,
    ...(install === undefined ? {} : { install }),
    others: all.filter((open) => open.story.toLowerCase() !== story.toLowerCase()),
    notes: [...[note, target.note].filter((text) => text !== undefined), ...installNotes(inside, config, install)],
  };
}

/** Where the worktree of the story stands, and the branch asked with `--branch`, if any. */
interface TargetRequest {
  readonly worktree: string;
  readonly created: boolean;
  readonly story: string;
  readonly asked: string | undefined;
}

/** The branch of the story, the commit a new one starts from, and what to say when that is not the base. */
interface Target {
  readonly branch: string;
  readonly start: string;
  readonly note?: string;
}

/**
 * The branch of the story, by default `story/<story>` in lower case, and where it starts. A kept
 * worktree must contain the base. A new one checks out a local branch as it is, the same person
 * resuming; else the code is refused when a branch of origin already uses it, and a branch asked
 * by name that only origin has starts from its remote copy, any other from the base.
 */
function targetOf(root: string, request: TargetRequest, base: Base): Target {
  const { worktree, created, story, asked } = request;
  const branch = asked ?? `story/${story.toLowerCase()}`;

  if (!created) {
    ensureContainsBase(worktree, runGit(worktree, ['branch', '--show-current'])?.trim() || 'HEAD', base);

    return { branch, start: base.commit };
  }

  if (branchExists(root, branch)) {
    return { branch, start: base.commit };
  }

  refuseTakenCode(root, { story, branch, asked: asked !== undefined });

  const pushed = asked === undefined ? undefined : commitOf(root, `refs/remotes/origin/${branch}`);

  return pushed === undefined
    ? { branch, start: base.commit }
    : {
        branch,
        start: pushed,
        note: `the branch ${branch} is cut from origin/${branch} as of the last fetch: the story resumes the work pushed there.`,
      };
}

function storyNamed(story: string): string {
  if (!STORY.test(story)) {
    throw new CliError(
      `"${story}" is not the code of a story.`,
      'Pass the code its rows start with in the plan: `US5` for the rows `US5.01`, `US5.02`.',
    );
  }

  return story;
}

/**
 * The kind and the origin asked, else those the story resumes with, else a plain story (the mark of a
 * headless run is the one asked, never the one the story resumes with); an origin
 * asked is read now, and refused when not an accepted intent nor an incident. `seeds` while the
 * story has an origin and no file yet (read on the trunk before the worktree exists).
 */
function identityOf(
  root: string,
  request: StoryRequest,
  place: { readonly inside: string; readonly created: boolean },
): StoryIdentity & { readonly seeds: boolean } {
  const existing = place.created ? undefined : readStoryPlace(place.inside);
  const from = request.from === undefined ? existing?.from : originOf(root, request.from);
  const ws = new Workspace(place.created ? root : place.inside, false);

  return {
    kind: request.kind ?? existing?.kind ?? 'story',
    ...(from === undefined ? {} : { from }),
    headless: request.headless,
    seeds: from !== undefined && storyFileOf(ws, request.story) === undefined,
  };
}

/** The base, which is never the branch of another story: a story is cut from the trunk. */
function baseOutsideStory(root: string, config: Config, base: string | undefined): Base {
  const open = readStoryPlace(root);

  if (base === undefined && open !== undefined) {
    throw new CliError(
      `${root} is the worktree of the story ${open.story}: its branch would be the base of the new one.`,
      `Run story-scope from the checkout of the trunk, or name the base: \`--base ${trunkExample(root)}\`.`,
    );
  }

  return baseOf(root, config, base ?? upstreamOf(root));
}

function refuseOpenElsewhere(
  open: readonly { story: string; worktree: string }[],
  story: string,
  inside: string,
): void {
  const elsewhere = open.find(
    (other) =>
      other.story.toLowerCase() === story.toLowerCase() && path.resolve(other.worktree) !== path.resolve(inside),
  );

  if (elsewhere !== undefined) {
    throw new CliError(
      `${story} is already open in ${elsewhere.worktree}: another session may be taking it.`,
      `Resume it there (\`cd ${elsewhere.worktree}\`), or close that worktree first; two sessions never take the same story.`,
    );
  }
}

/** What `prepare` needs: where, for which story, what it is and where it comes from, and whether to install. */
interface PreparedStory extends StoryIdentity {
  readonly worktree: string;
  readonly inside: string;
  readonly created: boolean;
  readonly install: boolean;
  readonly story: string;
  readonly base: Base;
  readonly target: Target;
  readonly config: Config;
}

/** The worktree it creates, the story file, then the clean install of a worktree it created, unless refused. */
function prepare(root: string, place: PreparedStory): ReturnType<typeof installDependencies> | undefined {
  const { worktree, inside, created, story, base, target, config, kind, from, headless } = place;
  const { branch } = target;

  if (created) {
    addWorktree(root, { worktree, branch, base: target.start });
  }

  const openedWith = created ? VERSION : readStoryPlace(inside)?.openedWith;

  const written: StoryPlace = {
    story,
    base: base.name,
    baseCommit: base.commit,
    branch,
    kind,
    ...(from === undefined ? {} : { from }),
    ...(openedWith === undefined ? {} : { openedWith }),
    ...(headless ? { headless } : {}),
  };

  writeInsideProject(inside, STORY_SCOPE_FILE, `${JSON.stringify(written, null, 2)}\n`);

  return created && place.install ? installDependencies(inside, config.stack.packageManager) : undefined;
}
