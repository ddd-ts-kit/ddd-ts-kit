import { UPDATE_ROBOT_FILES, updateRobotOf, type Config } from '../config';
import type { StackOptions } from './stack/stack-options';

/** What a file exists for `init`: on disk, or about to be written. */
type Exists = (file: string) => boolean;

/**
 * What `init` says of the robot that updates the dependencies: without a pipeline, that the robot
 * `--ci-updates` asks for is not written nor recorded; with one, that the project holds the files of
 * both robots, since `init` writes the one of its configuration and deletes nothing.
 */
export function updateRobotNotes(config: Config, options: StackOptions, exists: Exists): string[] {
  if (config.stack.ci === 'none') {
    return options.ciUpdates === 'renovate'
      ? [
          '`--ci-updates renovate` writes nothing with `--ci none`: a project without a pipeline gets no robot, and the choice is not recorded. Pass it again with the `--ci` that adds a pipeline.',
        ]
      : [];
  }

  if (!exists(UPDATE_ROBOT_FILES.dependabot) || !exists(UPDATE_ROBOT_FILES.renovate)) {
    return [];
  }

  const written = updateRobotOf(config.stack.ci, config.ci.updates);
  const other = written === 'dependabot' ? 'renovate' : 'dependabot';

  return [
    `This project holds both ${UPDATE_ROBOT_FILES.dependabot} and ${UPDATE_ROBOT_FILES.renovate}: two robots open the same updates twice. This configuration writes ${UPDATE_ROBOT_FILES[written]}, and \`init\` deletes nothing: delete ${UPDATE_ROBOT_FILES[other]}.`,
  ];
}
