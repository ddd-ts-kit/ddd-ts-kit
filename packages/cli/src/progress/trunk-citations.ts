import path from 'node:path';
import { commitOf } from '../commit/commit-of';
import { runGit } from '../commit/run-git';
import { sliceCommits } from '../commit/slice-commits';
import { WORKER_SCOPE_FILE } from '../commit/worker-scope-file';
import { TRUNKS } from '../merge/trunk-of';
import { readStoryPlace } from '../stories/read-story-place';
import { readWorkerFile } from '../worker/read-worker-file';
import { SLICES_FILE, STORY_PLANS } from './plan-files/plan-places';

/** The branches that stand for the trunk in a repository no remote names it in. */
const LOCAL_TRUNKS = ['main', 'master'];

/** The commit of the trunk that cites a row. */
export interface TrunkCitation {
  /** The short hash. */
  readonly commit: string;
  readonly subject: string;
}

/**
 * The rows a `Slice:` trailer of a commit of the trunk cites, by id, each with the newest such
 * commit. The trunk is the base the checkout records (`.ddd-ts-kit/worker.json`, else
 * `.ddd-ts-kit/story.json`), else origin/HEAD, else origin/main, else the local main or master.
 * Its history is read from the commit that added the first file of the plan to it, which no older commit can
 * cite a row of: one `git log` to find that commit, one for the trailers. Empty without git,
 * without a commit, or without a trunk that holds a file of the plan.
 */
export function trunkCitations(root: string): Map<string, TrunkCitation> {
  const cited = new Map<string, TrunkCitation>();
  const trunk = trunkCommit(root);
  const planned = trunk === undefined ? undefined : plannedAt(root, trunk);

  if (trunk === undefined || planned === undefined) {
    return cited;
  }

  const since = ['--not', `${planned}^@`];

  for (const { commit, subject, slices } of sliceCommits(root, ['--grep=^Slice:', '-i', trunk, ...since])) {
    for (const id of slices) {
      if (!cited.has(id)) {
        cited.set(id, { commit, subject });
      }
    }
  }

  return cited;
}

function trunkCommit(root: string): string | undefined {
  const recorded = readWorkerFile(path.join(root, WORKER_SCOPE_FILE))?.base ?? readStoryPlace(root)?.base;

  for (const ref of [...(recorded === undefined ? [] : [recorded]), ...TRUNKS, ...LOCAL_TRUNKS]) {
    const commit = commitOf(root, ref);

    if (commit !== undefined) {
      return commit;
    }
  }

  return undefined;
}

/** The oldest commit of the trunk that added a file of the plan. */
function plannedAt(root: string, trunk: string): string | undefined {
  const added = runGit(root, ['log', '--diff-filter=A', '--format=%H', trunk, '--', SLICES_FILE, STORY_PLANS]) ?? '';

  return added.trim().split('\n').at(-1) || undefined;
}
