import type { ProjectSource } from '../project-source';

/** Whether a stretch of a source holds code alone: no comment, no string, nothing a rewrite of the stretch would lose. */
export function writtenAsCode({ text, code }: ProjectSource, start: number, end: number): boolean {
  return text.slice(start, end) === code.slice(start, end);
}
