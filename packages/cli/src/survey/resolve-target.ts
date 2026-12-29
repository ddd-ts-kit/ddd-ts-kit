import path from 'node:path';
import type { PathMapping } from './path-mappings';

/** The files of a project and how it names them. */
interface Named {
  readonly files: ReadonlySet<string>;
  readonly mappings: readonly PathMapping[];
}

/** The file of the project an import of `from` names, relative or by an alias; undefined when it names none. */
export function resolveTarget(from: string, specifier: string, { files, mappings }: Named): string | undefined {
  if (specifier.startsWith('.')) {
    return fileAt(files, path.posix.join(path.posix.dirname(from), specifier));
  }

  return mappings
    .filter((mapping) => applies(mapping, from, specifier))
    .map(({ prefix, target }) => fileAt(files, path.posix.join(target, specifier.slice(prefix.length))))
    .find((file) => file !== undefined);
}

function applies({ scope, prefix, exact }: PathMapping, from: string, specifier: string): boolean {
  const inScope = scope === '' || from.startsWith(`${scope}/`);

  return inScope && (exact ? specifier === prefix : specifier.startsWith(prefix));
}

function fileAt(files: ReadonlySet<string>, named: string): string | undefined {
  const bare = named.replace(/\/$/, '').replace(/\.(?:js|mjs|cjs)$/, '');

  return [named, `${bare}.ts`, `${bare}.mts`, `${bare}.cts`, path.posix.join(bare, 'index.ts')].find((file) =>
    files.has(file),
  );
}
