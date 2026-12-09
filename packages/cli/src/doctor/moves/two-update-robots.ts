import { UPDATE_ROBOT_FILES as FILES, updateRobotOf } from '../../config';
import type { Places } from './places';

/**
 * The file of the robot `init` no longer writes for the pipeline of the project, when the project
 * holds the files of both: with one of them, the team already chose. A project without a pipeline
 * (`ci: none`) is not judged: `init` writes neither file there, so both are the team's.
 */
export const twoUpdateRobots: Places = (project) => {
  const { ci } = project.config.stack;

  if (ci === 'none' || project.textOf(FILES.dependabot) === undefined || project.textOf(FILES.renovate) === undefined) {
    return [];
  }

  return [updateRobotOf(ci, project.config.ci.updates) === 'dependabot' ? FILES.renovate : FILES.dependabot];
};
