**English** · [Français](README.fr.md)

# @ddd-ts-kit/architecture

The architecture of a ddd-ts-kit project as data and pure functions: what
`ddd-ts-kit.config.json` says, where a file sits (its context, its layer, its module, a test or
not), what an import reaches, and the facts of the rules both analyzers implement. `ddd-ts-kit check` and `@ddd-ts-kit/eslint-plugin` are two analyzers
of the same rules: both judge with this package, so a file is in the same place for both and a
config means the same thing to both.

It depends on nothing: no ESLint, no CLI, no TypeScript compiler. It reads paths, strings and a
parsed JSON value, never the disk.

```
npm i @ddd-ts-kit/architecture
```

A project that installs the CLI or the ESLint plugin already has it. Install it by name to build
a tool of your own on the same model: a script of the pipeline, a rule of another linter, an
editor extension.

## What it holds

| Export | What it answers |
|---|---|
| `parseConfig(raw)` | the `Config` both analyzers judge with, from the parsed content of `ddd-ts-kit.config.json` |
| `locate(config, file)` | the `Location` of a file given by its path from the project root: a context with its layer, the path below it and its module, the shared kernel, the platform, `main.ts`, or anything else |
| `isTestFile(file, location)` | whether a file is a test: a `.spec.ts` or `.test.ts`, or anything under the test folder of a context |
| `resolveImport(config, from, specifier)` | the `ImportTarget` of an import: a file of the project with its location, a package, or a module of the runtime |
| `aliasRoots(config)`, `toAlias(roots, file, suffix)` | the trees whose files are imported by an alias, and the specifier that names a file |
| `specifierSuffix(importExtension)`, `neighbourSuffix(importExtension)` | what an import ends with under `importExtension` |
| `moduleSplit(path, modules)`, `declaredModules(config, context)` | the module of the model a path of a context sits in, among those the config declares |
| `isPortFile`, `isJobFile`, `isBackgroundJobFile`, `isValueObjectFile`, `isModelFile`, `isOutsidePlace` | the role a file plays by its place: a port, a job, a background job, a value object, a file of the model, a folder where an outside language arrives |
| `DECLARED_ROLES`, `declaredRoleAt(path)` | the role files of the declared style, each with its suffix, its folders and the decorator its class carries |
| `describeTarget(target)` | how a finding names what an import reaches |
| `isPastFact(words)`, `isPastWord(word)` | whether the name of an event reads as something that happened |
| `parallelNames(standardInterfaces)` | the names of a home-made copy of a standard interface of the kernel, each with what to use instead |
| `outerEntry(layer, specifier, allowed)` | what an entry of an allowed package of the kit holds when it belongs to a layer outside `domain/` or `application/` (an adapter, the wiring of a container, test doubles, the entries of the kernel for infrastructure, its application entry for the domain), or nothing |
| `outerEntries(layer, allowed)` | the same entries as a list, those of the allowed packages the allow-list does not name themselves: what a tool that reads a resolved graph and no import is configured with, the dependency-cruiser file `ddd-ts-kit depcruise-config` writes |
| `RULE_DESCRIPTIONS` | for each rule id the ESLint plugin holds, alone or with `ddd-ts-kit check`, the one sentence that states the rule, in the words of `docs/ARCHITECTURE.md` section 3: what `ddd-ts-kit rules` and `explain` print and what the ESLint rule carries in its `meta.docs` |
| `PURITY_TABLES` | for each `purity/*` rule, its fix sentence and what it forbids in `domain/` and `application/`: members of a global, calls, constructions, modules, named imports |
| `forbiddenMember`, `forbiddenCall`, `forbiddenConstruction`, `forbiddenNamedImport` | how a finding names a use a purity table forbids, or nothing when it allows it |

<!-- checked sample -->
```ts
import { isTestFile, locate, parseConfig, resolveImport } from '@ddd-ts-kit/architecture';

const config = parseConfig({
  contexts: { billing: { classification: 'core', upstreams: ['catalog'] }, catalog: { classification: 'supporting' } },
});

const handler = 'src/contexts/billing/application/commands/issue-invoice/issue-invoice.handler.ts';

const location = locate(config, handler);
// { area: 'context', context: 'billing', layer: 'application',
//   inside: ['commands', 'issue-invoice', 'issue-invoice.handler.ts'] }

const isTest = isTestFile(handler, location);
// false

const target = resolveImport(config, handler, '@/contexts/catalog/domain/aggregates/product.aggregate.js');
// { kind: 'file', path: 'src/contexts/catalog/domain/aggregates/product.aggregate.ts',
//   location: { area: 'context', context: 'catalog', layer: 'domain', inside: [...] } }

export const reachesTheDomainOfAnotherContext =
  !isTest &&
  location.area === 'context' &&
  target.kind === 'file' &&
  target.location.area === 'context' &&
  target.location.context !== location.context &&
  target.location.layer === 'domain';
```

## What it reads of the config

`parseConfig` is tolerant and never throws: a linter must not stop on a config another tool
reports. A missing or malformed value is read as its default, and a directory that leads out of
the project (absolute, on a drive, above the root) as the default one inside it;
`ddd-ts-kit check` reports both as `config/valid`, with a line number.

It reads what the rules read: the four directories, `importAlias` and `importExtension`, the
contexts with their upstreams, extra directories and modules, `rules`, the packages each inner
layer may import, `limits`, `onePerFile`, `standardInterfaces`, `businessNames`, whether `sdk`
asks for clients, and of `stack` the choices a rule depends on (`style`, `assembly`,
`dependencies`, `refusals`, `schemas`, `literals`, `values`, `orm`). The CLI reads the rest of the
file for its generators, on top of this reading.

## Where a file sits

`locate` decides by the path alone: the file does not have to exist, which is what lets a rule
judge the target of an import. The normative description of the tree is
[the architecture reference](../../docs/ARCHITECTURE.md).

- A path is posix and relative to the project root; `toPosix` converts the path of the platform.
- Under the contexts directory, the first folder is the context, the next one its layer:
  `domain`, `application`, `infrastructure`, `presentation`, `published-language`, `test`. Any
  other folder is `root`, and `<context>.module.ts` is `module`.
- In a context divided into modules, the folder of a declared module is left out of the path:
  `calendars/domain/aggregates/calendar.aggregate.ts` is `domain/aggregates/calendar.aggregate.ts`
  of the module `calendars`, as are its specs under `test/unit/calendars/`. `shared/` holds what
  belongs to no module, and is left out the same way.
- The code list and the permission set of a context sit at its root (`billing.codes.ts`) and are
  read as they were in their role folder.

## The facts of a rule

A rule both analyzers implement says the same thing in both: its id, its description, its fix
sentence and the data it judges with are declared once here, and each analyzer brings only its
way of reading a source (the checker the text, the plugin the syntax tree). The three `purity/*`
rules are declared so, in `PURITY_TABLES`; a spec of the CLI runs the same sources through both
analyzers and holds them to the same rule, on the same line, in the same words.

The tables several rules read are here too: the role files of the declared style, the names of
the standard interfaces, the past participles of an event name. The description of every rule
the plugin holds is here as well, in `RULE_DESCRIPTIONS`: one sentence that states the rule,
whichever analyzer says it, and a spec of the CLI holds both to it. The messages of the other
rules are still written by each analyzer, which judges its own part of a rule: the plugin the
code of one source, the checker the project.

## Limits

- The package holds the model and no rule engine: a verdict is given by `ddd-ts-kit check` or by
  the ESLint plugin.
- It is released with the kit, under its version, and before 1.0 its exports change with the
  rules they serve.
