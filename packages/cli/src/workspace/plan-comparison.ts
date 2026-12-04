import type { FileChange } from './file-change';
import type { WorkspaceReport } from './workspace-report';

/** A plan read against the disk, nothing written. */
export interface PlanComparison {
  /** What a dry run of the plan reports. */
  readonly report: WorkspaceReport;
  /** The files the plan would create, change or remove, by path: none of those it could not write here. */
  readonly changes: FileChange[];
  /** The files the plan writes that hold its text already. */
  readonly unchanged: string[];
}
