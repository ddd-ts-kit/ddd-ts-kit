import { isPlanFile } from '../progress/plan-files/is-plan-file';
import type { DocumentPart } from './document-part';

/** A document, or one section of it, that holds part of the design of a row. */
export interface DesignDocument {
  readonly document: string;
  readonly section?: string;
}

/** The documents other than the files of the plan that hold part of the design of a row, each once. */
export function designOf(parts: readonly DocumentPart[], id: string): DesignDocument[] {
  return parts
    .filter((part) => !isPlanFile(part.document) && part.rows.includes(id))
    .map(({ document, section }) => (section === undefined ? { document } : { document, section }));
}
