import { directoriesOf } from './directories-of';
import { insideDefaultsOf } from './inside-defaults-of';
import { leavesProject } from './leaves-project';
import { normalizedDirectory } from './normalized-directory';
import type { ProjectDirectory } from './project-directories';

/** The directories of a written config, normalised; one that leads out of the project is read as its default. */
export function confinedDirectories(raw: Readonly<Record<string, unknown>>): Record<ProjectDirectory, string> {
  const written = directoriesOf(raw);
  const defaults = insideDefaultsOf(raw);

  const confined = (key: ProjectDirectory): string =>
    normalizedDirectory((leavesProject(written[key]) ? defaults : written)[key]);

  return {
    sourceRoot: confined('sourceRoot'),
    contextsDir: confined('contextsDir'),
    sharedKernelDir: confined('sharedKernelDir'),
    platformDir: confined('platformDir'),
  };
}
