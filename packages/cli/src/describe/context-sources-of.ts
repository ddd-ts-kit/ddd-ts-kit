import type { Config } from '../config';
import type { ContextFacts } from '../docs/context-facts';
import { declaredModules, wiringTextOf } from '../model-modules';
import type { Workspace } from '../workspace';
import type { ContextSources } from './context-sources';

/** Where the facts of the context are read from: its directory, its modules, its module file and its declarations. */
export function contextSourcesOf(ws: Workspace, config: Config, facts: ContextFacts): ContextSources {
  const directory = `${config.contextsDir}/${facts.name}`;

  return {
    ws,
    config,
    name: facts.name,
    directory,
    modules: declaredModules(config, facts.name),
    module: wiringTextOf(ws, { directory, modules: declaredModules(config, facts.name) }, facts.name),
    ...(facts.declarations === undefined ? {} : { declarations: facts.declarations }),
  };
}
