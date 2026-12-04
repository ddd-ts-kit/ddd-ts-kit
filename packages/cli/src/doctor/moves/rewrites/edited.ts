import type { Span } from '../../../source-text/span';

/** A stretch of a source and what is written in its place. */
export interface Edit extends Span {
  readonly text: string;
}

/** A text with each stretch replaced, every stretch read in the text as it was: none overlaps another. */
export function edited(text: string, edits: readonly Edit[]): string {
  return [...edits]
    .sort((one, other) => other.start - one.start)
    .reduce((written, edit) => `${written.slice(0, edit.start)}${edit.text}${written.slice(edit.end)}`, text);
}
