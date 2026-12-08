import { canonical } from './command-line/canonical';
import { failed } from './command-line/failed';
import { printHelp } from './command-line/print-help';
import { processIo } from './command-line/process-io';
import { readCommandLine } from './command-line/read-command-line';
import { refuseUnknownCommand } from './command-line/refuse-unknown-command';
import type { RunOptions } from './command-line/run-options';
import { COMMANDS } from './commands';
import { Arguments } from './commands/arguments';
import type { Io } from './commands/io';
import { helpFor } from './help/help-for';

/**
 * The CLI as a function, every command loaded with it: what a program that imports the package
 * and the specs call. The executable calls `runOnDemand`, which answers the same and loads the one
 * command its line names.
 */
export function run(asked: readonly string[], io: Io = processIo, options?: RunOptions): number {
  const line = Arguments.ofEveryCommand(canonical(asked));

  try {
    const read = readCommandLine(asked, line, options);

    if ('answer' in read) {
      io.out(read.answer);

      return 0;
    }

    const { entry, help, argv } = read;
    const command = COMMANDS.find(({ spec }) => spec.name === entry.name) ?? refuseUnknownCommand(entry.name);

    return help
      ? printHelp(helpFor(argv, line.json, { declaration: command.spec, purpose: entry.purpose }), line, io)
      : command(argv.slice(1), io);
  } catch (error) {
    return failed(error, line, io);
  }
}
