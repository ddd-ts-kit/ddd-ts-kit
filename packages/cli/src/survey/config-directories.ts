import path from 'node:path';
import { runGit } from '../commit/run-git';

/**
 * The directories whose tsconfig and package.json say how the sources of `root` name each other,
 * relative to it, the closest to the sources first: those above each source, then those above
 * `root` up to the top of its repository.
 */
export function configDirectories(root: string, files: readonly string[]): string[] {
  const inside = new Set(files.flatMap(directoriesAbove));

  return [...[...inside].sort((one, other) => other.length - one.length), ...above(root)];
}

function directoriesAbove(file: string): string[] {
  const parts = file.split('/').slice(0, -1);

  return ['', ...parts.map((_, at) => parts.slice(0, at + 1).join('/'))];
}

function above(root: string): string[] {
  const up = runGit(root, ['rev-parse', '--show-cdup'])?.trim() ?? '';

  const levels = path.posix
    .join(up, '.')
    .split('/')
    .filter((part) => part === '..');

  return levels.map((_, at) => levels.slice(0, at + 1).join('/'));
}
