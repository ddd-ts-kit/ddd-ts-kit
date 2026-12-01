import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../helpers';

const SOURCES = path.join(REPO_ROOT, 'packages/kernel/src');
const KERNEL = '@ddd-ts-kit/kernel';

/** The entries of the kernel that hold each name once, by the file that writes each: the root is the domain. */
const ENTRY_FILES: Readonly<Record<string, string>> = {
  [KERNEL]: 'domain',
  ...Object.fromEntries(
    ['application', 'infrastructure', 'event-sourcing', 'files', 'read-model', 'testing'].map((entry) => [
      `${KERNEL}/${entry}`,
      entry,
    ]),
  ),
};

const DECLARED =
  /^export (?:declare )?(?:abstract )?(?:async )?(?:class|interface|type|const|function\*?|enum) ([A-Za-z_$][\w$]*)/gm;

/**
 * Every name each entry of the kernel exports, types included, read in its sources: what an
 * entry file re-exports, file after file, down to the declarations.
 */
export function kernelExports(): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(ENTRY_FILES).map(([entry, file]) => [
      entry,
      [...new Set(exportedBy(path.join(SOURCES, `${file}.ts`)))].sort(),
    ]),
  );
}

function exportedBy(file: string): string[] {
  const text = fs.readFileSync(file, 'utf8');

  const starred = [...text.matchAll(/^export \* from '([^']+)';/gm)].flatMap(([, target = '']) =>
    exportedBy(resolved(path.resolve(path.dirname(file), target))),
  );

  const listed = [...text.matchAll(/^export (?:type )?\{([^}]*)\}(?: from '[^']+')?;/gm)].flatMap(([, names = '']) =>
    names.split(',').flatMap((name) => name.trim().split(/\s+/).at(-1) || []),
  );

  const declared = [...text.matchAll(DECLARED)].map(([, name = '']) => name);

  return [...starred, ...listed, ...declared];
}

function resolved(target: string): string {
  return fs.existsSync(`${target}.ts`) ? `${target}.ts` : path.join(target, 'index.ts');
}
