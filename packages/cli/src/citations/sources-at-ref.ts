import { isSource } from '../check/project/is-source';
import { runGit } from '../commit/run-git';
import { linesOf } from './lines-of';

/** A source of a ref: its path relative to the project, and its whole text. */
export interface SourceAtRef {
  readonly file: string;
  readonly text: string;
}

/**
 * Every line of every text file under the source root, in one run of `git grep`: an empty pattern
 * matches each line, `--heading` prints `<ref>:<file>` once before the lines of a file, and
 * `-n -z` open each of them with its number and a null character, which no heading has. The
 * settings of the user that would write a colour or a column there are turned off.
 */
const EVERY_LINE = ['grep', '--no-color', '--no-column', '--heading', '-I', '-n', '-z', '-e', ''];

/**
 * The sources the checker would read at a ref (`isSource`), with their whole text, read from git
 * without checking the ref out: a comment or a template that spans lines is whole, as it is on disk.
 */
export function sourcesAtRef(root: string, ref: string, sourceRoot: string): SourceAtRef[] {
  const read: { file: string; lines: string[] }[] = [];

  for (const line of linesOf(runGit(root, [...EVERY_LINE, ref, '--', sourceRoot]))) {
    const numbered = line.indexOf('\0');

    if (numbered === -1) {
      read.push({ file: line.slice(ref.length + 1), lines: [] });
    } else {
      read.at(-1)?.lines.push(line.slice(numbered + 1));
    }
  }

  return read.filter(({ file }) => isSource(file)).map(({ file, lines }) => ({ file, text: lines.join('\n') }));
}
