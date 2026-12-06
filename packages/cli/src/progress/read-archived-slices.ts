import type { Workspace } from '../workspace';
import { placedSlicesIn } from './placed-slices-in';
import { isArchivedPlan } from './plan-files/is-archived-plan';
import { planFiles } from './plan-files/plan-files';
import type { FiledSlice } from './read-filed-slices';

/**
 * The rows of the archive alone, each with its file: the stories `story-check --archive` closed,
 * every row done unless a merge carried an edit of the other side into an archived file.
 */
export function readArchivedSlices(ws: Workspace): FiledSlice[] {
  return planFiles(ws, { archived: true })
    .filter(isArchivedPlan)
    .flatMap((file) => (placedSlicesIn(ws.read(file) ?? '') ?? []).map(({ line, row }) => ({ file, line, row })));
}
