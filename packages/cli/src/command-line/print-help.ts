import type { Arguments } from '../commands/arguments';
import type { Io } from '../commands/io';
import { COMMAND_DIALECTS } from '../package-manager/dialects';
import { inProjectDialect } from '../package-manager/in-project-dialect';

/** Prints the help of a command: as data it stays as written, as text it is said in the words of the package manager of the project. */
export function printHelp(help: string, line: Arguments<never, never, never>, io: Io): number {
  io.out(line.json ? help : inProjectDialect(help, line.workingDirectory, COMMAND_DIALECTS));

  return 0;
}
