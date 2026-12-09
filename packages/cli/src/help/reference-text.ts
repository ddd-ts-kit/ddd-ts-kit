import { KINDS } from '../generate/kinds';
import { kindLine } from './kind-line';
import { noteLines } from './note-lines';
import { NOTES } from './notes';
import { USAGE } from './usage';

/** The usage and the notes of every command and the kinds of `generate`, on one page: the reference of docs/guides/commands.md. */
export function referenceText(): string {
  return `${USAGE}

${NOTES.flatMap(noteLines).join('\n')}

Kinds
${KINDS.map((kind) => `  ${kindLine(kind)}`).join('\n')}`;
}
