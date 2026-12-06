import type { Workspace } from '../../workspace';
import { isPlanName } from './is-plan-name';
import { ARCHIVED_PLANS, SLICES_FILE, STORY_PLANS } from './plan-places';

/** Which files of the plan a command reads: the open ones, or the archive as well. */
export interface PlanScope {
  /** The plans of the closed stories too. */
  readonly archived?: boolean;
}

/**
 * The files of the plan of a project, by their path from its root: `slices.md` when it is there,
 * then the plan of each story in the order of their names, then, when asked, the archive. Every
 * reader of the plan goes through this list, which reads them as one plan.
 */
export function planFiles(ws: Workspace, scope: PlanScope = {}): string[] {
  const inFolder = (folder: string): string[] =>
    ws
      .list(folder)
      .filter(isPlanName)
      .map((name) => `${folder}/${name}`);

  return [
    ...(ws.exists(SLICES_FILE) ? [SLICES_FILE] : []),
    ...inFolder(STORY_PLANS),
    ...(scope.archived === true ? inFolder(ARCHIVED_PLANS) : []),
  ];
}
