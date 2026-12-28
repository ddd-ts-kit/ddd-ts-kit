import type { TSESLint } from '@typescript-eslint/utils';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';
import { dddTsKit, standardRules } from '../../src';
import { onlyReviewed } from '../../src/presets/only-reviewed';
import { REVIEWED_RULES } from '../../src/presets/reviewed-rules';

const { strict, stylistic, strictTypeChecked, stylisticTypeChecked } = tseslint.configs;

const enabledBy = (configs: readonly { readonly rules?: object }[]): string[] => [
  ...new Set(configs.flatMap((config) => Object.keys(config.rules ?? {}))),
];

describe('the rules taken from typescript-eslint', () => {
  it('are all reviewed: a new one goes to REVIEWED_RULES, or to KIT_CONVENTIONS at off with its reason', () => {
    const refused = Object.keys(standardRules.kitConventions).filter(
      (name) => standardRules.kitConventions[name] === 'off',
    );

    const offered = enabledBy([...strict, ...stylistic, ...strictTypeChecked, ...stylisticTypeChecked]);

    expect(offered.filter((name) => !REVIEWED_RULES.has(name) && !refused.includes(name))).toEqual([]);
  });

  it('leave out a rule a later version adds, and keep the others with their options', () => {
    const known: TSESLint.Linter.RuleEntry = ['error', 'error-handling-correctness-only'];
    const base = { name: 'typescript-eslint/base' };
    const later = { name: 'typescript-eslint/strict', files: ['**/*.ts'] };

    const added = { '@typescript-eslint/added-tomorrow': 'error', '@typescript-eslint/return-await': known } as const;

    expect(onlyReviewed([base, { ...later, rules: added }])).toEqual([
      base,
      { ...later, rules: { '@typescript-eslint/return-await': known } },
    ]);
  });

  it.each([true, false])('reach the helper through that filter, typeChecked %s', (typeChecked) => {
    const { name: turnsOffForJavaScript } = tseslint.configs.disableTypeChecked;

    const presets = dddTsKit({ typeChecked }).filter(
      ({ name }) => name?.startsWith('typescript-eslint/') === true && name !== turnsOffForJavaScript,
    );

    expect(enabledBy(presets)).toContain('@typescript-eslint/no-dynamic-delete');
    expect(enabledBy(presets).filter((name) => !REVIEWED_RULES.has(name))).toEqual([]);
  });
});
