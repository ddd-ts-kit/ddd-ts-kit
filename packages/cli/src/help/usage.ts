import { COMMANDS } from '../commands';
import { EVERY_COMMAND } from './every-command';

/**
 * Every command of the CLI and its flags, as docs/guides/commands.md shows them: the usage each
 * command declares and its own `--help` prints, in the order of `COMMANDS`.
 */
export const USAGE = `Usage
${COMMANDS.flatMap(({ spec }) => spec.usage)
  .map((line) => `  ${line}`)
  .join('\n')}

${EVERY_COMMAND}
ddd-ts-kit <command> --help prints the usage and the notes of that command alone, generate <kind> --help one kind;
--json gives either as data.`;
