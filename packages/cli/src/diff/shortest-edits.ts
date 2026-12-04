import { editsOf } from './edits-of';
import type { LineEdit } from './line-edit';

/**
 * Past this many lines taken out and added, the search stops: two texts that far apart are shown
 * as one replaced by the other, which is as true and costs nothing.
 */
const FARTHEST = 2000;

const NOT_REACHED = -1;

/**
 * The fewest lines to take out of `left` and to add to reach `right` (Myers, "An O(ND) Difference
 * Algorithm", 1986): `reach[k]` is how far down `left` a path of `distance` edits gets on the
 * diagonal `k`, the lines of `left` passed minus those of `right`, and -1 on a diagonal no path
 * reached yet. Undefined when the two are farther apart than `FARTHEST`.
 */
export function shortestEdits(left: readonly string[], right: readonly string[]): LineEdit[] | undefined {
  const farthest = Math.min(left.length + right.length, FARTHEST);
  const reach = new Int32Array(2 * farthest + 3).fill(NOT_REACHED);
  const rounds: Int32Array[] = [];

  for (let distance = 0; distance <= farthest; distance += 1) {
    // What the round reads of the one before: the diagonals from -distance to distance.
    rounds.push(reach.slice(farthest + 1 - distance, farthest + 2 + distance));

    for (let k = -distance; k <= distance; k += 2) {
      const at = farthest + 1 + k;
      let x = goesDown(reach, at) ? reached(reach, at + 1) : reached(reach, at - 1) + 1;

      while (x < left.length && x - k < right.length && left[x] === right[x - k]) {
        x += 1;
      }

      reach[at] = x;

      if (x >= left.length && x - k >= right.length) {
        return walkedBack(left, right, rounds);
      }
    }
  }

  return undefined;
}

/** Whether the path that gets farthest on a diagonal comes from the one above it, by a line added, not from the one below, by a line taken out. */
function goesDown(reach: Int32Array, at: number): boolean {
  return reached(reach, at - 1) < reached(reach, at + 1);
}

function reached(reach: Int32Array, at: number): number {
  return reach[at] ?? NOT_REACHED;
}

/**
 * The edits of the path found, read from its end to its start through what each round reached:
 * the edit of the round, then the lines both texts hold after it.
 */
function walkedBack(left: readonly string[], right: readonly string[], rounds: readonly Int32Array[]): LineEdit[] {
  const steps: LineEdit[][] = [];
  let [x, y] = [left.length, right.length];

  rounds.forEach((_, index) => {
    const distance = rounds.length - 1 - index;
    const reach = rounds[distance];

    if (distance === 0 || reach === undefined) {
      return;
    }

    const k = x - y;
    const down = goesDown(reach, distance + k);
    const from = down ? k + 1 : k - 1;
    const fromX = reached(reach, distance + from);
    const fromY = fromX - from;

    steps.push(
      down
        ? [...editsOf('+', right.slice(fromY, fromY + 1)), ...editsOf(' ', left.slice(fromX, x))]
        : [...editsOf('-', left.slice(fromX, fromX + 1)), ...editsOf(' ', left.slice(fromX + 1, x))],
    );

    [x, y] = [fromX, fromY];
  });

  return [editsOf(' ', left.slice(0, x)), ...steps.reverse()].flat();
}
