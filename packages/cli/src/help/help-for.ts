import { KINDS } from '../generate/kinds';
import { kindHelp } from '../generate/kind-help';
import { kindsHelp } from '../generate/kinds-help';
import { commandHelp } from './command-help';
import { commandHelpData } from './command-help-data';
import { kindAsked } from './kind-asked';
import { indexData } from './index-data';
import { indexText } from './index-text';
import { kindHelpText } from './kind-help-text';
import { stdoutJson } from '../json/stdout-json';

/**
 * What `--help` answers, as text or as data under `--json`, the alias of the command already resolved: the command it follows alone, the kind alone after
 * `generate <kind>`, the kinds as data for `generate --help --json`, and the index of the commands
 * without a command, after `help`, or for a name no command has.
 */
export function helpFor(argv: readonly string[], json: boolean): string {
  const [command = ''] = argv;

  const kind = kindAsked(argv);

  if (kind !== undefined) {
    return json ? stdoutJson(kindHelp(kind)) : kindHelpText(kind);
  }

  if (command === 'generate' && json) {
    return stdoutJson({ kinds: kindsHelp(KINDS) });
  }

  if (json) {
    return stdoutJson(commandHelpData(command) ?? indexData());
  }

  return commandHelp(command) ?? indexText();
}
