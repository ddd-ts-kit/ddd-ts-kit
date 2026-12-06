import fs from 'node:fs';
import path from 'node:path';
import { runGit } from '../commit/run-git';
import { archivedPlanOf } from '../progress/plan-files/archived-plan-of';
import { storyPlanOf } from '../progress/plan-files/story-plan-of';
import { readFiledSlices } from '../progress/read-filed-slices';
import { relinked } from '../progress/relinked';
import { appendedPlan } from '../progress/appended-plan';
import { holdsNothing } from '../progress/holds-nothing';
import { storyPlanText } from '../progress/story-plan-text';
import { takenRows } from '../progress/taken-rows';
import { Workspace } from '../workspace';
import { storyOf } from './story-of';

/** What follows the code in the name of a translation of its plan: `.fr.md`. */
const TRANSLATION = /^\.[a-z]{2}(?:-[A-Za-z]{2})?\.md$/;

/** What the archive of a closed story moved. */
export interface StoryArchive {
  /** The files of the plan its rows were in. */
  readonly from: readonly string[];
  /** Its file in the archive. */
  readonly to: string;
  /** `file`: its own file moved whole with `git mv`; `rows`: its rows and rule lines taken out of a shared file. */
  readonly how: 'file' | 'rows';
}

/**
 * Moves the plan of a story that can close to the archive, which the commands read only to resolve
 * an id: its own file whole, with `git mv` so that the rename is the caller's next commit, or its
 * rows and rule lines out of `slices.md` (or of another file) into a file of the archive. Each
 * relative link is written again from the place it leaves. Undefined when no open file of the plan
 * holds a row of the story: it is archived already.
 */
export function archiveStory(root: string, story: string): StoryArchive | undefined {
  const ws = new Workspace(root, false);
  const filed = readFiledSlices(ws) ?? [];
  const from = [...new Set(filed.filter(({ row }) => storyOf(row.id) === story).map(({ file }) => file))];
  const to = archivedPlanOf(story);

  if (from.length === 0) {
    return undefined;
  }

  const own = storyPlanOf(story);

  const whole =
    from.length === 1 &&
    from[0] === own &&
    !ws.exists(to) &&
    filed.every(({ file, row }) => file !== own || storyOf(row.id) === story);

  (whole ? moveFile : moveRows)(root, { story, from, to });

  return { from, to, how: whole ? 'file' : 'rows' };
}

interface Move {
  readonly story: string;
  readonly from: readonly string[];
  readonly to: string;
}

/** The file of the story and its translations (`US5.fr.md`) moved to the archive. */
function moveFile(root: string, { story, from, to }: Move): void {
  const [file = ''] = from;

  const translations = new Workspace(root, false)
    .list(path.posix.dirname(file))
    .filter((name) => name.startsWith(`${story}.`) && TRANSLATION.test(name.slice(story.length)));

  const moves = new Map([
    [file, to],
    ...translations.map(
      (name) => [`${path.posix.dirname(file)}/${name}`, `${path.posix.dirname(to)}/${name}`] as const,
    ),
  ]);

  fs.mkdirSync(path.dirname(path.join(root, to)), { recursive: true });

  for (const [moved, target] of moves) {
    renamed(root, { file: moved, to: target, along: moves });
  }
}

/** A file renamed in the index and the tree, its links written again; renamed on disk alone when git does not hold it. */
function renamed(
  root: string,
  { file, to, along }: { file: string; to: string; along: ReadonlyMap<string, string> },
): void {
  const text = fs.readFileSync(path.join(root, file), 'utf8');

  if (runGit(root, ['mv', '--', file, to]) === undefined) {
    fs.renameSync(path.join(root, file), path.join(root, to));
  }

  const moved = text
    .split('\n')
    .map((line) => relinked(line, { from: file, to, along }))
    .join('\n');

  if (moved !== text) {
    fs.writeFileSync(path.join(root, to), moved);
  }
}

/** The rows of the story and their rule lines taken out of each file, written in its file of the archive. */
function moveRows(root: string, { story, from, to }: Move): void {
  const target = path.join(root, to);

  const parts = from.map((file) => ({
    file,
    taken: takenRows(fs.readFileSync(path.join(root, file), 'utf8'), (id) => storyOf(id) === story),
  }));

  const archived = storyPlanText(
    story,
    parts.map(({ taken }) => taken),
    { from, to },
  );

  const present = textOf(target);

  for (const { file, taken } of parts) {
    left(root, file, taken.left);
  }

  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, appendedPlan(present, archived));
}

/**
 * The text of the file of the archive the story already has, read at once: undefined when there is none.
 * Anything else that stops the read stops the write that follows too.
 */
function textOf(file: string): string | undefined {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return undefined;
  }
}

/** What a file keeps once the rows of the story left it; a file left with its title alone is removed, as git sees it. */
function left(root: string, file: string, text: string): void {
  if (!holdsNothing(text)) {
    fs.writeFileSync(path.join(root, file), text);
  } else if (runGit(root, ['rm', '--quiet', '--force', '--', file]) === undefined) {
    fs.rmSync(path.join(root, file));
  }
}
