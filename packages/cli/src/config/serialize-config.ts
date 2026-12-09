import type { Config, ContextConfig } from './config';
import { DEFAULT_COMMIT_LIMITS } from './default-commit-limits';
import { isReferenceBudget } from './is-reference-budget';
import { isReferenceCoverage } from './is-reference-coverage';
import { isReferenceMutation } from './is-reference-mutation';
import { writtenCi } from './written-ci';
import { writtenStack } from './written-stack';
import { formatJson } from '../json/format-json';

/** The config as written to disk: defaults are spelled out so the file documents itself. */
export function serializeConfig(config: Config): string {
  const {
    initVersion,
    sourceRoot,
    contextsDir,
    sharedKernelDir,
    platformDir,
    importAlias,
    importExtension,
    rules,
    domainAllowedPackages,
    applicationAllowedPackages,
  } = config;

  const written = {
    ...(initVersion === undefined ? {} : { initVersion }),
    sourceRoot,
    contextsDir,
    sharedKernelDir,
    platformDir,
    importAlias,
    importExtension,
    stack: writtenStack(config.stack),
    contexts: writtenContexts(config),
    rules,
    domainAllowedPackages,
    applicationAllowedPackages,
  };

  return formatJson({ ...written, ...optionalKeys(config) });
}

function writtenContexts(config: Config): Record<string, unknown> {
  const contexts = Object.entries(config.contexts).map(([name, context]): [string, unknown] => [
    name,
    {
      classification: context.classification,
      upstreams: context.upstreams,
      ...(context.extraDirectories.length > 0 ? { extraDirectories: context.extraDirectories } : {}),
      ...(context.deployable ? { deployable: true } : {}),
      ...(context.owners.length > 0 ? { owners: context.owners } : {}),
      ...(context.modules.length > 0 ? { modules: writtenModules(context.modules) } : {}),
      ...(context.tenancy === undefined ? {} : { tenancy: context.tenancy }),
    },
  ]);

  return Object.fromEntries(contexts);
}

function writtenModules(modules: ContextConfig['modules']): Record<string, unknown> {
  return Object.fromEntries(
    modules.map(({ name, classification }) => [name, classification === undefined ? {} : { classification }]),
  );
}

function optionalKeys(config: Config): Record<string, unknown> {
  const { deviations, standardInterfaces, businessNames, onePerFile, worker, commit, coverage, mutation, budget } =
    config;

  return {
    ...(isReferenceCoverage(coverage) ? {} : { coverage }),
    ...(isReferenceMutation(mutation) ? {} : { mutation }),
    ...(isReferenceBudget(budget) ? {} : { budget }),
    ...(deviations.length > 0 ? { deviations } : {}),
    ...(Object.keys(standardInterfaces).length > 0 ? { standardInterfaces } : {}),
    ...(onePerFile.allow.length > 0 ? { onePerFile } : {}),
    ...writtenBusinessNames(businessNames),
    ...writtenPrivacy(config.privacy),
    ...writtenCommit(commit),
    ...(worker ? { worker } : {}),
    ...guardKeys(config),
    ...teamKeys(config),
    ...pipelineKeys(config),
  };
}

/** What the guard of the plugin does at a write, once a project sets it otherwise than the default. */
function guardKeys({ worktrees, formatOnWrite, dependenciesBeforeWrite }: Config): Record<string, unknown> {
  return {
    ...(worktrees === 'advised' ? {} : { worktrees }),
    ...(formatOnWrite ? { formatOnWrite: true } : {}),
    ...(dependenciesBeforeWrite ? { dependenciesBeforeWrite: true } : {}),
  };
}

/** How the team holds its agents and who owns what, once a project says it. */
function teamKeys({ agents, owners }: Config): Record<string, unknown> {
  return {
    ...(agents.profile === undefined ? {} : { agents: { profile: agents.profile } }),
    ...(owners.platform.length > 0 ? { owners } : {}),
  };
}

/** Written once a project sizes its commits otherwise than the default, or names the agent in its commits. */
function writtenCommit(commit: Config['commit']): Record<string, unknown> {
  const sized =
    commit.maxFiles !== DEFAULT_COMMIT_LIMITS.maxFiles || commit.maxLines !== DEFAULT_COMMIT_LIMITS.maxLines;

  const written = {
    ...(sized ? { maxFiles: commit.maxFiles, maxLines: commit.maxLines } : {}),
    ...(commit.agentTrailer ? { agentTrailer: true } : {}),
  };

  return Object.keys(written).length > 0 ? { commit: written } : {};
}

/** Written once a project changes the list of `naming/business-name`. */
function writtenBusinessNames({ words, allow }: Config['businessNames']): Record<string, unknown> {
  if (words === undefined && allow.length === 0) {
    return {};
  }

  return { businessNames: { ...(words === undefined ? {} : { words }), ...(allow.length > 0 ? { allow } : {}) } };
}

/** Written once a project changes the vocabulary of the `privacy/*` rules. */
function writtenPrivacy({ vocabulary, allow }: Config['privacy']): Record<string, unknown> {
  if (vocabulary.length === 0 && allow.length === 0) {
    return {};
  }

  return { privacy: { ...(vocabulary.length > 0 ? { vocabulary } : {}), ...(allow.length > 0 ? { allow } : {}) } };
}

/** The extra jobs of the pipeline, the form of the contracts when they are not the defaults, and their clients once asked for. */
function pipelineKeys({ ci, openapi, sdk }: Config): Record<string, unknown> {
  return {
    ...writtenCi(ci),
    ...(openapi.format !== 'yaml' || openapi.documents.length > 0 ? { openapi } : {}),
    ...(sdk === undefined
      ? {}
      : { sdk: { name: sdk.name, ...(sdk.access === undefined ? {} : { access: sdk.access }) } }),
  };
}
