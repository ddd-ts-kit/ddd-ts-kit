import type { Config } from '../config';
import type { MigrationDraft } from '../refusals/migration-draft';
import { projectSources } from '../refusals/project-sources';
import type { Workspace } from '../workspace';
import type { NameMove } from './name-move';
import { toKernelEntries } from './to-kernel-entries';

/** The names of the kernel one file now takes from their entry. */
export interface FileMoves {
  readonly file: string;
  readonly moved: readonly NameMove[];
}

/** What taking each name of the kernel from its entry changed in a project. */
export interface KernelEntries {
  /** The files written again, each with the names it now takes from another entry. */
  readonly rewritten: readonly FileMoves[];
}

interface Tree {
  readonly ws: Workspace;
  readonly config: Config;
}

/**
 * Takes each name a project imports from `@ddd-ts-kit/kernel` from the entry that exports it,
 * under the source root, `test/` and `scripts/`: the root keeps the domain, a port comes from
 * `@ddd-ts-kit/kernel/application`, an adapter from the entry of its topic. What a file names in
 * a form the move does not read is said in `draft.manual`, with its file and its line.
 */
export function kernelEntries({ ws, config }: Tree, draft: MigrationDraft): KernelEntries {
  const rewritten: FileMoves[] = [];

  for (const file of projectSources(ws, config, ['scripts'])) {
    const source = draft.read(file) ?? '';
    const { text, moved, manual } = source.includes('@ddd-ts-kit/kernel') ? toKernelEntries(source) : unchanged(source);

    draft.manual.push(...manual.map((line) => `${file}, ${line}`));

    if (text !== source) {
      draft.write(file, text);
      rewritten.push({ file, moved });
    }
  }

  return { rewritten };
}

function unchanged(text: string): ReturnType<typeof toKernelEntries> {
  return { text, moved: [], manual: [] };
}
