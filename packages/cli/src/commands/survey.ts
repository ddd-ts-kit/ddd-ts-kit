import fs from 'node:fs';
import path from 'node:path';
import { CliError } from '../cli-error';
import { stdoutJson } from '../json/stdout-json';
import { formatSurvey } from '../survey/format-survey';
import { listSources } from '../survey/list-sources';
import type { Listing } from '../survey/listing';
import { surveyProject } from '../survey/survey-project';
import { defineCommand } from './command';

/**
 * Reads an existing project the kit does not hold, as it is: no config, no install, no write.
 * Exits 0 whatever it finds, since it is a reading and `check` is the gate; 2 when there is
 * nothing to read.
 */
export const surveyCommand = defineCommand({
  name: 'survey',
  positionals: '[<directory>]',
  options: { modules: { type: 'string', value: '<path>' }, all: { type: 'boolean' } },
  run(args, io) {
    const root = path.resolve(args.workingDirectory, args.positionals[0] ?? '.');
    const directory = shownFrom(args.workingDirectory, root);
    const modules = args.text('modules');

    assertDirectory(root, directory);

    const listing = listSources(root);

    assertSources(listing, directory);

    const report = surveyProject({
      root,
      directory,
      listing,
      ...(modules === undefined ? {} : { modules: folderOfModules(root, modules) }),
    });

    io.out(args.json ? stdoutJson(report) : formatSurvey(report, args.flag('all')));

    return 0;
  },
});

function assertSources({ sources, withJsx, repositories }: Listing, directory: string): void {
  if (sources.length > 0) {
    return;
  }

  const [repository] = repositories;

  const fix =
    repository === undefined
      ? 'Give the directory of the project: ddd-ts-kit survey <directory>.'
      : `It holds a git repository, to survey apart: ddd-ts-kit survey ${path.posix.join(directory, repository)}.`;

  throw new CliError(
    `${directory} holds no .ts source to read${withJsx === 0 ? '' : ', and files with JSX are not read'}.`,
    fix,
  );
}

/** The folder of `--modules`, from the directory surveyed, which must hold it. */
function folderOfModules(root: string, given: string): string {
  const folder = shownFrom(root, path.resolve(root, given));

  if (folder === '..' || folder.startsWith('../')) {
    throw new CliError(`--modules ${given} is outside the directory surveyed.`, 'Give a folder of it, from its root.');
  }

  assertDirectory(path.join(root, folder), `--modules ${given}`);

  return folder;
}

function assertDirectory(directory: string, shownAs: string): void {
  if (fs.statSync(directory, { throwIfNoEntry: false })?.isDirectory() !== true) {
    throw new CliError(`${shownAs} is not a directory.`, 'Give the path of a directory that exists.');
  }
}

function shownFrom(from: string, to: string): string {
  return (path.relative(from, to) || '.').split(path.sep).join('/');
}
