import type { Declaration } from '../commands/command';
import { KINDS } from '../generate/kinds';
import { kindHelp } from '../generate/kind-help';
import { kindsHelp } from '../generate/kinds-help';
import { commandHelp } from './command-help';
import { commandHelpData } from './command-help-data';
import { kindAsked } from './kind-asked';
import { kindHelpText } from './kind-help-text';
import { stdoutJson } from '../json/stdout-json';

/** A command whose help is asked: what it declares, and its purpose as the index of the commands says it. */
export interface Helped {
  readonly declaration: Declaration;
  readonly purpose: string;
}

/**
 * What `<command> --help` answers, as text or as data under `--json`, the alias of the command
 * already resolved: the command alone, the kind alone after `generate <kind>`, and the kinds as
 * data for `generate --help --json`. Without a command the entry answers the index itself.
 */
export function helpFor(argv: readonly string[], json: boolean, { declaration, purpose }: Helped): string {
  const kind = kindAsked(argv);

  if (kind !== undefined) {
    return json ? stdoutJson(kindHelp(kind)) : kindHelpText(kind);
  }

  if (declaration.name === 'generate' && json) {
    return stdoutJson({ kinds: kindsHelp(KINDS) });
  }

  return json ? stdoutJson(commandHelpData(declaration, purpose)) : commandHelp(declaration, purpose);
}
