import type { LineEdit } from './line-edit';

/** The lines given, each as an edit of one kind: held by both texts, taken out of the first, or added by the second. */
export function editsOf(kind: LineEdit['kind'], lines: readonly string[]): LineEdit[] {
  return lines.map((line) => ({ kind, line }));
}
