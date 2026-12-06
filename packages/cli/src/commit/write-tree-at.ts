import fs from 'node:fs';
import { CliError } from '../cli-error';
import { runGit } from './run-git';

/**
 * Writes the files of the project at `commit` into `directory` (under the temporary directory of
 * the system, never a checkout of the working tree); false when the commit holds no project at
 * this path. Read into an index of its own and checked out from it, where `git archive` would leave
 * out what `export-ignore` of `.gitattributes` names (the specs, the documents of a package).
 */
export function writeTreeAt(root: string, commit: string, directory: string): boolean {
  const index = `${directory}.index`;
  const environment = { GIT_INDEX_FILE: index };
  const prefix = runGit(root, ['rev-parse', '--show-prefix'])?.trim() ?? '';
  const top = runGit(root, ['rev-parse', '--show-toplevel'])?.trim() ?? root;

  fs.mkdirSync(directory, { recursive: true });

  try {
    // `<commit>:<prefix>` is the tree of the project, which may stand below the top of the repository.
    if (runGit(root, ['read-tree', '--end-of-options', `${commit}:${prefix}`], environment) === undefined) {
      return false;
    }

    if (runGit(top, ['checkout-index', '--all', `--prefix=${directory}/`], environment) === undefined) {
      throw new CliError(
        `The tree of ${commit.slice(0, 7)} could not be written under ${directory}.`,
        'Check the room left in the temporary directory of the system, then run the command again.',
      );
    }

    return true;
  } finally {
    fs.rmSync(index, { force: true });
  }
}
