import { indexed } from '../command-index/indexed';
import { NOTES } from './notes';
import { usageLinesOf } from './usage-lines-of';

/** The help of one command as `<command> --help --json` prints it. */
export interface CommandHelpData {
  readonly command: string;
  /** What it is for, in one line. */
  readonly purpose: string;
  /** Its usage lines, each starting with `ddd-ts-kit`. */
  readonly usage: readonly string[];
  /** The notes that belong to it, each text on one line. */
  readonly notes: readonly { readonly name: string; readonly text: string }[];
}

/** The help of a command as data; undefined for a name no command has. */
export function commandHelpData(command: string): CommandHelpData | undefined {
  const entry = indexed(command);

  if (entry === undefined) {
    return undefined;
  }

  const usage = usageLinesOf(entry.name).map((line) => line.trim());

  const notes = NOTES.filter((note) => note.command === entry.name).map(({ name, lines }) => ({
    name,
    text: lines.join(' '),
  }));

  return { command: entry.name, purpose: entry.purpose, usage, notes };
}
