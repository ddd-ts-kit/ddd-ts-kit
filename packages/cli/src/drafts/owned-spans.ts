/** Lines of the timeline from one id to another, both included: `9` is from `9` to `9`, `3 to 5` holds `4b`. */
export interface OwnedSpan {
  readonly from: string;
  readonly to: string;
  includes(id: string): boolean;
}

/** An id of the timeline, `15` or `15b` (a line inserted after 15). */
const ID = String.raw`\d+[a-z]?`;

/** The two dashes a word processor writes between two numbers, U+2013 and U+2014. */
const DASHES = String.fromCodePoint(0x2013, 0x2014);

/** Two ids joined by `to`, `through`, `à`, `au`, a hyphen, two dots or a dash; or one id alone. */
const RANGE = new RegExp(
  String.raw`(${ID})(?:\s*(?:-|\.\.|[${DASHES}])\s*|\s+(?:to|through|à|au)\s+)(${ID})|(${ID})`,
  'giu',
);

/** What may stand between the ids of a cell besides them: separators, `and`, `et`. */
const BETWEEN = /^(?:[\s,;.&]|\band\b|\bet\b)*$/iu;

/**
 * The lines an `Owns (events of the timeline)` cell names, as the bounded-contexts skill writes
 * them (`1 to 4`, `24, 25`, `1-4, 9`, `1 à 3`); none for an empty cell, undefined for a cell that
 * holds no id, or a word between its ids that is no separator.
 */
export function ownedSpans(cell: string): OwnedSpan[] | undefined {
  const matches = [...cell.matchAll(RANGE)];

  if (cell.trim() !== '' && (matches.length === 0 || !BETWEEN.test(cell.replaceAll(RANGE, ' ')))) {
    return undefined;
  }

  return matches.map(([, first, last, alone = '']) =>
    spanOf((first ?? alone).toLowerCase(), (last ?? alone).toLowerCase()),
  );
}

function spanOf(from: string, to: string): OwnedSpan {
  const [low, high] = compare(from, to) <= 0 ? [from, to] : [to, from];

  return { from: low, to: high, includes: (id) => compare(low, id) <= 0 && compare(id, high) <= 0 };
}

/** The order of two ids: by number, then `15` before `15a` before `15b`. */
function compare(one: string, other: string): number {
  return parseInt(one, 10) - parseInt(other, 10) || one.replace(/^\d+/, '').localeCompare(other.replace(/^\d+/, ''));
}
