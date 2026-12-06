import { STORED_EVENTS_LOCK } from '../check/event-sourcing/stored-events-lock-file';
import { isDerivedInMerge } from './is-derived-in-merge';
import { isPlanFile } from '../progress/plan-files/is-plan-file';
import { CLIENTS_DIRECTORY } from '../sdk/clients-directory';
import type { MergeRepository } from './lost/merge-repository';

/**
 * How a conflicted path is settled:
 * - `derived`: written again by `regenerate`, the trunk's side is taken;
 * - `client-manifest`: the package.json of a generated client, the trunk's side at the higher version;
 * - `mixed`: a document whose generated regions take the trunk's side, the rest is a person's;
 * - `slices`: a file of the plan, merged row by row;
 * - `drizzle-meta`: the journal and snapshots of drizzle-kit, the trunk's side, then the replay;
 * - `lockfile`: the trunk's side, then an install when the branch changed package.json;
 * - `stored-events`: the stored-events lock, the union of both sides;
 * - `source`: anything else, settled by a person except the conflicts inside generated registries.
 */
export type ConflictClass =
  | 'derived'
  | 'client-manifest'
  | 'mixed'
  | 'slices'
  | 'drizzle-meta'
  | 'lockfile'
  | 'stored-events'
  | 'source';

const LOCKFILES = new Set(['package-lock.json', 'npm-shrinkwrap.json', 'pnpm-lock.yaml', 'yarn.lock', 'bun.lock']);
const DRIZZLE_META = /(?:^|\/)meta\/(?:_journal|\d+_snapshot)\.json$/;

/** The class of a conflicted path, from the top of the repository. */
export function classifyConflict(file: string, repo: MergeRepository): ConflictClass {
  const { prefix, contextsDir } = repo;
  const inProject = file.startsWith(prefix) ? file.slice(prefix.length) : undefined;
  const name = file.split('/').at(-1) ?? file;

  if (inProject === undefined) {
    return 'source';
  }

  if (isPlanFile(inProject)) {
    return 'slices';
  }

  if (inProject === 'docs/context-map.md' || (inProject.startsWith(`${contextsDir}/`) && name === 'CONTEXT.md')) {
    return 'mixed';
  }

  if (isClientManifest(inProject)) {
    return 'client-manifest';
  }

  if (isDerivedInMerge(inProject, repo)) {
    return 'derived';
  }

  return otherClass(inProject, name);
}

/** `clients/<document>/package.json`: derived but for its version, which the team raises. */
function isClientManifest(inProject: string): boolean {
  const [directory, , file, ...deeper] = inProject.split('/');

  return directory === CLIENTS_DIRECTORY && file === 'package.json' && deeper.length === 0;
}

function otherClass(inProject: string, name: string): ConflictClass {
  if (DRIZZLE_META.test(inProject)) {
    return 'drizzle-meta';
  }

  if (LOCKFILES.has(name)) {
    return 'lockfile';
  }

  return inProject === STORED_EVENTS_LOCK ? 'stored-events' : 'source';
}
