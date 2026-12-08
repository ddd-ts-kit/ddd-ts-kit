import { indexed } from '../command-index/indexed';
import { KINDS } from '../generate/kinds';
import { kindLine } from './kind-line';
import { noteLines } from './note-lines';
import { NOTES } from './notes';
import { EVERY_COMMAND } from './usage';
import { usageLinesOf } from './usage-lines-of';

/**
 * What `ddd-ts-kit <command> --help` prints: what the command is for, its usage lines, then the
 * notes that belong to it, and for `generate` the list of its kinds. Undefined for a name no
 * command has, which gets the index of the commands.
 */
export function commandHelp(command: string): string | undefined {
  const entry = indexed(command);

  if (entry === undefined) {
    return undefined;
  }

  const usage = usageLinesOf(entry.name);

  const notes = NOTES.filter((note) => note.command === command).flatMap(noteLines);
  const kinds = command === 'generate' ? ['', 'Kinds', ...KINDS.map((kind) => `  ${kindLine(kind)}`)] : [];

  return [
    `ddd-ts-kit ${entry.name}: ${entry.purpose}`,
    '',
    'Usage',
    ...usage,
    ...(notes.length > 0 ? ['', ...notes] : []),
    ...kinds,
    '',
    EVERY_COMMAND,
  ].join('\n');
}
