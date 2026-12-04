import fs from 'node:fs';
import type { DiskWrites, WorkspaceReport } from '../workspace';
import { closingNotes } from './closing-notes';
import { forcedNote } from './forced-note';
import type { InitOptions } from './init-options';
import { plannedInit } from './planned-init';

export type { InitOptions } from './init-options';

/** `disk` puts each file in place: a spec gives one that fails in the middle of a file, the way a process killed there would. */
export function runInit(root: string, options: InitOptions, disk: DiskWrites = fs): WorkspaceReport {
  const planned = plannedInit(root, options, disk);
  const report = planned.ws.commit(options.dryRun);

  report.notes.push(...closingNotes(planned, report, options.force ? [forcedNote(report, options.dryRun)] : []));

  return report;
}
