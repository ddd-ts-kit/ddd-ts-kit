import { type DescribedRuleId, RULE_DESCRIPTIONS } from '@ddd-ts-kit/architecture';

interface EslintOnlyRule {
  readonly id: string;
  readonly description: string;
  /** The severity of the rule when the config says nothing. */
  readonly severity: 'error' | 'warn';
}

const DEFAULT_SEVERITIES: readonly (readonly [DescribedRuleId, EslintOnlyRule['severity']])[] = [
  ['domain/aggregate-encapsulation', 'error'],
  ['domain/value-object-immutability', 'error'],
  ['domain/no-generic-error', 'error'],
  ['errors/through-factory', 'error'],
  ['errors/constructor-not-public', 'error'],
  ['errors/factory-name', 'error'],
  ['clean/no-magic-number', 'error'],
  ['application/handler-shape', 'error'],
  ['application/command-query-separation', 'warn'],
  ['presentation/controller-shape', 'error'],
  ['presentation/controller-delegates', 'error'],
  ['presentation/shared-cache-varies', 'error'],
  ['presentation/guard-at-the-edge', 'error'],
  ['test/no-only-no-skip', 'error'],
  ['test/title-states-a-rule', 'error'],
  ['test/no-logic', 'error'],
  ['test/assertion-present', 'error'],
  ['test/refusal-by-code', 'error'],
  ['test/no-snapshot', 'error'],
];

/**
 * Rules of the architecture reference that need a syntax tree: `@ddd-ts-kit/eslint-plugin`
 * holds them, this checker only knows their ids so that the config may set their severity,
 * and says of each what the plugin says.
 */
export const ESLINT_ONLY_RULES: readonly EslintOnlyRule[] = DEFAULT_SEVERITIES.map(([id, severity]) => ({
  id,
  description: RULE_DESCRIPTIONS[id],
  severity,
}));
