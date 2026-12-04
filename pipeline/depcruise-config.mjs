import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const PROJECT_CONFIG = 'ddd-ts-kit.config.json';
// A background job of a context, `application/background/*.background-job.ts` and no deeper, past the layer.
const BACKGROUND_JOB_FILE = '/background/[^/]+\\.background-job\\.ts$';
// The packages a schema is written with, by the validation library of the stack (`schemaLibrariesOf` of the CLI).
const SCHEMA_LIBRARIES = {
  zod: ['zod'],
  'class-validator': ['class-validator', 'class-transformer'],
  typebox: ['typebox'],
  'standard-schema': [],
  none: [],
};

// The entries of a package of the kit for a layer outside application/: adapters, wiring, test doubles,
// what the kernel holds for infrastructure (`outerEntries` of @ddd-ts-kit/architecture, which the CLI reads).
const OUTER_ENTRIES = [
  '@ddd-ts-kit/auth/jwt',
  '@ddd-ts-kit/auth/passport',
  '@ddd-ts-kit/auth/rebac',
  '@ddd-ts-kit/auth/di',
  '@ddd-ts-kit/auth/testing',
  '@ddd-ts-kit/kernel/testing',
  '@ddd-ts-kit/kernel/infrastructure',
  '@ddd-ts-kit/kernel/event-sourcing',
  '@ddd-ts-kit/kernel/files',
  '@ddd-ts-kit/kernel/read-model',
];
// Outer for the domain too, which imports the kernel by its root alone.
const OUTER_FOR_THE_DOMAIN = ['@ddd-ts-kit/kernel/application'];
const DECLARATIONS_ENTRY = '@ddd-ts-kit/kernel/declarations';
const WHERE_AN_ENTRY_BELONGS =
  'Import it where it belongs: a port of the use cases in application/, an adapter or the wiring in infrastructure/ or the platform, a test double in a test.';

/** @type {import('dependency-cruiser').IConfiguration} */
export default buildConfiguration(readProjectConfig());

function readProjectConfig() {
  const file = path.join(import.meta.dirname, PROJECT_CONFIG);
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const sourceRoot = posix(raw.sourceRoot ?? 'src');
  const kernel = ['@ddd-ts-kit/kernel'];
  return {
    sourceRoot,
    contextsDir: posix(raw.contextsDir ?? `${sourceRoot}/contexts`),
    sharedKernelDir: posix(raw.sharedKernelDir ?? `${sourceRoot}/shared-kernel`),
    upstreams: upstreamsByContext(raw.contexts ?? {}),
    domainPackages: raw.domainAllowedPackages ?? kernel,
    applicationPackages: raw.applicationAllowedPackages ?? kernel,
    // what a background job imports for the schema of its payload, past the application layer
    payloadSchemaPackages: ['@ddd-ts-kit/validation', ...schemaLibraries(raw.stack?.validation ?? 'zod')],
    contractPackages: raw.publishedLanguageAllowedPackages ?? [
      ...kernel,
      '@ddd-ts-kit/events',
      '@ddd-ts-kit/validation',
      ...schemaLibraries(raw.stack?.validation ?? 'zod'),
    ],
  };
}

function posix(value) {
  return value.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/+$/, '');
}

function upstreamsByContext(contexts) {
  return Object.fromEntries(
    Object.entries(contexts).map(([name, context]) => [
      name,
      (context.upstreams ?? []).map(upstreamName).filter(Boolean),
    ]),
  );
}

function upstreamName(upstream) {
  return typeof upstream === 'string' ? upstream : upstream?.context;
}

function schemaLibraries(validation) {
  return SCHEMA_LIBRARIES[validation] ?? [];
}

function buildConfiguration(project) {
  return {
    forbidden: [...layerRules(project), ...contextRules(project), ...hygieneRules(project)],
    options: cruiseOptions(chooseParser()),
  };
}

/**
 * dependency-cruiser reads TypeScript through the compiler API of `typescript` 2 to 6, which
 * also tells type-only imports apart. A project whose only `typescript` is the native version 7
 * has no such API: sources are then parsed with `@swc/core`. Without either, dependency-cruiser
 * reads no TypeScript file and reports zero violation, a silent pass, hence the error.
 */
function chooseParser() {
  const require = createRequire(path.join(import.meta.dirname, 'package.json'));
  if (installedMajor(require, 'typescript') < 7) {
    return 'tsc';
  }
  if (installedMajor(require, '@swc/core') < Infinity) {
    return 'swc';
  }
  throw new Error(
    'dependency-cruiser cannot read TypeScript here. Install `typescript@6` (the version typescript-eslint needs too) or `@swc/core` as a dev dependency.',
  );
}

function installedMajor(require, name) {
  try {
    return Number(require(`${name}/package.json`).version.split('.')[0]);
  } catch {
    return Infinity;
  }
}

function layerRules(project) {
  return [
    domainPurity(project),
    applicationInward(project),
    backgroundJobInward(project),
    ...outerEntryRules(project),
    sideways({
      project,
      from: 'presentation',
      to: 'infrastructure',
      instead: 'Go through the command or query bus; the adapter is bound in the module file.',
    }),
    sideways({
      project,
      from: 'infrastructure',
      to: 'presentation',
      instead: 'Move the shared type to application/ and let both sides import it from there.',
    }),
  ];
}

function domainPurity(project) {
  const own = ownLayers(project);
  return {
    name: 'layer-domain-purity',
    severity: 'error',
    comment:
      'domain/ imports only its own domain/, the code list of its context, the shared kernel and the allowed kernel packages. Invert the dependency: declare the need as a port, an abstract class in domain/repositories or application/ports.',
    from: { path: `${own.context}/${inAnyModule('domain')}/`, pathNot: testFiles(project) },
    to: {
      pathNot: [
        own.layer('domain'),
        own.rootFile('codes'),
        own.sharedKernel,
        internalsOf(project),
        ...packages(project.domainPackages),
      ],
    },
  };
}

/**
 * A layer of a context, at its level or in a module of its model, one folder holding its layers:
 * `domain` or `<module>/domain`, written as an alternative, which dependency-cruiser takes as safe.
 */
function inAnyModule(layer) {
  return `(?:${layer}|[^/]+/${layer})`;
}

function applicationInward(project) {
  const own = ownLayers(project);
  return {
    name: 'layer-application-inward',
    severity: 'error',
    comment:
      'application/ imports domain/, application/, the code list and the permission set of its context, published languages and the allowed kernel packages. Depend on a port and let the composition root bind the adapter.',
    from: {
      path: `${own.context}/${inAnyModule('application')}/`,
      pathNot: [...testFiles(project), backgroundJobOf(project)],
    },
    to: { pathNot: [...inwardOf(project), ...packages(project.applicationPackages)] },
  };
}

// A background job, the same rule but for the validation library of the stack, for the schema of its
// payload: a stored payload outlives the deploy that enqueued it, like the payload of an integration event.
function backgroundJobInward(project) {
  return {
    name: 'layer-application-inward',
    severity: 'error',
    comment:
      'A background job (application/background/*.background-job.ts) imports what application/ imports, @ddd-ts-kit/validation and the validation library of the stack, for the schema of its payload. Depend on a port and let the composition root bind the adapter.',
    from: { path: backgroundJobOf(project), pathNot: testFiles(project) },
    to: {
      pathNot: [...inwardOf(project), ...packages([...project.applicationPackages, ...project.payloadSchemaPackages])],
    },
  };
}

// Anchored at the layer: a `background/` folder deeper in it holds no background job.
function backgroundJobOf(project) {
  return `${ownLayers(project).context}/${inAnyModule('application')}${BACKGROUND_JOB_FILE}`;
}

function inwardOf(project) {
  const own = ownLayers(project);
  return [
    own.layer('domain'),
    own.layer('application'),
    own.rootFile('codes'),
    own.rootFile('permissions'),
    own.layer('published-language'),
    own.sharedKernel,
    `^${escape(project.contextsDir)}/(?!$1/)[^/]+/`,
  ];
}

// The allow-list of a layer names a package, and the rules above let every file of it through: these
// refuse its entries for an outer layer unless the allow-list names the entry itself. The domain
// declares nothing, whatever its list names.
function outerEntryRules(project) {
  const refused = [
    {
      layer: 'domain',
      name: 'layer-domain-purity',
      entries: [
        DECLARATIONS_ENTRY,
        ...outerEntries([...OUTER_FOR_THE_DOMAIN, ...OUTER_ENTRIES], project.domainPackages),
      ],
      comment: `domain/ imports the kernel by its root alone: never its declarations, nor an entry of an allowed package of the kit for an outer layer (the ports of the use cases, adapters, wiring, test doubles) unless domainAllowedPackages names that entry itself. ${WHERE_AN_ENTRY_BELONGS}`,
    },
    {
      layer: 'application',
      name: 'layer-application-inward',
      entries: outerEntries(OUTER_ENTRIES, project.applicationPackages),
      comment: `application/ never imports an entry of an allowed package of the kit for an outer layer (adapters, wiring, test doubles) unless applicationAllowedPackages names that entry itself. ${WHERE_AN_ENTRY_BELONGS}`,
    },
  ];
  return refused
    .filter(({ entries }) => entries.length > 0)
    .map(({ layer, name, entries, comment }) => ({
      name,
      severity: 'error',
      comment,
      from: { path: `${ownLayers(project).context}/${inAnyModule(layer)}/`, pathNot: testFiles(project) },
      to: { path: entryPatterns(entries) },
    }));
}

function outerEntries(entries, allowed) {
  return entries.filter((entry) => !allowed.includes(entry) && allowed.some((name) => entry.startsWith(`${name}/`)));
}

// An entry of a package of the kit as resolved in node_modules, where the entry `<name>` is the file
// `dist/<name>` of its package, or as written when the package is not installed.
function entryPatterns(entries) {
  return entries.flatMap((entry) => {
    const [scope, name, ...below] = entry.split('/');
    return [
      `(^|/)node_modules/${escape(`${scope}/${name}`)}/dist/${escape(below.join('/'))}\\.`,
      `^${escape(entry)}(/|$)`,
    ];
  });
}

/** The patterns a rule of a layer is written with: `$1` is the context of the importing file. */
function ownLayers(project) {
  return {
    context: `^${escape(project.contextsDir)}/([^/]+)`,
    layer: (layer) => `^${escape(project.contextsDir)}/$1/${inAnyModule(layer)}(/|\\.ts$)`,
    // The code list (of the domain) and the permission set (of the application) sit at the root of the context.
    rootFile: (kind) => `^${escape(project.contextsDir)}/$1/$1\\.${kind}\\.ts$`,
    sharedKernel: `^${escape(project.sharedKernelDir)}/`,
  };
}

function sideways({ project, from, to, instead }) {
  const contexts = `^${escape(project.contextsDir)}`;
  return {
    name: `layer-${from}-no-${to}`,
    severity: 'error',
    comment: `${from}/ never imports ${to}/. ${instead}`,
    from: { path: `${contexts}/([^/]+)/${inAnyModule(from)}/`, pathNot: testFiles(project) },
    to: { path: `${contexts}/$1/${inAnyModule(to)}(/|\\.ts$)` },
  };
}

/** Another context reached outside its published language: context-published-language-only reports it, once. */
function internalsOf(project) {
  return `^${escape(project.contextsDir)}/(?!$1/)[^/]+/(?!published-language(/|\\.ts$))`;
}

function contextRules(project) {
  const contexts = `^${escape(project.contextsDir)}`;
  const publishedLanguage = `${contexts}/[^/]+/published-language(/|\\.ts$)`;
  return [
    {
      name: 'context-published-language-only',
      severity: 'error',
      comment:
        "A file imports from another context only through that context's published-language/. Publish the missing contract there or react to an integration event.",
      from: { path: `${contexts}/([^/]+)/` },
      to: { path: `${contexts}/[^/]+/`, pathNot: [`${contexts}/$1/`, publishedLanguage] },
    },
    ...Object.entries(project.upstreams).map(([name, upstreams]) =>
      declaredRelationship({ contexts, name, upstreams }),
    ),
    undeclaredContext({ contexts, publishedLanguage, declared: Object.keys(project.upstreams) }),
    {
      name: 'context-published-language-is-a-contract',
      severity: 'error',
      comment:
        'published-language/ imports only its allowed packages and other published languages. Declare the contract with plain serializable types written in that folder.',
      from: { path: publishedLanguage, pathNot: testFiles(project) },
      to: { pathNot: [publishedLanguage, ...packages(project.contractPackages)] },
    },
  ];
}

function declaredRelationship({ contexts, name, upstreams }) {
  const declared = [name, ...upstreams].map(escape).join('|');
  return {
    name: 'context-declared-relationship',
    severity: 'error',
    comment: `"${name}" imports the published language of a context that is not one of its upstreams. Declare the relationship under contexts.${name}.upstreams in ${PROJECT_CONFIG}, after checking that the direction is intended.`,
    from: { path: `${contexts}/${escape(name)}/` },
    to: { path: `${contexts}/[^/]+/published-language(/|\\.ts$)`, pathNot: `${contexts}/(${declared})/` },
  };
}

function undeclaredContext({ contexts, publishedLanguage, declared }) {
  return {
    name: 'context-declared-relationship',
    severity: 'error',
    comment: `A context missing from ${PROJECT_CONFIG} declares no upstream. Add it to "contexts" with its upstreams.`,
    from: { path: `${contexts}/([^/]+)/`, pathNot: declared.map((name) => `${contexts}/${escape(name)}/`) },
    to: { path: publishedLanguage, pathNot: `${contexts}/$1/` },
  };
}

function hygieneRules(project) {
  return [
    {
      name: 'no-circular',
      severity: 'error',
      comment:
        'Two modules that need each other are one module, or hide a third concept. Extract what both use, or invert one direction with a port.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-orphans',
      severity: 'error',
      comment: 'Nothing imports this file. Delete it, or register it where its context is assembled.',
      from: { orphan: true, pathNot: orphanExceptions(project) },
      to: {},
    },
    {
      name: 'not-to-undeclared-dependency',
      severity: 'error',
      comment: 'The package is not in package.json, or cannot be resolved. Declare it, or fix the specifier.',
      from: {},
      to: { dependencyTypes: ['npm-no-pkg', 'npm-unknown', 'unknown'] },
    },
    ...productionRules(project),
  ];
}

function productionRules(project) {
  const production = { path: `^${escape(project.sourceRoot)}/`, pathNot: testFiles(project) };
  return [
    {
      name: 'not-to-dev-dependency',
      severity: 'error',
      comment:
        'Production code imports a package listed under devDependencies: it is absent from the production image. Move it to dependencies, or keep the import in a test.',
      from: production,
      to: { dependencyTypes: ['npm-dev'], dependencyTypesNot: ['type-only'], pathNot: ['node_modules/@types/'] },
    },
    {
      name: 'not-to-test',
      severity: 'error',
      comment:
        'Production code imports a test file (spec, fake, builder, test support). Move what is shared to the layer that owns it.',
      from: production,
      to: { path: testFiles(project) },
    },
  ];
}

function testFiles(project) {
  return [
    `^${escape(project.contextsDir)}/[^/]+/(?:test|[^/]+/test)/`,
    '\\.(spec|test)\\.[cm]?ts$',
    '(^|/)open-test-database\\.ts$',
    '^test/',
  ];
}

/** Entry points and files loaded by a tool instead of an import. */
function orphanExceptions(project) {
  return [
    `^${escape(project.sourceRoot)}/main\\.ts$`,
    `^${escape(project.sourceRoot)}/platform/(observability/)?tracing\\.ts$`,
    `^${escape(project.contextsDir)}/[^/]+/published-language/`,
    '\\.d\\.[cm]?ts$',
    '\\.(spec|test)\\.[cm]?ts$',
    '(^|/)[^/]+\\.config\\.[cm]?[jt]s$',
    '^scripts/',
  ];
}

/** A package as resolved in node_modules, as a linked workspace, or as written when it is not installed. */
function packages(names) {
  return names.flatMap((name) => [`(^|/)node_modules/${escape(name)}/`, `^${escape(name)}(/|$)`]);
}

function escape(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cruiseOptions(parser) {
  return {
    parser,
    doNotFollow: { path: ['node_modules', '^generated/'] },
    exclude: { path: ['^dist/', '^coverage/'] },
    tsPreCompilationDeps: true,
    // An import alias is resolved from the "paths" of tsconfig.json, which name the sources.
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
    skipAnalysisNotInRules: true,
    reporterOptions: { text: { highlightFocused: true } },
  };
}
