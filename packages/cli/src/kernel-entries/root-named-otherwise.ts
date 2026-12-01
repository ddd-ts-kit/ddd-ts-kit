import { scan } from '../check/scan/scan';
import { KERNEL_ROOT } from './kernel-root';
import { readFromStatements } from './read-from-statements';

const OTHERWISE =
  'names the root of the kernel in a form the command does not read (a namespace, `export *`, `declare module`, a dynamic import, a mock): the root exports the domain alone, take the other names from their entry.';

/**
 * Where a source names the root of the kernel outside a statement of names, which the move of the
 * names reads: one line of the report each, for a person to read.
 */
export function rootNamedOtherwise(text: string): string[] {
  const read = readFromStatements(text).filter(({ whole, named }) => whole.length === 0 && named.length > 0);

  return scan(text)
    .strings.filter(({ value }) => value === KERNEL_ROOT)
    .filter(({ start }) => !read.some((statement) => statement.start <= start && start < statement.end))
    .map(({ line }) => `line ${line}: ${OTHERWISE}`);
}
