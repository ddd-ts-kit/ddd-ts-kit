/** One command as the index lists it: its name and, in one line, what it is for. */
export interface CommandEntry {
  /** The name it is run under: `ddd-ts-kit <name>`. */
  readonly name: string;
  /** What it is for, in one line: the root help prints it, and the help of the command opens with it. */
  readonly purpose: string;
}
