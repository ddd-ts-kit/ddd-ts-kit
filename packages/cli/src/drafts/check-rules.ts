import type { DraftFinding } from './drafts-report';
import type { RuleRow } from './rules-of';

/** A cell that stands for no example: empty, a dash, a question mark, an ellipsis or a word left to fill in later. */
const NO_EXAMPLE = /^(?:-+|\?+|\.{3}|…|tbd|todo|n\/a)?$/i;

/** The mark of an example the owner has not said yes to yet. */
const PROPOSED = /\(proposed\)\s*\.?$/i;

const SIDES = ['accepted', 'refused'] as const;

const RULE_FIX = 'Write the rule the examples show, in the words of the owner, or delete the row.';

const EXAMPLE_FIX =
  'Work one out from the rule, with figures and dates, and put it to the owner; end it with (proposed) until their yes.';

/**
 * Each rule of `## Rules and examples` has a rule, an accepted and a refused example: an empty
 * cell (or one that holds the mark alone) is an error, an example still marked `(proposed)` a
 * warning, since it waits for the owner.
 */
export function checkRules(rules: readonly RuleRow[], file: string): DraftFinding[] {
  return rules.flatMap((row): DraftFinding[] => {
    const unnamed = NO_EXAMPLE.test(row.rule);
    const subject = unnamed ? 'the rule left blank' : `the rule "${row.rule}"`;
    const at = { check: 'rule', file, line: row.line } as const;
    const missing = (side: (typeof SIDES)[number]): boolean => NO_EXAMPLE.test(row[side].replace(PROPOSED, '').trim());

    return [
      ...(unnamed
        ? [{ ...at, severity: 'error', message: 'A row of the rules has no rule.', fix: RULE_FIX } as const]
        : []),
      ...SIDES.filter(missing).map(
        (side) =>
          ({
            ...at,
            severity: 'error',
            message: `${upper(subject)} has no ${side} example.`,
            fix: EXAMPLE_FIX,
          }) as const,
      ),
      ...SIDES.filter((side) => !missing(side) && PROPOSED.test(row[side])).map(
        (side) =>
          ({
            ...at,
            severity: 'warning',
            message: `The ${side} example of ${subject} is still (proposed).`,
            fix: 'Put it to the owner: remove (proposed) on their yes, or write their correction.',
          }) as const,
      ),
    ];
  });
}

function upper(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}
