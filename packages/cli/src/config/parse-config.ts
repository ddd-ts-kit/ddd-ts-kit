import {
  directoriesOf,
  insideDefaultsOf,
  leavesProject,
  normalizedDirectory,
  parseConfig as parseArchitecture,
  PROJECT_DIRECTORIES,
} from '@ddd-ts-kit/architecture';
import { CliError } from '../cli-error';
import type { AgentsConfig, Config, Deviation, OwnersConfig } from './config';
import { CONFIG_FILE } from './config-file';
import { parsePrivacy } from './parse-privacy';
import { parseCi } from './parse-ci';
import { parseCommitConfig } from './parse-commit-config';
import { parseContext } from './parse-context';
import { parseBudget } from './parse-budget';
import { parseCoverage } from './parse-coverage';
import { parseMutation } from './parse-mutation';
import { parseOpenApi } from './parse-open-api';
import { parseSdk } from './parse-sdk';
import { parseStack } from './parse-stack';
import { leavingDirectoryProblem } from './leaving-directory-problem';
import { isRecord } from './values/is-record';
import { strings } from './values/strings';
import { text } from './values/text';

/** What a command does with a directory of the config that leads out of the project. */
export interface ParseOptions {
  /** `refuse` (every command that writes) stops the command; `default` (check) reads the default and lets `config/valid` report it. */
  readonly leaving: 'refuse' | 'default';
}

/**
 * The architecture as both analyzers read it (`@ddd-ts-kit/architecture`), and what the CLI reads
 * of the file besides. Tolerant on purpose: a wrong classification or an unknown upstream is
 * reported by `check` as `config/valid`, with a line number, instead of stopping every command. A
 * choice of the stack the generators do not know and a directory that leads out of the project
 * are not: the generators would write from them.
 */
export function parseConfig(raw: unknown, options: ParseOptions = { leaving: 'refuse' }): Config {
  if (!isRecord(raw)) {
    throw new CliError(`${CONFIG_FILE} must hold a JSON object.`, 'Recreate it with `ddd-ts-kit init`.');
  }

  if (options.leaving === 'refuse') {
    refuseLeavingDirectory(raw);
  }

  const architecture = parseArchitecture(raw);
  const contexts = isRecord(raw['contexts']) ? raw['contexts'] : {};
  const initVersion = raw['initVersion'];

  return {
    ...architecture,
    initVersion: typeof initVersion === 'string' ? initVersion : undefined,
    stack: parseStack(isRecord(raw['stack']) ? raw['stack'] : {}),
    contexts: Object.fromEntries(
      Object.entries(architecture.contexts).map(([name, read]) => [name, parseContext(read, contexts[name])]),
    ),
    ...parseGovernance(raw),
    sdk: parseSdk(architecture.sdk, raw['sdk']),
  };
}

/** Stops the command on the first directory of the config that leads out of the project. */
function refuseLeavingDirectory(raw: Record<string, unknown>): void {
  const written = directoriesOf(raw);
  const first = PROJECT_DIRECTORIES.find((key) => leavesProject(written[key]));

  if (first !== undefined) {
    const inside = normalizedDirectory(insideDefaultsOf(raw)[first]);
    const { message, fix } = leavingDirectoryProblem(first, written[first], inside);

    throw new CliError(`${CONFIG_FILE}: ${message}`, `${fix} \`ddd-ts-kit check --rule config/valid\` reports it too.`);
  }
}

type Governance = Pick<
  Config,
  | 'coverage'
  | 'budget'
  | 'mutation'
  | 'commit'
  | 'guard'
  | 'worktrees'
  | 'formatOnWrite'
  | 'dependenciesBeforeWrite'
  | 'deviations'
  | 'privacy'
  | 'worker'
  | 'ci'
  | 'agents'
  | 'owners'
  | 'openapi'
>;

function parseGovernance(raw: Record<string, unknown>): Governance {
  return {
    coverage: parseCoverage(raw['coverage']),
    budget: parseBudget(raw['budget']),
    mutation: parseMutation(raw['mutation']),
    commit: parseCommitConfig(raw['commit']),
    guard: text(raw['guard'], 'enforce'),
    worktrees: text(raw['worktrees'], 'advised'),
    formatOnWrite: raw['formatOnWrite'] === true,
    dependenciesBeforeWrite: raw['dependenciesBeforeWrite'] === true,
    deviations: parseDeviations(raw['deviations']),
    privacy: parsePrivacy(raw['privacy']),
    worker: raw['worker'] === true,
    ci: parseCi(raw['ci']),
    agents: parseAgents(raw['agents']),
    owners: parseOwners(raw['owners']),
    openapi: parseOpenApi(raw['openapi']),
  };
}

/** Tolerant: an unknown profile is kept as written, and `config/valid` reports it. */
function parseAgents(value: unknown): AgentsConfig {
  const profile = isRecord(value) ? value['profile'] : undefined;

  return { profile: typeof profile === 'string' && profile !== '' ? profile : undefined };
}

/** Tolerant: a handle is kept as written, for the platform of the repository to judge. */
function parseOwners(value: unknown): OwnersConfig {
  return { platform: isRecord(value) ? strings(value['platform'], []) : [] };
}

function parseDeviations(value: unknown): Deviation[] {
  const entries: unknown[] = Array.isArray(value) ? value : [];

  return entries.filter(isRecord).map((entry) => ({
    what: text(entry['what'], ''),
    adr: text(entry['adr'], ''),
    reason: text(entry['reason'], ''),
  }));
}
