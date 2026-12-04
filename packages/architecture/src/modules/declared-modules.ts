import type { Config } from '../config/config';
import { ownEntry } from '../values/own-entry';

/** The names of the modules of the model a context declares in `contexts.<name>.modules`. */
export function declaredModules(config: Pick<Config, 'contexts'>, context: string): string[] {
  return (ownEntry(config.contexts, context)?.modules ?? []).map((module) => module.name);
}
