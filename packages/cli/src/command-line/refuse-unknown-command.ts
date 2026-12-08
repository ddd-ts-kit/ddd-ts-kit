import { CliError } from '../cli-error';
import { COMMAND_INDEX } from '../command-index/command-index';

/** Refuses a name no command has, listing the commands and their aliases. */
export function refuseUnknownCommand(name: string): never {
  const entries = COMMAND_INDEX.flatMap(({ commands }) => commands);
  const aliases = entries.flatMap((entry) => (entry.alias === undefined ? [] : [` ${entry.alias} is ${entry.name}.`]));

  throw new CliError(
    `Unknown command "${name}".`,
    `Use one of: ${entries.map((entry) => entry.name).join(', ')}.${aliases.join('')}`,
  );
}
