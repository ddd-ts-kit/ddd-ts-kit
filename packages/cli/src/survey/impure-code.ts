import { PURITY_TABLES, type PurityTable } from '@ddd-ts-kit/architecture';
import { forbiddenNamedImports } from '../check/purity/forbidden-named-imports';
import { forbiddenUses } from '../check/purity/forbidden-uses';
import type { Source, SourceImport } from './source';
import type { SurveyFinding } from './survey-finding';

/** What is said of business code that names one of these, by the rule that refuses it. */
const SAYS = {
  'purity/no-system-clock': 'reads the system clock',
  'purity/no-ambient-randomness': 'draws a random value',
  'purity/no-environment': 'reaches the outside world',
} as const;

/** What a service of a user interface imports: it is no business code of the backend. */
const BROWSER = /^(?:@angular\/|react|vue|svelte|\$app\/|\$lib\/)/;

/** What an id library exports that reads or checks an id and draws none. */
const DRAWS_NOTHING = new Set(['validate', 'version', 'parse', 'stringify', 'NIL', 'MAX', 'isValid', 'decodeTime']);

const RULES = ['purity/no-system-clock', 'purity/no-ambient-randomness', 'purity/no-environment'] as const;

/**
 * The places where business code reads the clock, draws a random value or reaches the process.
 * A service of a project without layers is judged on the first two alone: reaching the outside
 * world may be its trade.
 */
export function impureCode(sources: readonly Source[]): SurveyFinding[] {
  return RULES.flatMap((rule) =>
    sources
      .filter((source) => source.role === 'domain' || source.role === 'application' || isJudgedService(source, rule))
      .flatMap((source) =>
        usesIn(source, PURITY_TABLES[rule]).map((use) => ({
          rule,
          file: source.file,
          ...use,
          message: `${SAYS[rule]}: ${use.message}`,
        })),
      ),
  );
}

function isJudgedService({ role, imports }: Source, rule: (typeof RULES)[number]): boolean {
  return (
    role === 'service' && rule !== 'purity/no-environment' && !imports.some(({ specifier }) => BROWSER.test(specifier))
  );
}

/** Each use once, at its line. A function imported by name is reported where it is called, else at its import. */
function usesIn({ scan, imports, role }: Source, table: PurityTable): { line: number; message: string }[] {
  // A service outside any layer that reads `performance` times its own work.
  const uses = forbiddenUses(scan, table).filter(({ what }) => role !== 'service' || !what.startsWith('performance.'));
  const named = forbiddenNamedImports(scan, table).filter(({ what }) => !uses.some((use) => isCallOf(use.what, what)));

  const packages = imports.filter(
    (imported) => imported.target === undefined && table.modules.includes(packageOf(imported)) && isUsed(imported),
  );

  return [
    ...packages.map(({ line, specifier }) => ({ line, message: `imports ${specifier}` })),
    ...[...named, ...uses].map(({ at, what }) => ({ line: scan.lineAt(at), message: what })),
  ].sort((one, other) => one.line - other.line);
}

/** Whether a use, `randomUUID()`, calls what an import names, `randomUUID of "node:crypto"`. */
function isCallOf(use: string, imported: string): boolean {
  return use === `${imported.split(' ')[0]}()`;
}

function packageOf({ specifier }: SourceImport): string {
  return specifier.replace(/^node:/, '').split('/')[0] ?? '';
}

/** Whether an import takes from a package more than its types and what draws nothing. */
function isUsed({ typeOnly, names, typeNames }: SourceImport): boolean {
  const taken = names.filter((name) => !typeNames.includes(name));

  return !typeOnly && (names.length === 0 || taken.some((name) => !DRAWS_NOTHING.has(name)));
}
