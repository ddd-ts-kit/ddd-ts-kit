import type { Declaration } from '../commands/command';
import { KINDS } from '../generate/kinds';
import { EVERY_COMMAND } from './every-command';
import { kindLine } from './kind-line';
import { noteLines } from './note-lines';
import { NOTES } from './notes';

/**
 * What `ddd-ts-kit <command> --help` prints: what the command is for, the usage lines it declares,
 * then the notes that belong to it, and for `generate` the list of its kinds.
 */
export function commandHelp({ name, usage }: Declaration, purpose: string): string {
  const notes = NOTES.filter((note) => note.command === name).flatMap(noteLines);
  const kinds = name === 'generate' ? ['', 'Kinds', ...KINDS.map((kind) => `  ${kindLine(kind)}`)] : [];

  return [
    `ddd-ts-kit ${name}: ${purpose}`,
    '',
    'Usage',
    ...usage.map((line) => `  ${line}`),
    ...(notes.length > 0 ? ['', ...notes] : []),
    ...kinds,
    '',
    EVERY_COMMAND,
  ].join('\n');
}
