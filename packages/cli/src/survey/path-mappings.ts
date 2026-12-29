import fs from 'node:fs';
import path from 'node:path';
import { parseJsonc } from '../check/alias/parse-jsonc';

const CONFIGS = ['tsconfig.json', 'tsconfig.base.json'];

/** One way a project names its own files: what an import starts with, and the directory it stands for. */
export interface PathMapping {
  /** The directory of the tsconfig that declares it, for the files below it. */
  readonly scope: string;
  readonly prefix: string;
  readonly target: string;
  /** Whether the prefix is a whole specifier, which names one file. */
  readonly exact: boolean;
}

/**
 * The aliases of a project, from `paths` and `baseUrl` of each tsconfig above its files, the
 * closest first. A tsconfig that cannot be read declares none.
 */
export function pathMappings(root: string, files: readonly string[]): PathMapping[] {
  const scopes = new Set(files.flatMap(directoriesAbove));

  return [...scopes]
    .sort((one, other) => other.length - one.length)
    .flatMap((scope) => CONFIGS.flatMap((name) => declaredIn(root, scope, name)));
}

function directoriesAbove(file: string): string[] {
  const parts = file.split('/').slice(0, -1);

  return ['', ...parts.map((_, at) => parts.slice(0, at + 1).join('/'))];
}

function declaredIn(root: string, scope: string, name: string): PathMapping[] {
  const options = recordOf(readConfig(path.join(root, scope, name))?.['compilerOptions']);
  const baseUrl = typeof options['baseUrl'] === 'string' ? options['baseUrl'] : undefined;
  const base = path.posix.join(scope, baseUrl ?? '.');

  const mapped = Object.entries(recordOf(options['paths'])).flatMap(([pattern, targets]) =>
    (Array.isArray(targets) ? targets : [])
      .filter((target) => typeof target === 'string')
      .map((target) => ({
        scope,
        prefix: pattern.replace(/\*$/, ''),
        target: path.posix.join(base, target.replace(/\*$/, '')),
        exact: !pattern.endsWith('*'),
      })),
  );

  return baseUrl === undefined ? mapped : [...mapped, { scope, prefix: '', target: base, exact: false }];
}

function readConfig(file: string): Record<string, unknown> | undefined {
  return fs.lstatSync(file, { throwIfNoEntry: false })?.isFile() === true
    ? parseJsonc(fs.readFileSync(file, 'utf8'))
    : undefined;
}

function recordOf(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? { ...value } : {};
}
