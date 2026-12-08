import type { Command } from '../commands/command';

/** One command as the index lists it: its name, in one line what it is for, and how to load it. */
export interface CommandEntry {
  /** The name it is run under: `ddd-ts-kit <name>`. */
  readonly name: string;
  /** The other name it answers to: `g` for `generate`. */
  readonly alias?: string;
  /** What it is for, in one line: the root help prints it, and the help of the command opens with it. */
  readonly purpose: string;
  /** Said by a command whose arguments belong to the tool it runs, `--help` among them. */
  readonly passesArgumentsOn?: true;
  /** The command itself: its module and all it imports are read when a command line names it, never before. */
  load(): Promise<Command>;
}
