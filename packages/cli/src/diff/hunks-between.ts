import type { LineEdit } from './line-edit';
import { lineEdits } from './line-edits';
import type { LinedHunk } from './lined-hunk';

/** Said under a line that ends its text without a line end, as `diff`, `git` and `patch` say it. */
export const NO_NEWLINE = '\\ No newline at end of file';

/** The lines both texts hold that a hunk shows around a change. */
const CONTEXT = 3;

/** Where an edit stands in the two texts: the lines of each before it. */
interface Placed extends LineEdit {
  readonly oldLine: number;
  readonly newLine: number;
}

/**
 * The hunks of the unified diff from `before` to `after`: each change with three lines around it,
 * two changes that share those lines in one hunk. None when the texts are the same.
 */
export function hunksBetween(before: string, after: string): LinedHunk[] {
  const edits = placed(lineEdits(before, after));
  const hunks: Placed[][] = [];
  let shown = -1;

  edits.forEach(({ kind }, index) => {
    if (kind === ' ') {
      return;
    }

    const from = Math.max(index - CONTEXT, shown + 1, 0);
    const to = Math.min(index + CONTEXT, edits.length - 1);
    const joined = from <= shown + 1 && hunks.length > 0 ? hunks.at(-1) : undefined;

    if (joined === undefined) {
      hunks.push(edits.slice(from, to + 1));
    } else {
      joined.push(...edits.slice(shown + 1, to + 1));
    }

    shown = to;
  });

  return hunks.map(hunkOf);
}

function placed(edits: readonly LineEdit[]): Placed[] {
  let [oldLine, newLine] = [0, 0];

  return edits.map((edit) => {
    const at = { ...edit, oldLine, newLine };

    oldLine += edit.kind === '+' ? 0 : 1;
    newLine += edit.kind === '-' ? 0 : 1;

    return at;
  });
}

/** A side that holds no line of the hunk is counted from the line before it, 0 at the top: `-0,0` of a new file. */
function hunkOf(edits: readonly Placed[]): LinedHunk {
  const first = edits[0];
  const oldCount = edits.filter(({ kind }) => kind !== '+').length;
  const newCount = edits.filter(({ kind }) => kind !== '-').length;

  return {
    oldStart: (first?.oldLine ?? 0) + (oldCount === 0 ? 0 : 1),
    oldCount,
    newStart: (first?.newLine ?? 0) + (newCount === 0 ? 0 : 1),
    newCount,
    lines: edits.flatMap(printed),
  };
}

function printed({ kind, line }: LineEdit): string[] {
  return line.endsWith('\n') ? [`${kind}${line.slice(0, -1)}`] : [`${kind}${line}`, NO_NEWLINE];
}
