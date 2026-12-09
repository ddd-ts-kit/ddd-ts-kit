import { runGit } from '../commit/run-git';
import type { Workspace } from '../workspace';
import { readStoryPlace } from './read-story-place';
import type { PhaseReading } from './phase-reading';

/**
 * Its base merged into its branch, as this repository knows the base: the pull request is read
 * against it. Read in the worktree of the story only; from another checkout it is not read, said
 * so (`unread`), and holds no gate.
 */
export function trunkPhase(ws: Workspace, story: string): PhaseReading {
  const place = readStoryPlace(ws.root);
  const base = place?.base ?? '<base>';
  const next = `Bring the trunk in: commit, then \`npx ddd-ts-kit merge-trunk --trunk ${base}\` (\`git fetch\` first when the base is remote), and run the checks again.`;

  if (place === undefined || place.story.toLowerCase() !== story.toLowerCase()) {
    return {
      ...TRUNK,
      met: true,
      unread: true,
      detail: 'not read here: it is read in the worktree of the story',
      next,
    };
  }

  const behind = runGit(ws.root, ['rev-list', '--count', `HEAD..${place.base}`])?.trim();

  return { ...TRUNK, met: behind === '0', detail: behindDetail(behind, base), next };
}

const TRUNK = { id: 'trunk', title: 'trunk merged in', gate: 'close' } as const;

/** How far the branch is behind its base, as git counted it. */
function behindDetail(behind: string | undefined, base: string): string {
  if (behind === undefined) {
    return `${base} names no commit`;
  }

  return behind === '0' ? `${base} merged in` : `${behind} commit(s) of ${base} not merged in`;
}
