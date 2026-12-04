import { RULE_DESCRIPTIONS } from '@ddd-ts-kit/architecture';
import { describe, expect, it } from 'vitest';
import { rules as ESLINT_RULES } from '../../eslint-plugin/src/rules/rules';
import { docsOf } from '../../eslint-plugin/src/support/rule/docs-of';
import { ESLINT_ONLY_RULES } from '../src/check/catalogue/eslint-only-rules';
import { KNOWN_RULE_IDS } from '../src/check/catalogue/known-rule-ids';
import { RULES } from '../src/check/catalogue/rules';

const DESCRIPTIONS: Readonly<Record<string, string>> = RULE_DESCRIPTIONS;
const LINTED = Object.values(ESLINT_RULES).map(docsOf);
const LINTED_IDS = new Set(LINTED.map(({ ruleId }) => ruleId));

/** The rules both analyzers hold: `ddd-ts-kit check` judges them, and so does a rule of the ESLint plugin. */
const TWINS = RULES.filter(({ id }) => LINTED_IDS.has(id));

/** An ESLint rule that holds, under a name of its own, the part of an id that has its own severity. */
const isCompanion = ({ name, ruleId }: { name: string; ruleId: string }): boolean => name !== ruleId.replace('/', '-');

/**
 * A rule says one sentence, whichever analyzer a reader meets: `ddd-ts-kit rules` and `explain`,
 * and the `meta.docs` of the ESLint rule, read it in the table of @ddd-ts-kit/architecture.
 */
describe('the description of a rule', () => {
  it('is in the table for every rule both analyzers hold', () => {
    expect(TWINS.length).toBeGreaterThan(50);
    expect(TWINS.map(({ id }) => id).filter((id) => DESCRIPTIONS[id] === undefined)).toEqual([]);
  });

  it.each(TWINS.map(({ id, description }) => ({ id, description })))(
    'of $id is the sentence of the table in the checker',
    ({ id, description }) => {
      expect(description).toBe(DESCRIPTIONS[id]);
    },
  );

  it.each(ESLINT_ONLY_RULES.map(({ id, description }) => ({ id, description })))(
    'of $id, which ESLint holds alone, is the sentence of the table in the listing of the checker',
    ({ id, description }) => {
      expect(description).toBe(DESCRIPTIONS[id]);
    },
  );

  it.each(LINTED.filter((rule) => !isCompanion(rule)))(
    'of $ruleId is the sentence of the table in the ESLint rule',
    ({ ruleId, description }) => {
      expect(description).toBe(DESCRIPTIONS[ruleId]);
    },
  );

  it('is its own for a companion rule, which holds a part of an id under another name', () => {
    const companions = LINTED.filter(isCompanion);

    expect(companions.map(({ name }) => name)).toEqual(['clean-function-ceiling']);
    expect(companions.filter(({ ruleId, description }) => description === DESCRIPTIONS[ruleId])).toEqual([]);
  });

  it('is written for a rule of the architecture reference the ESLint plugin holds, and for no other', () => {
    expect(Object.keys(DESCRIPTIONS).filter((id) => !LINTED_IDS.has(id) || !KNOWN_RULE_IDS.includes(id))).toEqual([]);
  });

  it('is one statement, closed by a period', () => {
    expect(Object.values(DESCRIPTIONS).filter((sentence) => !/^\S.*\.$/.test(sentence))).toEqual([]);
  });
});
