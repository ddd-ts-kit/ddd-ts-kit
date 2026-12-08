import type { Declaration } from '../commands/command';
import { NOTES } from './notes';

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

/** The help of a command as data: what it is for, the usage it declares and its notes. */
export function commandHelpData({ name: command, usage }: Declaration, purpose: string): CommandHelpData {
  const notes = NOTES.filter((note) => note.command === command).map(({ name, lines }) => ({
    name,
    text: lines.join(' '),
  }));

  return { command, purpose, usage: usage.map((line) => line.trim()), notes };
}
