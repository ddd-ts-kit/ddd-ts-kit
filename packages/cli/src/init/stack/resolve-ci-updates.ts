import { CI_UPDATES, type Config } from '../../config';
import { choose } from './choose';

/**
 * The robot that updates the dependencies: the one `--ci-updates` names, else the one the config
 * records, else the one of the platform. A robot no choice names is refused, whatever the pipeline.
 * Without a pipeline (`ci` is `none`) no robot is written: the choice is not recorded, and a note
 * of `init` says so.
 */
export function resolveCiUpdates(
  asked: string | undefined,
  recorded: Config | undefined,
  ci?: string,
): Config['ci']['updates'] {
  const updates = choose(CI_UPDATES, asked, 'ci-updates') ?? recorded?.ci.updates ?? 'platform';

  return ci === 'none' ? 'platform' : updates;
}
