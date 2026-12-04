import { hunksBetween } from '../diff/hunks-between';
import { unifiedDiff } from '../diff/unified-diff';
import type { InitDiff } from '../init/init-diff';
import type { KeptAgainstToday } from '../init/kept-against-today';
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

function asText({ changes, unchanged, keptToday, notes }: InitDiff): string {
  return [
    ...changes.map((change) => unifiedDiff(change)),
    ...(changes.length === 0 ? [] : ['']),
    summaryOf(changes, unchanged.length),
    ...(keptToday === undefined ? [] : ['', ...keptSection(keptToday)]),
    ...(notes.length === 0 ? [] : ['', ...notes.map((note) => `note: ${note}`)]),
  ].join('\n');
}

/** Opens the second section, apart from what `--force` would do: `git apply` and `patch` pass over the line. */
const KEPT_HEADING =
  '# Yours since the first init: --force leaves the files below and nothing writes them. Each diff is what a project generated today holds in the file, to take by hand.';

/** The files of the team that differ from what this version writes, under their heading, then one line that counts them. */
function keptSection({ changes, same }: KeptAgainstToday): string[] {
  const compared = changes.length + same.length;

  return [
    KEPT_HEADING,
    ...changes.map((change) => unifiedDiff(change)),
    ...(changes.length === 0 ? [] : ['']),
    `${changes.length} of your ${compared} file(s) differ from what a project generated today holds. Nothing was written.`,
  ];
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
 * and its hunks (the lines as the diff prints them), how many files would stay as they are, with
 * `--kept` the files of the team the same way under `keptFiles` and `keptUnchanged`, then
 * only the lists and the notes that hold something, as the report of `init` does.
 */
function asJson({ changes, unchanged, keptToday, ...diff }: InitDiff): Record<string, unknown> {
  const { kept, unwritable, left, notes } = diff;
  const lists = Object.entries({ kept, unwritable, left, notes }).filter(([, list]) => list.length > 0);

  return {
    dryRun: true,
    files: changes.map(asData),
    unchanged: unchanged.length,
    ...(keptToday === undefined
      ? {}
      : { keptFiles: keptToday.changes.map(asData), keptUnchanged: keptToday.same.length }),
    ...Object.fromEntries(lists),
  };
}

function asData(change: FileChange): Record<string, unknown> {
  return { file: change.file, status: statusOf(change), hunks: hunksBetween(change.before ?? '', change.after ?? '') };
}
