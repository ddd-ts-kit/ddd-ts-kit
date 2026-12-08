import { canonical } from './command-line/canonical';
import { failed } from './command-line/failed';
import { printHelp } from './command-line/print-help';
import { processIo } from './command-line/process-io';
import { readCommandLine } from './command-line/read-command-line';
import type { RunOptions } from './command-line/run-options';
import { Arguments } from './commands/arguments';
import type { Io } from './commands/io';

/**
 * The CLI as its executable runs it: the command a line names is the only one loaded, with what
 * writes its help when the line asks for it. `--version`, the root help and a name no command has
 * are answered from the index of the commands, without loading any.
 */
export async function runOnDemand(asked: readonly string[], io: Io = processIo, options?: RunOptions): Promise<number> {
  const line = Arguments.ofEveryCommand(canonical(asked));

  try {
    const read = readCommandLine(asked, line, options);

    if ('answer' in read) {
      io.out(read.answer);

      return 0;
    }

    const { entry, help, argv } = read;
    const command = await entry.load();

    if (!help) {
      return command(argv.slice(1), io);
    }

    const { helpFor } = await import('./help/help-for');

    return printHelp(helpFor(argv, line.json, { declaration: command.spec, purpose: entry.purpose }), line, io);
  } catch (error) {
    return failed(error, line, io);
  }
}
