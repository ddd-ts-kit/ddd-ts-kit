import { declaredModules } from '@ddd-ts-kit/architecture';
import { CliError } from '../cli-error';
import type { Config } from '../config';
import { readName } from '../naming';

/**
 * The module of the model a command was given, in kebab-case as the config names it; refused,
 * with the command that declares it, when the context does not declare it.
 */
export function declaredModule(config: Config, context: string, asked: string): string {
  const declared = declaredModules(config, context);

  const module = readName(
    asked,
    'module',
    `Name a module of ${context} as the config declares it: ${declared.join(', ') || 'none is declared yet'}.`,
  ).kebab;

  if (!declared.includes(module)) {
    throw new CliError(
      `The context "${context}" declares no module "${module}".`,
      `Declare it first with \`ddd-ts-kit generate module ${context} ${module} --purpose "<which concepts it holds>"\`${declared.length > 0 ? `, or use one of: ${declared.join(', ')}` : ''}.`,
    );
  }

  return module;
}
