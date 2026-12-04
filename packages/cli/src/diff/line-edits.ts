import { editsOf } from './edits-of';
import type { LineEdit } from './line-edit';
import { linesOf } from './lines-of';
import { shortestEdits } from './shortest-edits';

/**
 * What turns `before` into `after`, line by line: the lines both hold, those to take out and those
 * to add, in the order of the texts. The lines they open and close with alike are set aside first,
 * so that a change in a large file costs what the change costs.
 */
export function lineEdits(before: string, after: string): LineEdit[] {
  const [left, right] = [linesOf(before), linesOf(after)];
  const head = sharedHead(left, right);
  const tail = sharedTail(left.slice(head), right.slice(head));
  const [removed, added] = [left.slice(head, left.length - tail), right.slice(head, right.length - tail)];

  return [
    ...editsOf(' ', left.slice(0, head)),
    ...(shortestEdits(removed, added) ?? [...editsOf('-', removed), ...editsOf('+', added)]),
    ...editsOf(' ', left.slice(left.length - tail)),
  ];
}

function sharedHead(left: readonly string[], right: readonly string[]): number {
  let length = 0;

  while (length < left.length && length < right.length && left[length] === right[length]) {
    length += 1;
  }

  return length;
}

function sharedTail(left: readonly string[], right: readonly string[]): number {
  let length = 0;

  while (length < left.length && length < right.length && left.at(-1 - length) === right.at(-1 - length)) {
    length += 1;
  }

  return length;
}
