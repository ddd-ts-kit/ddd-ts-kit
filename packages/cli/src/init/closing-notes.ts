import { runGit } from '../commit/run-git';
import type { Config } from '../config';
import { inDialect } from '../package-manager/in-dialect';
import type { WorkspaceReport } from '../workspace';
import { METHODOLOGY_URL } from '../methodology-url';
import type { InitOptions } from './init-options';
import { keptCombinationNotes } from './kept-combination-notes';
import { onByDefaultNote } from './on-by-default-note';
import type { PlannedInit } from './planned-init';
import { subfolderOf } from './subfolder-of';
import { updateRobotNotes } from './update-robot-notes';
import { subfolderSentence } from './subfolder-sentence';
import { workspaceImageNote } from './workspace-image-note';
import { workspaceManagerNote } from './workspace-manager-note';

/** What a new project does next: the recommended path, which the README of the project repeats. */
const NEXT_STEP = `Next, follow the recommended steps in order, the supported path: discover the domain, find the bounded contexts, write their glossaries and draw the context map before any code (\`/ddd-ts-kit:start\` in Claude Code conducts them), then declare each context with \`npx ddd-ts-kit generate context\`, plan the slices and build them one at a time. \`npx ddd-ts-kit status\` says which step is next; the steps are in README.md and at ${METHODOLOGY_URL}.`;

/** `init` creates no repository, and the git hooks and the first commit need one. */
const NO_REPOSITORY =
  'This directory is no git repository: `git init` comes first, by the owner, before `hooks:install` and the first commit.';

/**
 * The notes a report of `init` ends with, after those of its workspace: what the person does
 * next, to write what a sandbox kept from being written, then to install and verify a new project.
 * `forced` says what --force did, where it did.
 */
export function closingNotes(planned: PlannedInit, report: WorkspaceReport, forced: readonly string[]): string[] {
  const { root, options, config, keptFlags, flat, ws } = planned;
  const unwritable = report.unwritable.length > 0 ? [unwritableNote(report.unwritable, options)] : [];
  const created = !options.dryRun && report.created.includes('package.json');

  return [
    ...keptFlags,
    ...keptCombinationNotes(config, flat),
    ...updateRobotNotes(config, options, (file) => ws.exists(file)),
    ...unwritable,
    ...subfolderNote(root, config),
    ...(created ? workspaceManagerNote(root, options, config) : []),
    ...([...report.created, ...report.updated].includes('Dockerfile') ? workspaceImageNote(root, config) : []),
    ...forced,
    ...(created
      ? [
          inDialect('Run `npm install`, then `npm run verify`.', config.stack.packageManager),
          inDialect(NEXT_STEP, config.stack.packageManager),
          ...(runGit(root, ['rev-parse', '--git-dir']) === undefined ? [NO_REPOSITORY] : []),
          ...onByDefaultNote(config, options),
        ]
      : []),
  ];
}

/** A project in a folder of a larger repository: the files read at the top only are said, nothing is moved. */
function subfolderNote(root: string, config: Config): string[] {
  const folder = subfolderOf(root);

  return folder === undefined
    ? []
    : [
        `This project is in ${folder}, not at the top of the git repository: ${subfolderSentence(folder, config.stack.packageManager)}`,
      ];
}

/**
 * What a sandbox kept `init` from writing, such as `.claude/settings.json` and `.claude/hooks/`
 * that the sandbox of Claude Code protects from the agent: every other file is written, and the
 * same command run outside the sandbox adds these and keeps the ones written.
 */
function unwritableNote(files: readonly string[], options: InitOptions): string {
  const command = options.rerun ?? 'npx ddd-ts-kit init <the same flags>';
  const listed = `${files.length} file(s) ${options.dryRun ? 'cannot' : 'could not'} be written here, where a sandbox or the permissions protect them: ${files.join(', ')}.`;

  return options.dryRun
    ? `${listed} The real run would write every other file and skip these; to write them all, the owner runs it from a terminal outside the sandbox: \`${command}\`.`
    : `${listed} Every other file is written. To finish, the owner runs the same command from a terminal outside the sandbox, which writes these and keeps the files already written: \`${command}\`.`;
}
