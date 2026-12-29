import fs from 'node:fs';
import path from 'node:path';
import { runGit } from '../commit/run-git';
import { HOLDS_MODULES } from './holds-modules';
import type { Listing } from './listing';

const SOURCE = /\.(?:ts|mts|cts)$/;

/** Specs and their helpers, type declarations and what a tool wrote say nothing of the design of a project. */
const NOT_DESIGN =
  /(?:[.-](?:spec|test|stories|mock|fixtures?|test-(?:utils?|helpers?))|\.d|\.generated|\.gen)\.(?:ts|mts|cts|tsx)$/;

const LEFT_OUT = new Set([
  'dist',
  'build',
  'coverage',
  'test',
  'tests',
  '__tests__',
  '__mocks__',
  'e2e',
  'migrations',
  'generated',
]);

/** What stands at a path: a file of the directory, a directory, something the system refuses to open, or nothing to read. */
type Entry = 'file' | 'directory' | 'refused' | 'none';

/**
 * The source files of a directory, relative to it: those git sees, tracked or not, or every one
 * outside git. What a symbolic link leads to outside the directory is not read.
 */
export function listSources(root: string): Listing {
  const real = fs.realpathSync(root);
  const listed = runGit(root, ['ls-files', '--cached', '--others', '--exclude-standard', '-z', '--', '.']);
  const paths = listed === undefined || listed === '' ? walk(real, '') : listed.split('\0').filter((one) => one !== '');

  const entries = [...new Set(paths)]
    .filter((one) => !isLeftOut(one))
    .sort()
    .map((one) => one.replace(/\/$/, ''))
    .map((at) => ({ at, is: entryAt(real, at) }));

  const files = entries.filter(({ is }) => is === 'file').map(({ at }) => at);

  return {
    sources: files.filter((file) => SOURCE.test(file)),
    withJsx: files.filter((file) => file.endsWith('.tsx')).length,
    // Git lists files alone, but for a repository inside this one, which it lists as a directory.
    repositories: entries.filter(({ is }) => is === 'directory').map(({ at }) => at),
    refused: entries.filter(({ at, is }) => is === 'refused' && mayHoldSources(at)).map(({ at }) => at),
  };
}

/** A source, or a name with no extension: a folder that cannot be opened. */
function mayHoldSources(file: string): boolean {
  return SOURCE.test(file) || path.posix.extname(file) === '';
}

function isLeftOut(file: string): boolean {
  const directories = file.split('/').slice(0, -1);

  return NOT_DESIGN.test(file) || directories.some((_, at) => isDirectoryLeftOut(directories.slice(0, at + 1)));
}

/** A module may carry any name: `modules/coverage/` is the one of an insurer. */
function isDirectoryLeftOut(directory: readonly string[]): boolean {
  const [name = '', parent = ''] = directory.toReversed();

  return name.startsWith('.') || name === 'node_modules' || (LEFT_OUT.has(name) && !HOLDS_MODULES.has(parent));
}

function entryAt(root: string, entry: string): Entry {
  const at = path.join(root, entry);

  try {
    const stats = fs.lstatSync(at, { throwIfNoEntry: false });

    // A path a link stands on leads elsewhere; git still lists a file deleted, or one whose folder a link replaced.
    if (stats === undefined || fs.realpathSync(at) !== at) {
      return 'none';
    }

    fs.accessSync(at, fs.constants.R_OK);

    return kindOf(stats);
  } catch {
    return 'refused';
  }
}

function kindOf(stats: fs.Stats): Entry {
  if (stats.isDirectory()) {
    return 'directory';
  }

  return stats.isFile() ? 'file' : 'none';
}

/** Every file below a directory. One that cannot be opened is listed itself, to be said. */
function walk(root: string, directory: string): string[] {
  const entries = entriesOf(path.join(root, directory));

  return entries === undefined
    ? [directory]
    : entries.flatMap((entry) => {
        const at = path.posix.join(directory, entry.name);

        if (!entry.isDirectory()) {
          return [at];
        }

        return isDirectoryLeftOut(at.split('/')) ? [] : walk(root, at);
      });
}

function entriesOf(directory: string): fs.Dirent[] | undefined {
  try {
    return fs.readdirSync(directory, { withFileTypes: true });
  } catch {
    return undefined;
  }
}
