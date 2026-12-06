import path from 'node:path';
import { CliError } from '../cli-error';
import { checkDrafts } from '../drafts/check-drafts';
import { formatDraftsCheck } from '../drafts/format-drafts-check';
import { stdoutJson } from '../json/stdout-json';
import { defineCommand } from './command';

/** Where the method writes the drafts of steps 1 to 4, from the root of the repository. */
const DRAFTS_DIR = 'docs/architecture';

/**
 * Checks the drafts of steps 1 to 4 before the bootstrap, which no other tool judges: the
 * timeline of `discovery.md`, `contexts.md`, `glossary.md` and `context-map.md`, those that exist,
 * each check run when the drafts it reads are there. Needs no project. Reads only. Exits 1 on an
 * error, 0 with warnings alone, 2 when the folder holds none of the drafts.
 */
export const draftsCheckCommand = defineCommand({
  name: 'drafts-check',
  options: { dir: { type: 'string', value: '<path>' } },
  run(args, io) {
    const dir = args.text('dir');

    const directory =
      dir === undefined ? path.join(args.projectRoot, DRAFTS_DIR) : path.resolve(args.workingDirectory, dir);

    const shownAs =
      dir === undefined
        ? DRAFTS_DIR
        : (path.relative(args.workingDirectory, directory) || '.').split(path.sep).join('/');

    const report = checkDrafts(directory, shownAs);

    if (report.read.length === 0) {
      throw new CliError(
        `${shownAs} holds none of the drafts of steps 1 to 4: discovery.md, contexts.md, glossary.md, context-map.md.`,
        'Run it from the root of the repository, or give the folder of the drafts with --dir <path>.',
      );
    }

    io.out(args.json ? stdoutJson(report) : formatDraftsCheck(report));

    return report.errors === 0 ? 0 : 1;
  },
});
