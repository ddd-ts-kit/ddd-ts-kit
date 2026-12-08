import type { Places } from './places';

const IGNORE_FILE = '.gitignore';

/** What a line of `.gitignore` may write before the name it ignores, an anchor, and after it, the content of a folder. */
const ANCHOR = /^(?:\*\*\/|\/)/;
const CONTENT = /\/\*{0,2}$/;

/** The names that ignore the folder of the IDE: the folder itself, every dot file, everything. */
const IGNORES_THE_FOLDER = ['.idea', '.*', '*'];

/**
 * `.gitignore` when no line of it ignores `.idea/`. A project without a `.gitignore` is not judged:
 * the kit did not write what git ignores there. A line that takes a name back (`!.idea/`) or a
 * comment ignores nothing.
 */
export const ignoredIdeFolder: Places = (project) => {
  const text = project.textOf(IGNORE_FILE);

  if (text === undefined) {
    return [];
  }

  const ignored = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => !line.startsWith('#') && !line.startsWith('!'))
    .some((line) => IGNORES_THE_FOLDER.includes(line.replace(ANCHOR, '').replace(CONTENT, '')));

  return ignored ? [] : [IGNORE_FILE];
};
