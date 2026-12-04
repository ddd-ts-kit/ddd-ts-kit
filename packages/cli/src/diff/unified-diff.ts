import type { FileChange } from '../workspace';
import { hunksBetween } from './hunks-between';
import type { LinedHunk } from './lined-hunk';

/** The mode git gives a file a command writes: a regular file, not executable. */
const MODE = '100644';

/**
 * What a command would do to one file, as `git diff` writes it and as `git apply`, `patch` and
 * an editor read it: the file under `a/` as it stands and under `b/` as it would, `/dev/null` in
 * place of the one that is not there. The line of git above them says a file is created or
 * removed, which nothing else says of one that holds no line. Empty when nothing changes; no line
 * end closes it.
 */
export function unifiedDiff({ file, before, after }: FileChange): string {
  if (before === after) {
    return '';
  }

  const hunks = hunksBetween(before ?? '', after ?? '');

  return [
    `diff --git a/${file} b/${file}`,
    ...(before === undefined ? [`new file mode ${MODE}`] : []),
    ...(after === undefined ? [`deleted file mode ${MODE}`] : []),
    ...(hunks.length === 0
      ? []
      : [
          `--- ${before === undefined ? '/dev/null' : `a/${file}`}`,
          `+++ ${after === undefined ? '/dev/null' : `b/${file}`}`,
        ]),
    ...hunks.flatMap(printed),
  ].join('\n');
}

function printed({ oldStart, oldCount, newStart, newCount, lines }: LinedHunk): string[] {
  return [`@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`, ...lines];
}
