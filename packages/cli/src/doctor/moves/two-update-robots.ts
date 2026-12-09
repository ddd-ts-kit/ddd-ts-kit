import { updateRobotOf } from '../../config';
import type { Places } from './places';

const FILES = { dependabot: '.github/dependabot.yml', renovate: 'renovate.json' } as const;

/**
 * The file of the robot `init` no longer writes for the pipeline of the project, when the project
 * holds the files of both: with one of them, the team already chose.
 */
export const twoUpdateRobots: Places = (project) => {
  if (project.textOf(FILES.dependabot) === undefined || project.textOf(FILES.renovate) === undefined) {
    return [];
  }

  const written = updateRobotOf(project.config.stack.ci, project.config.ci.updates);

  return [written === 'dependabot' ? FILES.renovate : FILES.dependabot];
};
