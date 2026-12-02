import { type PurityTable, RULE_DESCRIPTIONS } from '@ddd-ts-kit/architecture';
import type { Finding } from '../model/finding';
import type { FileRule } from '../model/rule';
import type { RuleDoc } from '../model/rule-doc';
import type { SourceFile } from '../model/source-file';
import { inLayers } from '../support/in-layers';
import { forbiddenNamedImports } from './forbidden-named-imports';
import { forbiddenUses } from './forbidden-uses';

/**
 * The three purity/* rules share one mechanism: the globals and the modules their table forbids
 * in domain/ and application/. The table, and the words of a finding, are those of the ESLint
 * plugin; this checker reads the text where the plugin reads the syntax tree.
 */
export function definePurityRule(table: PurityTable, doc: RuleDoc): FileRule {
  return {
    id: table.id,
    description: RULE_DESCRIPTIONS[table.id],
    severity: 'error',
    doc,
    scope: 'file',
    judge(file) {
      const layer = inLayers(file, ['domain', 'application'])?.layer;

      return layer === undefined ? [] : [...forbiddenModules(file, table, layer), ...forbiddenCode(file, table, layer)];
    },
  };
}

function forbiddenCode(file: SourceFile, table: PurityTable, layer: string): Finding[] {
  return [...forbiddenNamedImports(file.scan, table), ...forbiddenUses(file.scan, table)].map(({ at, what }) => ({
    line: file.scan.lineAt(at),
    message: `${what} is used in the ${layer} layer.`,
    fix: table.fix,
  }));
}

function forbiddenModules(file: SourceFile, table: PurityTable, layer: string): Finding[] {
  return file.imports.flatMap(({ target, line }) => {
    if (target.kind === 'file') {
      return [];
    }

    const name = target.kind === 'builtin' ? (target.name.replace(/^node:/, '').split('/')[0] ?? '') : target.name;

    return table.modules.includes(name)
      ? [{ line, message: `"${target.name}" is imported in the ${layer} layer.`, fix: table.fix }]
      : [];
  });
}
