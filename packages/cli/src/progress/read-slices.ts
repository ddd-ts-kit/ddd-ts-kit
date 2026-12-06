import type { Workspace } from '../workspace';
import type { PlanScope } from './plan-files/plan-files';
import { readFiledSlices } from './read-filed-slices';
import type { Slice } from './slice';

/** The rows of the plan, as `readFiledSlices` reads them, without their place. */
export function readSlices(ws: Workspace, scope: PlanScope = {}): Slice[] | undefined {
  return readFiledSlices(ws, scope)?.map(({ row }) => row);
}
