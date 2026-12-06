/** Lines of the timeline from one number to another, both included: `9` is `{ from: 9, to: 9 }`. */
export interface OwnedSpan {
  readonly from: number;
  readonly to: number;
}

/**
 * The lines an `Owns (events of the timeline)` cell names, as the bounded-contexts skill writes
 * them (`1 to 4`, `24, 25`, `1-4, 9`); none for an empty cell, undefined for a cell that holds
 * text and no number.
 */
export function ownedSpans(cell: string): OwnedSpan[] | undefined {
  const spans = [...cell.matchAll(/(\d+)(?:\s*(?:to|-|\.\.)\s*(\d+))?/g)].map(([, first = '', last]) => {
    const [from, to] = [Number(first), Number(last ?? first)];

    return { from: Math.min(from, to), to: Math.max(from, to) };
  });

  return spans.length === 0 && cell.trim() !== '' ? undefined : spans;
}
