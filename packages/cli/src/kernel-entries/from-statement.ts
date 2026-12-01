import type { ImportStatement } from '../source-text';

/** A statement that takes names from a module: an import, or a re-export (`export { A } from '..'`). */
export interface FromStatement extends ImportStatement {
  readonly keyword: 'import' | 'export';
}
