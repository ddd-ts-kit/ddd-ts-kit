import path from 'node:path';
import type { FileChange } from '../workspace';
import { textOnDisk } from '../workspace/text-on-disk';
import { TEAM_LISTS } from './team-lists';

/** The files of the team set against what this version writes in a project generated today. */
export interface KeptAgainstToday {
  /** Those that differ, by path: the text on disk, and the one the templates hold for this stack. */
  readonly changes: readonly FileChange[];
  /** Those that hold that text already. */
  readonly same: readonly string[];
  /** Those the kit writes empty and the project fills: compared with nothing. */
  readonly lists: readonly string[];
}

/**
 * Each file of the team beside the text the plan rendered for it and did not write. The lists a
 * project fills (the journal of the migrations, the tables the tests keep) are left out: a new
 * project holds them empty, and the diff would read as an invitation to empty them.
 */
export function keptAgainstToday(root: string, offered: ReadonlyMap<string, string>): KeptAgainstToday {
  const compared = [...offered]
    .filter(([file]) => !TEAM_LISTS.includes(file))
    .sort(([left], [right]) => (left < right ? -1 : 1))
    .map(([file, after]): FileChange => ({ file, before: textOnDisk(path.join(root, file)), after }));

  const changes = compared.filter(({ before, after }) => before !== after);

  return {
    changes,
    same: compared.filter((file) => !changes.includes(file)).map(({ file }) => file),
    lists: [...offered.keys()].filter((file) => TEAM_LISTS.includes(file)).sort(),
  };
}
