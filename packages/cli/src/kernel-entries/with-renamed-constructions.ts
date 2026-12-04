import { scan } from '../check/scan/scan';
import type { FromStatement } from './from-statement';
import { KERNEL_ENTRY_NAMES } from './kernel-entry-names';
import { readFromStatements } from './read-from-statements';

/**
 * A class of the kernel that became a port, and the class that implements it now: what a
 * project constructed under the first name, it constructs under the second.
 */
const IMPLEMENTATIONS: Readonly<Record<string, string>> = {
  FileStaging: 'StorageFileStaging',
};

/**
 * A source with each `new <Port>(..)` of a class of the kernel that became a port constructing
 * the class that implements it, which joins the port in its import, or takes its place there
 * when the source names the port nowhere else. The entry of each name is left to the move of the
 * names.
 */
export function withRenamedConstructions(text: string): string {
  return Object.entries(IMPLEMENTATIONS).reduce(
    (source, [port, implementation]) => constructing(source, port, implementation),
    text,
  );
}

function constructing(text: string, port: string, implementation: string): string {
  const { code } = scan(text);
  const statement = readFromStatements(text).find((candidate) => importsValue(candidate, port));
  const constructions = [...code.matchAll(new RegExp(`(?<![\\w$.])new\\s+${port}(?![\\w$])`, 'g'))];

  if (statement === undefined || constructions.length === 0) {
    return text;
  }

  const mentions = [...code.matchAll(named(port))].filter(
    ({ index }) => index < statement.start || index >= statement.end,
  );

  const imported = mentions.length > constructions.length ? `${port}, ${implementation}` : implementation;
  const binding = statement.start + text.slice(statement.start, statement.end).search(named(port));

  return [
    ...constructions.map(({ index, 0: found }) => ({ at: index + found.length - port.length, by: implementation })),
    { at: binding, by: imported },
  ]
    .sort((one, other) => other.at - one.at)
    .reduce((source, { at, by }) => `${source.slice(0, at)}${by}${source.slice(at + port.length)}`, text);
}

/** Whether a statement imports the class itself from the kernel, under its own name: a type cannot be constructed. */
function importsValue({ keyword, specifier, typeOnly, named: bindings }: FromStatement, port: string): boolean {
  return keyword === 'import' && !typeOnly && Object.hasOwn(KERNEL_ENTRY_NAMES, specifier) && bindings.includes(port);
}

function named(name: string): RegExp {
  return new RegExp(`(?<![\\w$.])${name}(?![\\w$])`, 'g');
}
