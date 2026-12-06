import { commitOf } from '../commit/commit-of';
import { sliceCommits } from '../commit/slice-commits';
import { TRUNKS } from '../merge/trunk-of';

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
 * commit. The trunk is what `merge-trunk` brings in by default (origin/HEAD, else origin/main),
 * else the local main or master; one `git log` over its history. Empty without git, without a
 * commit, or without a trunk.
 */
export function trunkCitations(root: string): Map<string, TrunkCitation> {
  const trunk = trunkCommit(root);
  const cited = new Map<string, TrunkCitation>();

  if (trunk === undefined) {
    return cited;
  }

  for (const { commit, subject, slices } of sliceCommits(root, ['--grep=^Slice:', '--regexp-ignore-case', trunk])) {
    for (const id of slices) {
      if (!cited.has(id)) {
        cited.set(id, { commit, subject });
      }
    }
  }

  return cited;
}

function trunkCommit(root: string): string | undefined {
  for (const ref of [...TRUNKS, ...LOCAL_TRUNKS]) {
    const commit = commitOf(root, ref);

    if (commit !== undefined) {
      return commit;
    }
  }

  return undefined;
}
