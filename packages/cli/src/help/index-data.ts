import { COMMAND_INDEX } from '../command-index/command-index';
import { VERSION } from '../version';
import { GUIDE_URL } from './guide-url';

/** The index as `ddd-ts-kit --help --json` prints it. */
export function indexData(): unknown {
  return {
    version: VERSION,
    commands: COMMAND_INDEX.flatMap(({ title, commands }) =>
      commands.map(({ name, purpose }) => ({ name, moment: title, purpose })),
    ),
    guide: GUIDE_URL,
  };
}
