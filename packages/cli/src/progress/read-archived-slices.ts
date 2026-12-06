import type { Workspace } from '../workspace';
import { placedSlicesIn } from './placed-slices-in';
import { isArchivedPlan } from './plan-files/is-archived-plan';
import { planFiles } from './plan-files/plan-files';
import type { Slice } from './slice';

/** The rows of the archive alone: the stories `story-check` closed, every row done. */
export function readArchivedSlices(ws: Workspace): Slice[] {
  return planFiles(ws, { archived: true })
    .filter(isArchivedPlan)
    .flatMap((file) => (placedSlicesIn(ws.read(file) ?? '') ?? []).map(({ row }) => row));
}
