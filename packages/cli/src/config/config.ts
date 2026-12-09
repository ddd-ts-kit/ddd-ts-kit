import type {
  Config as ArchitectureConfig,
  ContextConfig as ArchitectureContextConfig,
  SdkConfig as ArchitectureSdkConfig,
} from '@ddd-ts-kit/architecture';
import type { CiUpdates } from './ci-updates';
import type { CommitConfig } from './commit-config';
import type { Budget } from './budget';
import type { Coverage } from './coverage';
import type { Mutation } from './mutation';
import type { Stack } from './stack';

export interface ContextConfig extends ArchitectureContextConfig {
  /** True once the context has its own entry point under `apps/<context>/main.ts`. */
  readonly deployable: boolean;
  /** The handles of who owns the context (`@team`, `@person`, an email), written to `CODEOWNERS` by `docs`; none: no line for it. */
  readonly owners: readonly string[];
  /**
   * `control-plane`: the context decides who belongs to which tenant, and its tables belong to none
   * (`tenancy/scoped-statement` does not judge its adapters, `generate repository` confines none),
   * a deviation recorded under `contexts.<name>.tenancy`. Absent: the tenancy of the project. Kept
   * as written, `check` reports a wrong value.
   */
  readonly tenancy?: string;
}

/** How the coding agents of the project are held: a profile of permissions, or none. */
export interface AgentsConfig {
  /** `regulated`: the sandbox of Claude Code and the two hooks of a regulated organisation, written by `init --agent-profile regulated`; none: the permissions alone. Kept as written, `check` reports a wrong value. */
  readonly profile: string | undefined;
}

/** Who owns what is not a context: the platform, the composition root, the config, the pipeline, the review policy, the guide, the records. */
export interface OwnersConfig {
  readonly platform: readonly string[];
}

/** A recorded departure from the defaults: what it relaxes, the decision record that allows it, and why. */
export interface Deviation {
  readonly what: string;
  readonly adr: string;
  readonly reason: string;
}

/**
 * The words of a name that say it holds personal data, read by the `privacy/*` rules: the list of
 * the kit, with `vocabulary` added (the words of the business: `patient_number`) and `allow`
 * removed (a word that never names a person in this project).
 */
export interface PrivacyConfig {
  readonly vocabulary: readonly string[];
  readonly allow: readonly string[];
}

/** What the pipeline adds over the free gates, the jobs of `CI_EXTRAS` the team asked for, and the robot that updates the dependencies. */
export interface CiConfig {
  readonly extras: readonly string[];
  readonly updates: CiUpdates;
}

/** One document of the contract: the routes of the route groups, contexts and tags it names (any of them). */
export interface OpenApiDocumentConfig {
  /** The file name, `openapi/<name>.yaml`, and the name the documentation page shows. */
  readonly name: string;
  readonly title?: string;
  /** Route groups by class name; a route belongs to its group and to every group above it. */
  readonly groups: readonly string[];
  readonly contexts: readonly string[];
  readonly tags: readonly string[];
}

/** How the HTTP contract is written: the format of every generated contract, and its split into documents. */
export interface OpenApiConfig {
  /** `yaml` (the default) or `json`, for the OpenAPI and the AsyncAPI documents. Kept as written, `check` reports a wrong value. */
  readonly format: string;
  /** None: one document, `openapi/openapi.yaml`, with every route. */
  readonly documents: readonly OpenApiDocumentConfig[];
}

/**
 * The whole of `ddd-ts-kit.config.json`: the architecture both analyzers judge with
 * (`@ddd-ts-kit/architecture`), and what the generators, the guard and the pipeline read besides.
 */
export interface Config extends ArchitectureConfig {
  /** The version of the CLI whose `init` wrote the files of the platform, rewritten by `init --force`; none in a project initialised before the key existed. */
  readonly initVersion: string | undefined;
  readonly stack: Stack;
  readonly contexts: Readonly<Record<string, ContextConfig>>;
  /** The minimum test coverage of each layer, per context: read by the test runner config, lowered only by a recorded deviation. */
  readonly coverage: Coverage;
  /** The time a spec file of each level may take, in milliseconds: held by the reporter of the test runner, raised only by a recorded deviation. */
  readonly budget: Budget;
  /** The minimum mutation score of the domain layer, per context: read by the Stryker config and held by `ddd-ts-kit mutation`, lowered only by a recorded deviation. */
  readonly mutation: Mutation;
  /** The advised size of one commit, generated files not counted. */
  readonly commit: CommitConfig;
  /** How the editor hook of the plugin reacts to a violation: `enforce`, `advise` or `off`. Kept as written, `check` reports a wrong value. */
  readonly guard: string;
  /**
   * Where the guard of the plugin lets a session write the code of a context: `required`, only in a
   * worktree (the main checkout of the trunk refuses it), as `init` writes a new project; or
   * `advised`, anywhere with a notice, when the key is absent (a project started before). Kept as
   * written, `check` reports a wrong value.
   */
  readonly worktrees: string;
  /** True when the guard of the plugin runs the Biome of the project on each file a session writes, before it checks it; absent, off. */
  readonly formatOnWrite: boolean;
  /**
   * True when the guard of the plugin refuses, before the write, a written text that breaks a
   * dependency rule (the layers a file imports, the published language between contexts), on trial;
   * absent, those rules are checked just after the write, like the others.
   */
  readonly dependenciesBeforeWrite: boolean;
  readonly deviations: readonly Deviation[];
  readonly privacy: PrivacyConfig;
  /** True once the project has a worker process under `apps/worker/main.ts`: the API then starts with its jobs off. */
  readonly worker: boolean;
  readonly ci: CiConfig;
  /** The profile of the coding agents, `init --agent-profile`; none without the key. */
  readonly agents: AgentsConfig;
  /** The owners of the platform files, written to `CODEOWNERS` by `docs` with those of each context; none: no line for them. */
  readonly owners: OwnersConfig;
  readonly openapi: OpenApiConfig;
  /** The typed clients generated from the contract (`ddd-ts-kit sdk`); none without the key. */
  readonly sdk: SdkConfig | undefined;
}

/** How the clients of the contract are published: one package per document of the contract, under `clients/<document>`. */
export interface SdkConfig extends ArchitectureSdkConfig {
  /** `public` or `restricted`, written to `publishConfig.access`; none: npm decides (scoped packages are restricted). Kept as written, `check` reports a wrong value. */
  readonly access: string | undefined;
}
