import type { CommandEntry } from '../command-index/command-entry';
import { indexed } from '../command-index/indexed';
import type { Arguments } from '../commands/arguments';
import { indexData } from '../help/index-data';
import { indexText } from '../help/index-text';
import { stdoutJson } from '../json/stdout-json';
import { refuseWindowsShell } from '../refuse-windows-shell';
import { VERSION } from '../version';
import { asksForHelp } from './asks-for-help';
import { refuseUnknownCommand } from './refuse-unknown-command';
import type { RunOptions } from './run-options';

/**
 * What a command line asks, read from the index of the commands alone: an answer the index holds
 * (the version, the index itself), or the command to load, to run or to print the help of.
 */
export type CommandLine =
  | { readonly answer: string }
  | { readonly entry: CommandEntry; readonly help: boolean; readonly argv: readonly string[] };

/**
 * Reads a command line, its alias already resolved, before any command is loaded: `--version`, the
 * root help and a name no command has are answered from here, and cost no generator, no template
 * and no checker. On Windows outside WSL 2, a command that would run a script is refused here too,
 * before any work.
 */
export function readCommandLine(
  asked: readonly string[],
  line: Arguments<never, never, never>,
  options?: RunOptions,
): CommandLine {
  const argv = line.asWritten;
  const [name = ''] = argv;

  if (name === '--version' || name === '-v') {
    return { answer: VERSION };
  }

  const entry = indexed(name);
  const help = asksForHelp(asked, argv);

  if (entry === undefined) {
    return help ? { answer: line.json ? stdoutJson(indexData()) : indexText() } : refuseUnknownCommand(name);
  }

  if (!help) {
    refuseWindowsShell(options?.platform ?? process.platform, name, argv.slice(1));
  }

  return { entry, help, argv };
}
