import fs from 'node:fs';
import path from 'node:path';
import { CONFIG_FILE } from '../config';
import type { InitDiff } from './init-diff';
import { closingNotes } from './closing-notes';
import type { InitOptions } from './init-options';
import { plannedInit } from './planned-init';

/**
 * What `init --force` would write today, set against the project as it stands, and nothing
 * written: the very plan `--force` carries out, with the stack it would resolve from the record
 * and the flags, read against the disk instead. Nothing is replaced, so a file that differs from
 * the last commit refuses nothing here.
 */
export function diffInit(root: string, options: InitOptions): InitDiff {
  const isNew = !fs.existsSync(path.join(root, CONFIG_FILE));
  const planned = plannedInit(root, { ...options, force: true, dryRun: true });
  const { report, changes, unchanged } = planned.ws.compared();

  return {
    changes,
    unchanged,
    kept: report.kept,
    unwritable: report.unwritable,
    left: report.left ?? [],
    notes: [...report.notes, ...closingNotes(planned, report, keptNote(report.kept)), ...(isNew ? [NOT_YET] : [])],
  };
}

/** Where no project is initialised, `init` alone is the command to run, and it replaces less than what the diff shows. */
const NOT_YET =
  'No project is initialised here yet: the diff is what `init --force` would write. `init` without --force creates the same files and keeps each one that exists, the values of your package.json included: `init --dry-run` lists them.';

/** The files of the team are in no diff: `--force` leaves them, whatever this version writes in a new project. */
function keptNote(kept: readonly string[]): string[] {
  return kept.length === 0
    ? []
    : [
        `${kept.length} file(s) are yours since the first init and --force leaves them as they are, so no diff shows them: ${kept.join(', ')}. To see what this version writes in one of them, run init in an empty folder and compare.`,
      ];
}
