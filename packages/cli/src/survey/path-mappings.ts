import path from 'node:path';
import { compilerOptions } from './compiler-options';
import { readJsonFile } from './read-json-file';
import { recordOf } from './record-of';

const CONFIGS = ['tsconfig.json', 'tsconfig.base.json'];

/** One way a project names its own files: what an import starts with, and the directory it stands for. */
export interface PathMapping {
  /** The directory that declares it, for the files below it; one above the sources holds for all of them. */
  readonly scope: string;
  readonly prefix: string;
  /** From the directory surveyed: it starts with `..` when it leads outside. */
  readonly target: string;
  /** Whether the prefix is a whole specifier, which names one file. */
  readonly exact: boolean;
}

/** The aliases these directories declare, in their order: `paths` and `baseUrl` of a tsconfig, `imports` of a package.json. */
export function pathMappings(root: string, directories: readonly string[]): PathMapping[] {
  return directories.flatMap((directory) => {
    const scope = directory.startsWith('..') ? '' : directory;
    const at = path.join(root, directory);

    return [...CONFIGS.flatMap((name) => ofCompiler(path.join(at, name))), ...ofManifest(at)].map(
      ({ pattern, target }) => ({
        scope,
        prefix: pattern.replace(/\*$/, ''),
        target: path.relative(root, target.replace(/\*$/, '')).split(path.sep).join('/'),
        exact: !pattern.endsWith('*'),
      }),
    );
  });
}

interface Declared {
  readonly pattern: string;
  /** Absolute, with the `*` of the pattern when it has one. */
  readonly target: string;
}

function ofCompiler(file: string): Declared[] {
  const { baseUrl, paths } = compilerOptions(file);

  return [
    ...(paths === undefined ? [] : declaredIn(paths.entries, paths.from)),
    ...(baseUrl === undefined ? [] : [{ pattern: '*', target: `${baseUrl}/*` }]),
  ];
}

function ofManifest(directory: string): Declared[] {
  return declaredIn(recordOf(readJsonFile(path.join(directory, 'package.json'))?.['imports']), directory);
}

function declaredIn(entries: Record<string, unknown>, from: string): Declared[] {
  return Object.entries(entries).flatMap(([pattern, targets]) =>
    (Array.isArray(targets) ? targets : [targets])
      .filter((target) => typeof target === 'string')
      .map((target) => ({ pattern, target: path.resolve(from, target) })),
  );
}
