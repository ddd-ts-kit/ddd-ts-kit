import type { PlanComparison } from './plan-comparison';
import { textOnDisk } from './text-on-disk';
import type { WorkspaceReport } from './workspace-report';

/**
 * The files a dry run reports as written or removed, each beside what the disk holds at its place,
 * byte for byte: a file whose line ends alone would change is a change, since the plan would write
 * them. A file the plan could not write here, or leaves as it stood, is in neither list.
 */
export function comparedWithDisk(
  report: WorkspaceReport,
  pending: ReadonlyMap<string, { readonly content: string }>,
  absolute: (file: string) => string,
): PlanComparison {
  const files = [...report.created, ...report.updated, ...report.deleted]
    .sort()
    .map((file) => ({ file, before: textOnDisk(absolute(file)), after: pending.get(file)?.content }));

  const changes = files.filter(({ before, after }) => before !== after);

  return {
    report,
    changes,
    unchanged: files.filter((file) => !changes.includes(file)).map(({ file }) => file),
  };
}
