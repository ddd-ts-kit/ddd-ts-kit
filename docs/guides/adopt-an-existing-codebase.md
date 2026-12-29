**English** · [Français](adopt-an-existing-codebase.fr.md)

# Adopt the kit on an existing codebase

**Summary.** You do not need `ddd-ts-kit init`, nor the layout of the kit, to have its boundaries
checked on code you already have. A config of a few lines names your modules, a baseline sets
aside what is wrong today, and `check` then refuses what makes it worse. No source file changes on
the first day. This page follows that path, then says what it does not give you yet.

Do not start with `init` here: it writes a whole project (an HTTP server, a pipeline, a hundred
lines in `package.json`) around code that already has all of that.

## The path at a glance

| Step | What you write | What you get |
|---|---|---|
| [1. Look](#1-look-at-what-leaks) | nothing | where the boundaries leak |
| [2. Name the modules](#2-name-your-modules) | `ddd-ts-kit.config.json` | what the kit judges |
| [3. Choose the rules](#3-start-with-the-architecture-rules) | one script | the errors about architecture alone |
| [4. Set the past aside](#4-set-the-past-aside) | `ddd-ts-kit-baseline.json` | a check that passes today |
| [5. Hold the line](#5-hold-the-line) | one step of your CI | a new leak is refused |
| [6. Pay it back](#6-pay-it-back-when-you-pass-by) | fixes, when you pass by | a baseline that shrinks |

The kit needs Node 22.12 or later. The outputs below come from a small shop with two modules,
`orders` and `users`, and base classes of its own in `src/shared`:

```text
src/
  shared/entity.ts
  modules/orders/domain/order.ts
  modules/users/domain/user.ts
```

## 1. Look at what leaks

```bash
npx ddd-ts-kit@latest survey
```

It needs no config and writes nothing. It says which modules and layers it recognised from the
names of the folders, then what leaks:

```text
Imports of the model or the storage of another module: 1  (context/published-language-only)
  src/modules/orders/domain/order.ts:2  orders imports the inside of users: src/modules/users/domain/user.ts

Business code that reads the clock: 1  (purity/no-system-clock)
  src/modules/orders/domain/order.ts:5  reads the system clock: new Date() without argument
```

Read the `Not judged` part when there is one: no finding there says nothing of your code.
[What it reports](../../packages/cli/README.md#survey) has the details.

If you do not recognise your project in the modules it names, stop here and settle that first:
everything below depends on it.

## 2. Name your modules

Install the CLI, at an exact version: a later one may bring new rules, and you want to choose
when.

```bash
npm install --save-dev --save-exact ddd-ts-kit
```

Then write `ddd-ts-kit.config.json` at the root:

```json
{
  "contextsDir": "src/modules",
  "sharedKernelDir": "src/shared",
  "contexts": {
    "orders": { "classification": "core" },
    "users": { "classification": "supporting" }
  }
}
```

- `contextsDir` is the folder that holds your modules, whatever its name. Name every folder in it
  under `contexts`: `config/valid` reports one you forget.
- `classification` is `core`, `supporting` or `generic`. If you do not know yet, write
  `supporting` and come back to it: [Domain and subdomains](../concepts/domain-and-subdomains.md) helps you choose.
- `sharedKernelDir` is the folder of your own base classes, if you have one.

**Your base classes stay.** Nothing asks you to move to `@ddd-ts-kit/kernel`. Without
`sharedKernelDir`, each domain file that extends one of them is an error:

```text
src/modules/orders/domain/order.ts:1  error  layer/domain-purity
  The domain imports src/shared/entity.ts.
```

With it, they are what a shared kernel is: code every domain may import. Keep a database client
or an HTTP helper out of that folder, since the domain could then import it too. We would not make
your classes extend those of the kernel either: it ties your old code to an API that still changes
before 1.0.

[Configuration](../CONFIG.md) lists the other keys. You need none of them today.

## 3. Start with the architecture rules

`npx ddd-ts-kit check` alone judges everything, down to the blank lines. On existing code that
buries what matters: on [ddd-forum](https://github.com/stemmlerjs/ddd-forum), a public project of
about 250 files, version 0.128.3 reports some 2,000 errors, of which 51 are about architecture.

So ask for the rules that hold the boundaries, in a script of `package.json`:

```json
{
  "scripts": {
    "check:boundaries": "ddd-ts-kit check --rule config/valid --rule layer/domain-purity --rule layer/application-inward --rule layer/presentation-no-infrastructure --rule layer/infrastructure-no-presentation --rule context/published-language-only --rule context/declared-relationship --rule context/no-cycle --rule purity/no-system-clock --rule purity/no-ambient-randomness --rule purity/no-environment"
  }
}
```

```text
$ npm run check:boundaries
src/modules/orders/domain/order.ts:2  error  context/published-language-only
  "orders" imports the internals of "users" (src/modules/users/domain/user.ts).

src/modules/orders/domain/order.ts:5  error  purity/no-system-clock
  new Date() without argument is used in the domain layer.

2 errors, 0 warnings, 0 suppressions in 3 files.
```

`npx ddd-ts-kit explain <rule>` says why a rule exists, with an example.

**Check that your layers are seen.** The rules know them by the names of the kit: `domain/`,
`application/`, `infrastructure/` and `presentation/` inside a module. With `useCases/` and
`infra/`, the domain is still held, but nothing is said of a use case that reads the clock or
imports the database. In a project without modules, whose layers sit directly under `src/`, nothing
is judged at all. Zero errors would then prove nothing: once, on purpose, put a `new Date()` in a
file of `domain/` and one of `application/`, and see it refused.

## 4. Set the past aside

```text
$ npx ddd-ts-kit check --baseline write
ddd-ts-kit-baseline.json: 13 errors recorded in 6 files.

$ npm run check:boundaries
0 errors, 0 warnings, 0 suppressions in 3 files.
```

The baseline counts the errors of each rule in each file. It records every rule, not only the ten
of your script, so that you can add a rule later without starting again. Commit it with the config.

Writing it is a decision: you accept these errors for now. A person takes it, not a coding agent,
and the guard of the plugin refuses the command to one.

## 5. Hold the line

Run `npm run check:boundaries` in your CI, beside your tests. A new leak now fails:

```text
src/modules/orders/domain/refund.ts:3  error  purity/no-system-clock
  Date.now is used in the domain layer.

1 error, 0 warnings, 0 suppressions in 4 files.
```

One limit to know: the baseline holds a number per file and per rule. Someone who fixes a clock and
adds another one in the same file goes unseen. The review reads the diff of the code for that.

## 6. Pay it back when you pass by

Fix an old error when you have another reason to open the file. Most of them take one of three
moves:

| Error | Usual move |
|---|---|
| `purity/no-system-clock` | give the date to the domain as a parameter, read the clock in the code that calls it |
| `context/published-language-only` | give the other module a `published-language/` folder that holds what the others may read, an id or a small type and never an entity, and import it from the application layer, not from the domain |
| `context/declared-relationship` | add the module you now read to `contexts.<name>.upstreams`, once you agree with the direction |

Then lower the baseline and commit it with the fix:

```text
$ npx ddd-ts-kit check --baseline prune
ddd-ts-kit-baseline.json: 12 errors recorded in 6 files.
```

Run it yourself after a fix: a script that selects its rules with `--rule` does not remind you.

When two modules need each other, read [A cycle between two contexts](cycle-between-contexts.md)
before merging them.

## Go further, one step at a time

- **Another rule.** Add its `--rule` to the script. `npx ddd-ts-kit rules` lists them, and the
  baseline already holds its old errors.
- **Coding agents.** The hook of the [plugin](coding-agents.md) judges each file an agent writes
  with every rule, not only yours. Start with `DDD_TS_KIT_GUARD=advise` in the environment: the
  guard then asks you where it would have refused.

## What this path does not give you yet

- **Generating in the old project.** `npx ddd-ts-kit generate context billing` writes files, but
  they import `src/platform/` and packages your project does not have: they do not compile, and
  `check` does not say so. Write a new module by hand on this path, or start one that must be
  generated in a project of its own, made by `init`.
- **Templates of your own.** The generators write in the style of the kit alone.
- **Nest applications side by side and other monorepos.** `contextsDir` names one folder. Give each
  application its own config, and tell us how it goes: we have not tried it on a real one.

Adopting the kit on your code, or stuck halfway? Tell us in
[the discussion about it](https://github.com/ddd-ts-kit/ddd-ts-kit/discussions/928).

## See also

- [Architecture reference](../ARCHITECTURE.md): what each rule asks
- [Configuration](../CONFIG.md)
- [The options of `check`](../../packages/cli/README.md#check)
- [Bounded context](../concepts/bounded-context.md)
- [Methodology](methodology.md): the path of a new project
