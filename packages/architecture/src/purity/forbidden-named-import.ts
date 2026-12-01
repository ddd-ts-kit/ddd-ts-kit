import { ownEntry } from '../values/own-entry';
import type { PurityTable } from './purity-table';

/** How a finding names an export imported by name when the table forbids it: `randomBytes of "node:crypto"`. */
export function forbiddenNamedImport(table: PurityTable, source: string, name: string): string | undefined {
  const forbidden = ownEntry(table.namedImports, source.replace(/^node:/, '')) ?? [];

  return forbidden.includes(name) ? `${name} of "${source}"` : undefined;
}
