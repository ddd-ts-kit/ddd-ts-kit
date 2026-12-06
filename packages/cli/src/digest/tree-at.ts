import { CliError } from '../cli-error';
import { writeTreeAt } from '../commit/write-tree-at';
import { CONFIG_FILE, type Config, readConfig } from '../config';
import { describeOnDisk } from '../docs/describe-on-disk';
import { readContexts } from '../docs/read-contexts';
import { Workspace } from '../workspace';
import { grantSources } from './grant-sources';
import type { ProjectTree } from './project-tree';

/**
 * The project as `commit` holds it, written into `directory` (under the temporary directory of
 * the system, never a checkout of the working tree) through an index of its own, and every context
 * `describe` reads there. A commit that holds no project at this path, or a config this version
 * cannot read, describes no context, and says why.
 */
export function treeAt(root: string, commit: string, directory: string): ProjectTree {
  const ws = new Workspace(directory, false);

  if (!writeTreeAt(root, commit, directory) || !ws.exists(CONFIG_FILE)) {
    return {
      ws,
      config: undefined,
      contexts: [],
      problem: `${commit.slice(0, 7)} holds no ${CONFIG_FILE} at this path`,
    };
  }

  const config = configIn(directory);

  if (typeof config === 'string') {
    return { ws, config: undefined, contexts: [], problem: config };
  }

  const grants = grantSources(ws, config);

  try {
    return { ws, config, grants, contexts: describeOnDisk(ws, config, readContexts(ws, config)) };
  } catch (error) {
    /* v8 ignore next 3 -- ADR-0001: a reader refuses with a CliError: what is left is a fault of the kit, or a source too large for a string */
    if (!(error instanceof CliError)) {
      throw error;
    }

    return { ws, config, grants, contexts: [], problem: error.message.replace(/\.$/, '') };
  }
}

/** The config of the tree, or why it could not be read. */
function configIn(directory: string): Config | string {
  try {
    return readConfig(directory).config;
  } catch (error) {
    /* v8 ignore next 3 -- ADR-0001: readConfig refuses with a CliError: what is left is a fault of the kit */
    if (!(error instanceof CliError)) {
      throw error;
    }

    return error.message.replace(/\.$/, '');
  }
}
