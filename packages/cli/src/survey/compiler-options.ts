import path from 'node:path';
import { readJsonFile } from './read-json-file';
import { recordOf } from './record-of';

/** How far a chain of `extends` is followed: past what a project writes, so that a loop ends. */
const MAX_DEPTH = 8;

/** What a tsconfig says of the names of files, its `extends` followed, each path absolute. */
interface CompilerOptions {
  readonly baseUrl?: string;
  readonly paths?: { readonly from: string; readonly entries: Record<string, unknown> };
}

/** The `baseUrl` and the `paths` of a tsconfig; those of a file it extends hold unless it writes its own. */
export function compilerOptions(file: string, depth = 0): CompilerOptions {
  const written = depth > MAX_DEPTH ? undefined : readJsonFile(file);

  if (written === undefined) {
    return {};
  }

  const directory = path.dirname(file);
  const extended = extendedBy(written['extends'], directory).map((parent) => compilerOptions(parent, depth + 1));
  const inherited = extended.reduce<CompilerOptions>((all, one) => ({ ...all, ...one }), {});
  const { baseUrl, paths } = recordOf(written['compilerOptions']);
  const base = typeof baseUrl === 'string' ? path.resolve(directory, baseUrl) : inherited.baseUrl;

  return {
    ...inherited,
    ...(base === undefined ? {} : { baseUrl: base }),
    ...(paths === undefined ? {} : { paths: { from: base ?? directory, entries: recordOf(paths) } }),
  };
}

/** The files a tsconfig extends by a path; one of a package names no file of the project. */
function extendedBy(value: unknown, directory: string): string[] {
  return (Array.isArray(value) ? value : [value])
    .filter((name): name is string => typeof name === 'string' && name.startsWith('.'))
    .map((name) => path.resolve(directory, name.endsWith('.json') ? name : `${name}.json`));
}
