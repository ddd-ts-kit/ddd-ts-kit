import fs from 'node:fs';
import path from 'node:path';
import { runGit } from '../commit/run-git';

const SOURCE = /\.(?:ts|mts|cts)$/;

/** Specs and their helpers, type declarations and what a tool wrote say nothing of the design of a project. */
const NOT_DESIGN =
  /(?:[.-](?:spec|test|stories|mock|fixtures?|test-(?:utils?|helpers?))|\.d|\.generated|\.gen)\.(?:ts|mts|cts)$/;

const DIRECTORIES_LEFT_OUT = new Set([
  'node_modules',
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

/**
 * The source files of a directory, relative to it: those git sees, tracked or not, or every one
 * outside git. What a symbolic link leads to outside the directory is not read.
 */
export function listSources(root: string): string[] {
  const listed = runGit(root, ['ls-files', '--cached', '--others', '--exclude-standard', '-z', '--', '.']);
  const real = fs.realpathSync(root);
  const files = listed === undefined || listed === '' ? walk(root, '') : listed.split('\0');

  return [...new Set(files)].filter((file) => isDesign(file) && isHeld(real, file)).sort();
}

function isDesign(file: string): boolean {
  const directories = file.split('/').slice(0, -1);

  return SOURCE.test(file) && !NOT_DESIGN.test(file) && !directories.some(isLeftOut);
}

function isLeftOut(directory: string): boolean {
  return directory.startsWith('.') || DIRECTORIES_LEFT_OUT.has(directory);
}

/** Whether it is a file of the directory: git still lists one deleted, and one whose folder a link replaced. */
function isHeld(root: string, file: string): boolean {
  const at = path.join(root, file);

  return fs.lstatSync(at, { throwIfNoEntry: false })?.isFile() === true && fs.realpathSync(at) === at;
}

function walk(root: string, directory: string): string[] {
  return fs.readdirSync(path.join(root, directory), { withFileTypes: true }).flatMap((entry) => {
    const file = path.posix.join(directory, entry.name);

    if (entry.isDirectory()) {
      return isLeftOut(entry.name) ? [] : walk(root, file);
    }

    return [file];
  });
}
