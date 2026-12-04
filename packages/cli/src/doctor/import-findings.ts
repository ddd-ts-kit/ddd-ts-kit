import type { Config } from '../config';
import { kernelEntries } from '../kernel-entries';
import { KERNEL_ROOT } from '../kernel-entries/kernel-root';
import { MigrationDraft } from '../refusals/migration-draft';
import { Workspace } from '../workspace';
import type { DoctorFinding } from './doctor-finding';

/**
 * The sources that take from the root of the kernel a name it no longer exports, as a project
 * written before the entries does: what `kernel-entries` would rewrite, on a draft never committed.
 */
export function importFindings(root: string, config: Config): DoctorFinding[] {
  const ws = new Workspace(root, false);
  const { rewritten } = kernelEntries({ ws, config }, new MigrationDraft(ws));

  if (rewritten.length === 0) {
    return [];
  }

  return [
    {
      area: 'import',
      name: KERNEL_ROOT,
      problem: 'from the root',
      expected: 'each name from the entry that exports it, the root exports the domain alone',
      found: `${rewritten.length} ${rewritten.length === 1 ? 'file' : 'files'} to rewrite`,
    },
  ];
}
