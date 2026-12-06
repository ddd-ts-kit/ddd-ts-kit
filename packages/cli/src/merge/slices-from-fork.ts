import { planFilesAt } from '../progress/plan-files/plan-files-at';
import type { MergeRepository } from './lost/merge-repository';
import { revisionFiles } from './lost/revision-files';
import { mergeSlicesRows } from './merge-slices-rows';
import type { Resolution } from './resolution';

/** The merge whose files of the plan are read: its base, where the branch left the trunk, both sides, and the tree it wrote. */
export interface RowsToMerge {
  readonly base: string;
  readonly fork: string;
  readonly ours: string;
  readonly theirs: string;
  readonly tree: string;
}

const HOW =
  'slices rows: merged row by row from where the branch left the trunk, each status the furthest of both sides';

/**
 * Each file of the plan merged row by row from the fork, for a merge computed from a newer base
 * whose file is not the fork's. That base is found without the plan: it may hold a row, or a
 * cell, the trunk never took, which a merge from it reads as removed by the trunk. None for a
 * file when the base is the fork or holds the same file, when a side has none, when the rows do
 * not settle from the fork (the merge from the base stands, and the gate reads it), and when the
 * merge already wrote that text.
 */
export function slicesFromFork(repo: MergeRepository, merge: RowsToMerge): Resolution[] {
  if (merge.base === merge.fork) {
    return [];
  }

  const files = [...new Set([merge.ours, merge.theirs].flatMap((side) => planFilesAt(repo.top, side, repo.prefix)))];

  return files.flatMap((file) => {
    const resolution = fileFromFork(repo, merge, file);

    return resolution === undefined ? [] : [resolution];
  });
}

function fileFromFork(repo: MergeRepository, merge: RowsToMerge, file: string): Resolution | undefined {
  const read = (revision: string): string | undefined => revisionFiles(repo.top, revision, [file]).get(file);
  const [forked, ours, theirs] = [read(merge.fork), read(merge.ours), read(merge.theirs)];

  const rows =
    forked === read(merge.base) || ours === undefined || theirs === undefined
      ? undefined
      : mergeSlicesRows(forked ?? '', ours, theirs);

  return rows === undefined || !('text' in rows) || rows.text === read(merge.tree)
    ? undefined
    : { file, kind: 'slices', content: rows.text, settled: true, how: HOW, blocks: [] };
}
