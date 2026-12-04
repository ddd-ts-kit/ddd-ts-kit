import type { RuleSetting } from './rule-setting';
import type { Stack } from './stack';

export interface Upstream {
  readonly context: string;
  readonly relationship: string;
}

/**
 * A module of the model of a context (Evans, Modules): one folder of the context holding its
 * layers, named in the ubiquitous language of the context.
 */
export interface ModuleConfig {
  readonly name: string;
  /** The classification of the subdomain the module holds; undefined when it is that of its context. */
  readonly classification?: string;
}

export interface ContextConfig {
  readonly classification: string;
  readonly upstreams: readonly Upstream[];
  readonly extraDirectories: readonly string[];
  /** The modules of the model the context is divided into, `contexts.<name>.modules`; empty while it is one piece. */
  readonly modules: readonly ModuleConfig[];
}

export interface Limits {
  readonly maxParameters: number;
  /** At most `FUNCTION_LINES_CEILING`: a higher value is read as the ceiling. */
  readonly maxFunctionLines: number;
}

/** A file whose exports are one thing although `clean/one-export-per-file` counts several, and why. */
export interface OnePerFileAllowance {
  /** Path or glob relative to the project root: `*` stays inside one segment, `**` crosses them. */
  readonly file: string;
  readonly reason: string;
}

export interface OnePerFile {
  readonly allow: readonly OnePerFileAllowance[];
}

/** The generic words `naming/business-name` reports: `words` replaces its list, `allow` removes some of them. */
export interface BusinessNames {
  /** Undefined: the default list of the rule. */
  readonly words: readonly string[] | undefined;
  readonly allow: readonly string[];
}

/** Of the clients generated from the contract (`ddd-ts-kit sdk`), what an analyzer reads: that they are asked for, and their package name. */
export interface SdkConfig {
  /** The package name, `{project}` the name of the project and `{document}` the document (`api` for the whole contract). */
  readonly name: string;
}

/**
 * What `ddd-ts-kit.config.json` says of the architecture of a project: where its trees are, how its
 * files are imported, its contexts and what the rules are told. Both analyzers, `ddd-ts-kit check`
 * and the ESLint plugin, judge with it; the CLI reads more of the file for its generators.
 */
export interface Config {
  readonly sourceRoot: string;
  readonly contextsDir: string;
  readonly sharedKernelDir: string;
  readonly platformDir: string;
  readonly importAlias: string;
  /** `none` or `js`: whether an import of a file of the project ends with the extension of the emitted file. Kept as written, `check` reports a wrong value. */
  readonly importExtension: string;
  readonly stack: Stack;
  readonly contexts: Readonly<Record<string, ContextConfig>>;
  readonly rules: Readonly<Record<string, RuleSetting>>;
  readonly domainAllowedPackages: readonly string[];
  readonly applicationAllowedPackages: readonly string[];
  readonly publishedLanguageAllowedPackages: readonly string[];
  /** What a background job imports for the schema of its payload: `@ddd-ts-kit/validation` and the library of `stack.validation`. Derived, never written in the file. */
  readonly payloadSchemaPackages: readonly string[];
  readonly limits: Limits;
  /** Files exempt from the count of `clean/one-export-per-file`, never from its file name check. */
  readonly onePerFile: OnePerFile;
  /** Names reported by `standard/no-parallel-interface`, over its defaults: the kernel interface to use instead, or `false` to drop a default. */
  readonly standardInterfaces: Readonly<Record<string, string | false>>;
  /** The generic words `naming/business-name` reports, over its defaults. */
  readonly businessNames: BusinessNames;
  /** The typed clients generated from the contract, whose sources under `clients/` are not project code; none without the key. */
  readonly sdk: SdkConfig | undefined;
}
