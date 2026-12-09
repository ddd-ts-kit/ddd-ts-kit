import type { CommandEntry } from './command-entry';
import { COMMAND_INDEX } from './command-index';

/** The entry of the index a command has under its name or its alias; none for a name no command has. */
export function indexed(name: string): CommandEntry | undefined {
  return COMMAND_INDEX.flatMap(({ commands }) => commands).find((entry) => entry.name === name || entry.alias === name);
}
