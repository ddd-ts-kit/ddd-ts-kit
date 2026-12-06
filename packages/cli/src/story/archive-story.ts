import fs from 'node:fs';
import path from 'node:path';
import { runGit } from '../commit/run-git';
import { archivedPlanOf } from '../progress/plan-files/archived-plan-of';
import { storyPlanOf } from '../progress/plan-files/story-plan-of';
import { readFiledSlices } from '../progress/read-filed-slices';
import { relinked } from '../progress/relinked';
import { appendedPlan } from '../progress/appended-plan';
import { storyPlanText } from '../progress/story-plan-text';
import { takenRows } from '../progress/taken-rows';
import { Workspace } from '../workspace';
import { storyOf } from './story-of';

/** What the archive of a closed story moved, or would move under `--dry-run`. */
export interface StoryArchive {
  /** The files of the plan its rows were in. */
  readonly from: readonly string[];
  /** Its file in the archive. */
  readonly to: string;
  /** `file`: its own file moved whole with `git mv`; `rows`: its rows and rule lines taken out of a shared file. */
  readonly how: 'file' | 'rows';
  /** False under `--dry-run`: nothing was moved. */
  readonly moved: boolean;
}

/**
 * Moves the plan of a story that can close to the archive, which the commands read only to resolve
 * an id: its own file whole, with `git mv` so that the rename is the caller's next commit, or its
 * rows and rule lines out of `slices.md` (or of another file) into a file of the archive. Each
 * relative link is written again from the place it leaves. Undefined when no open file of the plan
 * holds a row of the story: it is archived already.
 */
export function archiveStory(root: string, story: string, write: boolean): StoryArchive | undefined {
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

  if (write) {
    (whole ? moveFile : moveRows)(root, { story, from, to });
  }

  return { from, to, how: whole ? 'file' : 'rows', moved: write };
}

interface Move {
  readonly story: string;
  readonly from: readonly string[];
  readonly to: string;
}

/** The file of the story renamed in the index and the tree, its links written again; renamed on disk alone when git does not hold it. */
function moveFile(root: string, { from, to }: Move): void {
  const [file = ''] = from;
  const text = fs.readFileSync(path.join(root, file), 'utf8');

  fs.mkdirSync(path.dirname(path.join(root, to)), { recursive: true });

  if (runGit(root, ['mv', '--', file, to]) === undefined) {
    fs.renameSync(path.join(root, file), path.join(root, to));
  }

  const moved = text
    .split('\n')
    .map((line) => relinked(line, file, to))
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

  const present = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : undefined;

  for (const { file, taken } of parts) {
    fs.writeFileSync(path.join(root, file), taken.left);
  }

  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, appendedPlan(present, archived));
}
