import path from 'node:path';

/** The folders whose children are the modules of a project, by the names projects give them. */
const HOLDS_MODULES = new Set(['modules', 'contexts', 'bounded-contexts', 'domains', 'features']);
/** What modules share is not a module: everything may depend on it. */
const SHARED = new Set(['shared', 'common', 'core', 'kernel', 'shared-kernel', 'lib', 'libs', 'utils', 'config']);
/** The module of a Nest application composes the others. */
const COMPOSES = new Set(['app', 'main', 'root']);

/**
 * The directories of the modules of a project: the children of `given` when it is said, else those
 * of a folder named after what it holds (`modules/`, `contexts/`), else the directories a Nest module
 * file is named after (`billing/billing.module.ts`). A folder inside a module is a part of it, and
 * a single one draws no boundary.
 */
export function findModules(files: readonly string[], given?: string): string[] {
  const directories = childrenOf(files, given === undefined ? namedHolders(files) : new Set([given]));

  const modules = outermost(directories);

  return modules.length === 0 && given === undefined ? outermost(nestModules(files)) : modules;
}

/** These directories, each once, without the shared ones nor those inside another; none when one alone is left. */
function outermost(directories: readonly string[]): string[] {
  const modules = [...new Set(directories)].filter((directory) => !SHARED.has(path.posix.basename(directory)));
  const outer = modules.filter((directory) => !modules.some((other) => directory.startsWith(`${other}/`)));

  return outer.length > 1 ? outer.sort() : [];
}

function namedHolders(files: readonly string[]): Set<string> {
  return new Set(
    files.flatMap((file) => {
      const parts = file.split('/').slice(0, -1);
      const at = parts.findIndex((part) => HOLDS_MODULES.has(part));

      return at === -1 ? [] : [parts.slice(0, at + 1).join('/')];
    }),
  );
}

/** The directories right under one of these, each holding a source at some depth. */
function childrenOf(files: readonly string[], holders: ReadonlySet<string>): string[] {
  return files.flatMap((file) => {
    const parts = file.split('/').slice(0, -1);
    const at = parts.findIndex((_, index) => holders.has(parts.slice(0, index).join('/') || '.'));

    return at === -1 ? [] : [parts.slice(0, at + 1).join('/')];
  });
}

function nestModules(files: readonly string[]): string[] {
  return files.flatMap((file) => {
    const name = /^([\w-]+)\.module\.ts$/.exec(path.posix.basename(file))?.[1];
    const directory = path.posix.dirname(file);

    return name === undefined || COMPOSES.has(name) || path.posix.basename(directory) !== name ? [] : [directory];
  });
}
