import { hunksBetween } from '../diff/hunks-between';
import { unifiedDiff } from '../diff/unified-diff';
import type { InitDiff } from '../init/init-diff';
import { stdoutJson } from '../json/stdout-json';
import { exitCodeOf, type FileChange } from '../workspace';
import type { Arguments } from './arguments';
import type { Io } from './io';

/**
 * Prints what `init --force` would do to the project: the unified diff of each file it would
 * create, change or remove, then one line that counts them and the notes of the run; under
 * `--json`, the same facts as data. The exit code is the one of the dry run, whatever the diff
 * says: 0, or 3 while a file could not be written here.
 */
export function printInitDiff(io: Io, args: Arguments, diff: InitDiff): number {
  io.out(args.json ? stdoutJson(asJson(diff)) : asText(diff));

  return exitCodeOf({ unwritable: [...diff.unwritable], left: [...diff.left] });
}

function asText({ changes, unchanged, notes }: InitDiff): string {
  return [
    ...changes.map((change) => unifiedDiff(change)),
    ...(changes.length === 0 ? [] : ['']),
    summaryOf(changes, unchanged.length),
    ...(notes.length === 0 ? [] : ['', ...notes.map((note) => `note: ${note}`)]),
  ].join('\n');
}

/** One line, under the diffs: how many files `--force` would change, create and remove, and how many hold its text already. */
function summaryOf(changes: readonly FileChange[], unchanged: number): string {
  const count = (status: Status): number => changes.filter((change) => statusOf(change) === status).length;
  const removed = count('deleted') === 0 ? '' : `, remove ${count('deleted')}`;

  return changes.length === 0
    ? `init --force would change no file: the ${unchanged} it writes hold its text already. Nothing was written.`
    : `init --force would change ${count('changed')} file(s), create ${count('created')}${removed} and leave ${unchanged} as they are. Nothing was written.`;
}

type Status = 'changed' | 'created' | 'deleted';

function statusOf({ before, after }: FileChange): Status {
  if (before === undefined) {
    return 'created';
  }

  return after === undefined ? 'deleted' : 'changed';
}

/**
 * What `--json` prints: `dryRun`, since nothing is written, each file of the diff with its status
 * and its hunks (the lines as the diff prints them), how many files would stay as they are, then
 * only the lists and the notes that hold something, as the report of `init` does.
 */
function asJson({ changes, unchanged, kept, unwritable, left, notes }: InitDiff): Record<string, unknown> {
  const lists = Object.entries({ kept, unwritable, left, notes }).filter(([, list]) => list.length > 0);

  return {
    dryRun: true,
    files: changes.map((change) => ({
      file: change.file,
      status: statusOf(change),
      hunks: hunksBetween(change.before ?? '', change.after ?? ''),
    })),
    unchanged: unchanged.length,
    ...Object.fromEntries(lists),
  };
}
