import { runGit } from '../commit/run-git';

/**
 * The paths git printed from the root of the repository, `\0` separated, relative to the project
 * at `root`; a path outside the project keeps a leading `../`. Undefined when git could not answer.
 */
export function projectPaths(root: string, printed: string | undefined): string[] | undefined {
  const prefix = runGit(root, ['rev-parse', '--show-prefix'])?.trim();

  if (prefix === undefined || printed === undefined) {
    return undefined;
  }

  return printed
    .split('\0')
    .filter((file) => file !== '')
    .map((file) => (file.startsWith(prefix) ? file.slice(prefix.length) : `../${file}`));
}
