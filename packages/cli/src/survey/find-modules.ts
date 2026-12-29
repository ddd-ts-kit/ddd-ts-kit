import path from 'node:path';
import { HOLDS_MODULES } from './holds-modules';
import { layerNamed } from './layer-named';

/** What modules share is not a module: everything may depend on it. */
const SHARED = new Set(['shared', 'common', 'core', 'kernel', 'shared-kernel', 'lib', 'libs', 'utils', 'config']);
/** The module of a Nest application composes the others. */
const COMPOSES = new Set(['app', 'main', 'root']);

/**
 * The directories of the modules of a project: the children of `given` when it is said, else those
 * of each folder named after what it holds (`modules/`, `contexts/`), and in an application without
 * one the directories a Nest module file is named after (`billing/billing.module.ts`). A folder
 * inside a module is a part of it, a layer is no module, and a single one draws no boundary.
 */
export function findModules(files: readonly string[], given?: string): string[] {
  if (given !== undefined) {
    return outermost(childrenOf(files, new Set([given])));
  }

  const holders = namedHolders(files);
  const named = outermost(childrenOf(files, holders));
  const applications = named.length === 0 ? [] : [...holders].map((holder) => path.posix.dirname(holder));

  const others = nestModules(files).filter(
    (directory) => !applications.some((application) => application === '.' || directory.startsWith(`${application}/`)),
  );

  return [...named, ...outermost(others)].sort();
}

/** These directories, each once, without the shared ones, the layers, nor those inside another; none when one alone is left. */
function outermost(directories: readonly string[]): string[] {
  const modules = [...new Set(directories)].filter((directory) => {
    const name = path.posix.basename(directory);

    return !SHARED.has(name) && layerNamed(name) === undefined;
  });

  const outer = modules.filter((directory) => !modules.some((other) => directory.startsWith(`${other}/`)));

  return outer.length > 1 ? outer : [];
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

/** The directories named after their Nest module file, but those of a layer: `infrastructure/mail/` is a part of one. */
function nestModules(files: readonly string[]): string[] {
  return files.flatMap((file) => {
    const name = /^([\w-]+)\.module\.ts$/.exec(path.posix.basename(file))?.[1];
    const directory = path.posix.dirname(file);
    const isLayer = directory.split('/').some((folder) => layerNamed(folder) !== undefined);

    return name === undefined || COMPOSES.has(name) || isLayer || path.posix.basename(directory) !== name
      ? []
      : [directory];
  });
}
