**English** · [Français](README.fr.md)

<div align="center">

<img src="docs/assets/logo.svg" alt="" width="128" height="128">

# ddd-ts-kit

Domain-Driven Design (DDD), Clean Architecture (hexagonal, ports and adapters) and Clean Code for
TypeScript and Node.js backends, held by tools rather than by good intentions. You describe the
business; your AI coding agent (Claude Code, Codex or GitHub Copilot) builds it with the kit, and
the kit holds it to the architecture.

[![CI](https://github.com/ddd-ts-kit/ddd-ts-kit/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ddd-ts-kit/ddd-ts-kit/actions/workflows/ci.yml)
[![Coverage](https://codecov.io/gh/ddd-ts-kit/ddd-ts-kit/graph/badge.svg?branch=main)](https://codecov.io/gh/ddd-ts-kit/ddd-ts-kit)
[![npm version](https://img.shields.io/npm/v/ddd-ts-kit?color=3f9a77&label=npm)](https://www.npmjs.com/package/ddd-ts-kit)
[![npm downloads](https://img.shields.io/npm/dm/ddd-ts-kit?color=3f9a77)](https://www.npmjs.com/package/ddd-ts-kit)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/ddd-ts-kit/ddd-ts-kit/badge)](https://scorecard.dev/viewer/?uri=github.com/ddd-ts-kit/ddd-ts-kit)
[![Node](https://img.shields.io/node/v/ddd-ts-kit?color=3f9a77)](#requirements)
[![License MIT](https://img.shields.io/badge/license-MIT-3f9a77)](LICENSE)

**[Documentation](https://ddd-ts-kit.github.io/ddd-ts-kit/)** ·
[Quick start](#quick-start) ·
[Example](examples/scheduling/README.md) ·
[Article](https://medium.com/@gary.bourgeat/domain-driven-design-typescript-ai-coding-agents-6981482928aa) ·
[Changelog](CHANGELOG.md) ·
[Security](SECURITY.md) ·
[Discussions](https://github.com/ddd-ts-kit/ddd-ts-kit/discussions) ·
[Contributing](#contributing)

</div>

## Why ddd-ts-kit

Domain-Driven Design and Clean Architecture erode one shortcut at a time: a `new Date()` in a
handler, an import across two contexts, a rule checked in a controller. Under a deadline, and even
more with an AI agent that writes a hundred files an hour, a guideline in a wiki does not hold.
ddd-ts-kit turns the architecture into rules with ids, and checks them at every file write, before
every merge and on every push.

- **Rules, not guidelines.** Each rule has an id, a reason and a fix
  (`npx ddd-ts-kit explain <rule-id>`), checked by a zero-dependency CLI, an ESLint plugin and
  dependency-cruiser.
- **Generate, do not type.** `ddd-ts-kit generate` writes 45 kinds of building blocks with their
  spec, fake and registration, and leaves `TODO(domain)` where a business decision is expected.
- **Made for coding agents.** A plugin for Claude Code, Codex and GitHub Copilot: skills that
  conduct the work step by step, agents for parallel work and review, and a hook that checks each
  TypeScript file the agent writes and names the broken rule at once.
- **Your stack, not ours.** Express, Fastify, Hono or NestJS; zod, class-validator, TypeBox or any
  Standard Schema library; tsyringe, InversifyJS, Awilix, NestJS or manual wiring; Drizzle, Knex, Prisma or TypeORM;
  RabbitMQ, Kafka, NATS JetStream or Redis Streams; JWT or Keycloak; roles, attributes or
  relationships.
- **Production concerns built in.** Transactional outbox and idempotent consumers, a permission
  per use case, audit trail, OpenTelemetry, multitenancy, OpenAPI and AsyncAPI contracts, a CI
  pipeline for GitHub and GitLab.
- **Personal data, by construction.** What a table or an event keeps of a person is declared
  once; from it the erasure, the export, the nightly purge of what outlived its retention, the
  register of personal data and the `privacy/*` rules, on the four ORMs, every request of a person
  audited. The mechanisms of GDPR article 25, built in by default: the lawful basis, the purposes
  and the answer to a person stay the decisions of the controller
  ([Personal data](docs/concepts/personal-data.md)).
- **Ready to split.** Every bounded context owns its data and talks to the others by events: it
  can run as its own service the day the team needs it.

The story behind it, on Medium:
[Your AI writes code fast. Your architecture decides whether it lasts.](https://medium.com/@gary.bourgeat/domain-driven-design-typescript-ai-coding-agents-6981482928aa)
([in French](https://medium.com/@gary.bourgeat/domain-driven-design-typescript-agents-ia-71200e05b261)).

The documentation is also a website, with search, in English and in French:
<https://ddd-ts-kit.github.io/ddd-ts-kit/>. Every page has its French translation next to it,
starting from [README.fr.md](README.fr.md).

## Quick start

You do not run ddd-ts-kit yourself: your coding agent does. You describe the business, answer its
questions and review what it writes; the agent runs the generators, the checks and the gate, and
the hook of the plugin checks each TypeScript file it writes, names the broken rule at once and
refuses once to stop while an error remains.

**1. Install the plugin** in the agent you use. This repository is its marketplace:

| Agent | Install | The `start` skill |
|---|---|---|
| Claude Code | `/plugin marketplace add ddd-ts-kit/ddd-ts-kit`, then `/plugin install ddd-ts-kit@ddd-ts-kit` | `/ddd-ts-kit:start` |
| Codex | `codex plugin marketplace add ddd-ts-kit/ddd-ts-kit`, then install `ddd-ts-kit` from `/plugins` and trust its hooks in `/hooks` | `$start` |
| Copilot CLI | `copilot plugin marketplace add ddd-ts-kit/ddd-ts-kit`, then `copilot plugin install ddd-ts-kit@ddd-ts-kit` | by its name, `start` |
| Copilot cloud agent, VS Code | declared by the `.github/copilot/settings.json` the project gets at its bootstrap | by its name, `start` |

**2. Open a session in an empty directory, and give it your needs:**

```text
/ddd-ts-kit:start An API for a shop: customers place orders, each order is billed, then shipped.
```

The agent conducts the first seven of the [nine steps](#start-a-project) one at a time and stops for
your decision at each strategic choice. It writes the discovery, the bounded contexts and their
glossaries under `docs/architecture/` for you to review, then has you run `/ddd-ts-kit:bootstrap`,
plans the slices and builds them one commit at a time, green on the whole gate at every step. A later session resumes from
`docs/architecture/plan.md`: the same skill, with no argument. An owner who is not a developer reads
[For the owner](docs/guides/for-the-owner.md): what the agent asks, what a yes closes, and what is
never asked.

**You need** Node 22.12 or later (the agent runs the CLI through `npx`); git, and `git init` run in
the directory before the bootstrap, which creates no repository; on Windows, WSL 2: outside it the
commands that run a script of the project refuse; Docker only to run the application
(`infra:up` starts its database), the tests of the default stack running on an in-process
PostgreSQL.

**You already have a codebase?** See where its boundaries leak before deciding anything: this reads
the project as it is, installs nothing in it and writes nothing
([what it reports](packages/cli/README.md#survey)).

```bash
npx ddd-ts-kit@latest survey
```

Then [adopt the kit on an existing codebase](docs/guides/adopt-an-existing-codebase.md): a config of a
few lines, a baseline for what is wrong today, and a new leak is refused.

**It is for** backends in TypeScript, **and not for** a throwaway prototype or a three-table CRUD
tool, where the first four steps cost more than they return
([limits](docs/guides/methodology.md#limits-and-when-not-to-use-it)).

**When something stops you** in that first hour (the hooks, git, WSL, Node, pnpm, Docker, the
sandbox of the agent): [Troubleshooting](docs/guides/troubleshooting.md) gives the symptom, its
cause and the command.

The sections below are detail: the nine steps, the [daily path](#after-the-first-slices) once the
project stands, and [the path without the plugin](#what-the-agent-runs-and-the-path-without-the-plugin),
where you type the commands yourself and the `AGENTS.md` and the rules by layer that the bootstrap
writes still guide any agent.

## Start a project

Follow these steps in order: it is the supported path, and the tools are built to hold it. Each
step is a skill of the plugin (`/ddd-ts-kit:<skill>`), or a command, and leaves a file the next
one reads. `/ddd-ts-kit:start` conducts steps 1 to 7 one at a time, and, once `init` has written the
project (step 5), `npx ddd-ts-kit status` says at any time which step is next: before that,
`/ddd-ts-kit:start` reads `docs/architecture/plan.md`.

| # | Step | Skill or command | Produces |
|---|---|---|---|
| 1 | Discover the domain | `discover-domain` | `docs/architecture/discovery.md`: actors, commands, events, policies |
| 2 | Find the bounded contexts | `bounded-contexts` | `docs/architecture/contexts.md`: each boundary and its reason |
| 3 | Write the glossaries | `glossary` | the ubiquitous language of each context |
| 4 | Draw the context map | `context-map` | who is upstream of whom, and by which pattern |
| 5 | Choose the stack and bootstrap | `bootstrap`, `ddd-ts-kit init`, `generate context` | the project, green on `verify`, one `CONTEXT.md` per context |
| 6 | Plan the slices | `plan-slices` | `docs/architecture/slices/<code>.md`: one use case per slice, in order |
| 7 | Build slice by slice | `use-case` (`parallel-work` for several workers) | the code and its tests, one commit per slice |
| 8 | Pass the quality gate | `quality-gate`, `npm run verify` | a green gate before each merge |
| 9 | Document | `document`, `npm run docs:generate` | current contracts, context map and decision records |

![The nine steps: four written in the words of the business under docs/architecture/ (discover the domain, find the contexts, write the glossaries, draw the context map), then five with the generators (bootstrap, plan the slices, build a slice, pass the gate, document); steps 7 and 8 repeat for each slice](https://raw.githubusercontent.com/ddd-ts-kit/ddd-ts-kit/main/docs/assets/diagrams/ddd-ts-kit-workflow.svg)

The [methodology](docs/guides/methodology.md) is the reference for each step and says what
skipping one costs; [which command, when](docs/guides/commands.md) gives the command for each
moment of a project.

## After the first slices

The nine steps happen once; changes come every day, and the ceremony follows what a change adds.
The session start of the plugin says it in two lines.

| The change | The way |
|---|---|
| a defect | `/ddd-ts-kit:fix <code>`: its regression spec locked before the code |
| one new behaviour in one context | the `use-case` skill: one slice, test first |
| several behaviours, or an owner's request with acceptance criteria | `/ddd-ts-kit:story <code>` |
| an idea not agreed yet | `/ddd-ts-kit:intent` |
| no new rule, route, permission, event or table | the change and its tests, `npx ddd-ts-kit check --changed-since <ref>`, one commit: no story, no slice row |

[Which way for a change](docs/guides/commands.md#which-way-for-a-change) has the whole table, and
the [story workflow](docs/guides/story-workflow.md) follows a story from the request to its close.

## What the agent runs, and the path without the plugin

Behind each step, the agent types the commands of the CLI: you see them in its session, and the
pipeline runs the same ones. Without the plugin, or without an agent, you type them yourself: this
section is your path. `init` creates no repository: in a new
directory, run `git init` first, or the git hooks of the bootstrap have nowhere to go. A new project
starts with:

```bash
mkdir orders-api && cd orders-api
npx ddd-ts-kit init
pnpm install
pnpm run verify           # types, lint, format, tests, e2e, architecture, import graph, dead code, documentation drift
```

`init` without a flag takes Express, zod, tsyringe, Drizzle on PostgreSQL, Vitest and pnpm,
which npm installs at the release `package.json` pins (`npm install --global pnpm`, once per machine,
and pnpm then runs the release the project pins; Node 25 and later ship no corepack).
The project is green from that first `verify`, before a line of business code, and stays so at
every step. Then, the ubiquitous language first, code second:

```bash
pnpm exec ddd-ts-kit generate context ordering --classification core \
  --term "Order=A customer's request to buy products" --term "Place=To submit an order for fulfilment"
pnpm exec ddd-ts-kit generate context billing --classification supporting --upstream ordering:customer-supplier
pnpm exec ddd-ts-kit generate aggregate ordering Order
pnpm exec ddd-ts-kit generate repository ordering Order
pnpm exec ddd-ts-kit generate command ordering PlaceOrder --permission order.place --grant customer --aggregate Order --creates
pnpm exec ddd-ts-kit generate route ordering PlaceOrder --method POST --path /orders
pnpm run docs:generate    # the OpenAPI contract follows the new route
pnpm run verify
pnpm exec ddd-ts-kit status   # what is left: TODO(domain), TODO(platform) and it.todo per context
```

These two blocks are run as they are written, line by line, by the end-to-end suite of this
repository, on pnpm and on npm. With `npx ddd-ts-kit init --package-manager npm` the same lines
read `npm install`, `npm run <script>` and `npx ddd-ts-kit <command>`. To see the application
run: `cp .env.example .env`, `pnpm run infra:up` (PostgreSQL, in Docker),
`pnpm run db:generate initial`, `pnpm run db:migrate`, then `pnpm run dev` (auto reload; API
documentation on `/docs`).

A name that is not in the context's glossary is refused, and so is a command or a query that
declares neither a permission nor `--public`. [One slice, end to end](docs/guides/first-slice.md)
follows the request `POST /orders` through the four layers and shows the code once the
`TODO(domain)` places are filled.

## What is enforced

A handler written the quick way breaks four rules at once, and each finding names its rule:

```ts
// application/commands/place-order/place-order.handler.ts, written the quick way
import { CommandHandler } from '@ddd-ts-kit/kernel/declarations';
import { PlaceOrderCommand } from '@/contexts/ordering/application/commands/place-order/place-order.command';
import { db, orders } from '@/contexts/ordering/infrastructure/database'; // layer/application-inward

@CommandHandler(PlaceOrderCommand)
export class PlaceOrderHandler implements CommandHandler<PlaceOrderCommand> {
  async execute({ customerId, productIds }: PlaceOrderCommand): Promise<string> {
    if (productIds.length === 0) {
      throw new Error('Empty order'); // domain/no-generic-error
    }

    const id = crypto.randomUUID(); // purity/no-ambient-randomness

    await db.insert(orders).values({ id, customerId, productIds, placedAt: new Date() }); // purity/no-system-clock

    return id;
  }
}
```

| Instead of | Write | Rule |
|---|---|---|
| `new Date()` | `this.clock.now()`, the `Clock` port received in the constructor | `purity/no-system-clock` |
| `crypto.randomUUID()` | `this.ids.next()`, the `IdGenerator` port | `purity/no-ambient-randomness` |
| `throw new Error('Empty order')` | `throw OrderEmpty.onPlacement()`, a refusal named in the words of the business, with a stable code | `domain/no-generic-error` |
| an import of `infrastructure/` in a handler | the `OrderRepository` port, bound to its adapter by the platform | `layer/application-inward` |
| an import of another context's `domain/` | that context's `published-language/`, or an integration event | `context/published-language-only` |

The same use case written inside the rules is in [One slice, end to end](docs/guides/first-slice.md).
The rules cover, among others:

- **Layers and contexts** (`layer/*`, `context/*`, `tree/*`): the domain imports nothing but
  itself and the kernel; another context is reached only through its published language; no
  cycle.
- **Ubiquitous language** (`language/*`): domain classes and use cases are named with the terms
  of the context's glossary.
- **Tactical DDD and purity** (`domain/*`, `application/*`, `events/*`, `purity/*`): encapsulated
  aggregates, immutable value objects, specific errors, time and identifiers through ports.
- **Ports and wiring** (`ports/*`, `declarations/*`, `composition/*`): a port is an abstract class
  and its own injection token, assembled in one place.
- **Access control** (`authz/*`): every use case declares its permission or says it is public,
  decided in the application layer, with an explicit actor.
- **Clean code and tests** (`clean/*`, `test/*`): small functions in stepdown order, no escape
  hatch, a spec for every unit of behaviour, no mocks.
- **Personal data** (`privacy/*`, warnings, with `--privacy on`): a column or a field of an event
  named like personal data is declared, a context that copies a person erases its copy, a subject
  is an opaque id, a log line never names a declared personal field.

`npx ddd-ts-kit rules` lists every id with its severity; the
[architecture reference](docs/ARCHITECTURE.md) defines them.

![The same rules checked at three moments: at every file write by the hook of the plugin, before each merge by npm run verify, and on every pull request by the CI pipeline, all three applying the rules defined in docs/ARCHITECTURE.md](https://raw.githubusercontent.com/ddd-ts-kit/ddd-ts-kit/main/docs/assets/diagrams/ddd-ts-kit-checks.svg)

## The plugin for coding agents

This repository is the marketplace of the plugin for Claude Code, Codex and GitHub Copilot; the
[quick start](#quick-start) says how each agent installs it. Twenty-six skills conduct a project from a statement of needs to working contexts, seven agents
challenge the cut into contexts, explore, build one context in its own worktree, write the specs, review, judge a change to a
locked acceptance test and verify a story at its close in a fresh context, and the hook refuses
a hand-written file where a generator exists and checks every file written.
[The plugin for coding agents](docs/guides/coding-agents.md) lists the skills and says what each
host runs.

## Packages

| Package | What it gives |
|---|---|
| [`ddd-ts-kit`](packages/cli) | the CLI: `init`, `generate`, `check`, `docs`, `sdk`, `status`, `rules`, `explain` and more |
| [`@ddd-ts-kit/kernel`](packages/kernel) | entities, aggregates, value objects, errors, ports, the declarations, command, query and event buses, the standard interfaces; no dependency |
| [`@ddd-ts-kit/events`](packages/events) | typed integration events, transactional outbox and relay, AsyncAPI and event catalog |
| [`@ddd-ts-kit/rabbitmq`](packages/rabbitmq), [`kafka`](packages/kafka), [`nats`](packages/nats), [`redis/event-bus`](packages/redis) | broker providers behind one contract: acknowledged publishing, durable subscriptions, retries, dead letters |
| [`@ddd-ts-kit/scheduling`](packages/scheduling) | jobs run by time that only trigger use cases, one run across instances |
| [`@ddd-ts-kit/auth`](packages/auth) | actors, a permission per use case, deny by default; role, attribute and relationship authorizers; JWT |
| [`@ddd-ts-kit/openfga`](packages/openfga) | the relationships of `auth` on an OpenFGA server |
| [`@ddd-ts-kit/aspects`](packages/aspects) | logging, metrics, retry, timeout, circuit breaker, cache and bulkhead applied from outside |
| [`@ddd-ts-kit/audit`](packages/audit) | hash-chained, append-only audit trail |
| [`@ddd-ts-kit/redis`](packages/redis) | cache, lock, rate limiter and relay signal on Redis, Dragonfly or Valkey |
| [`@ddd-ts-kit/s3`](packages/s3) | file storage on AWS S3, MinIO, OVHcloud, Scaleway or Cloudflare R2 |
| [`@ddd-ts-kit/opensearch`](packages/opensearch) | the read model of a projection in OpenSearch, each tenant in an index or behind a filtered alias; wired by `init --search opensearch` ([Search read models](docs/tools/search-read-models.md)) |
| [`@ddd-ts-kit/http`](packages/http) | routes declared once, mounted on Express, Fastify, Hono or NestJS; RFC 9457 errors; OpenAPI 3.1; HTTP caching |
| [`@ddd-ts-kit/validation`](packages/validation) | one `Schema` port over zod, class-validator, TypeBox and Standard Schema |
| [`@ddd-ts-kit/di`](packages/di) | context modules on tsyringe, InversifyJS or Awilix, port classes as tokens, a test application with fakes |
| [`@ddd-ts-kit/pino`](packages/pino), [`winston`](packages/winston) | the kernel `Logger` port on pino or winston |
| [`@ddd-ts-kit/sentry`](packages/sentry) | the kernel `ErrorReporter` port on Sentry or GlitchTip |
| [`@ddd-ts-kit/tracing`](packages/tracing) | OpenTelemetry wired once by the platform |
| [`@ddd-ts-kit/testing`](packages/testing) | builders, given/when/then scenarios, contract suites, end-to-end harness |
| [`@ddd-ts-kit/drizzle`](packages/drizzle), [`knex`](packages/knex), [`prisma`](packages/prisma), [`typeorm`](packages/typeorm) | unit of work, outbox store, read models, tenant isolation, event store |
| [`@ddd-ts-kit/eslint-plugin`](packages/eslint-plugin) | the code rules on the syntax tree, with presets |
| [`@ddd-ts-kit/architecture`](packages/architecture) | what the CLI checker and the ESLint plugin both judge with: the config, where a file sits, what an import reaches; no dependency |

Everything talks through ports of the kernel, so each piece is replaceable: another broker, ORM or
HTTP framework is an adapter that passes the same contract suite. Each package README says its
limits and what was verified.

![Where each package is imported: inside a bounded context the domain imports only the kernel, the application adds auth, the presentation imports http and validation, the infrastructure one ORM package, the published language events and validation; the platform composes the contexts with di and the packages of its technical capabilities](https://raw.githubusercontent.com/ddd-ts-kit/ddd-ts-kit/main/docs/assets/diagrams/ddd-ts-kit-packages.svg)

## Pipeline

`init --ci github|gitlab|both` installs the same gates on either platform: type check, lint,
architecture, dead code, unit tests with coverage thresholds, integration tests on PostgreSQL,
end-to-end tests, documentation and contract drift, security and image build, behind a single
final gate, and every night the mutation score of the domain and application layers, each held to its floor,
a pull request reading the survivors of its change.
Every tool is free on any repository. Details: [pipeline/README.md](pipeline/README.md).

## Documentation

- [Documentation index](docs/README.md): every page, and a reading order for a newcomer to DDD,
  a tech lead adopting the kit and a contributor.
- [Architecture reference](docs/ARCHITECTURE.md) (normative) and
  [configuration](docs/CONFIG.md).
- [Concepts](docs/concepts/README.md): one page per idea, from bounded contexts to event sourcing.
- [Guides](docs/guides/methodology.md) and [tool comparisons](docs/README.md#tools-one-page-per-decision):
  the methodology, team and parallel work, and one page per technical choice.

## Example application

[examples/scheduling](examples/scheduling/README.md) is an appointment scheduling platform built
with the kit the way a user would build it: from a statement of needs, through the nine steps, by
several workers in parallel. Four bounded contexts on Express, class-validator, tsyringe, Knex on
PostgreSQL, the transactional outbox, Keycloak and relationship-based authorization.

## Requirements

Node 22.12 or later, git, WSL 2 on Windows, and Docker to run the application: the
[quick start](#quick-start) says what each is for. The generated projects type-check with the native TypeScript 7 compiler and
keep TypeScript 6 for the tools that still need its API.

## Project status

ddd-ts-kit is in its 0.x versions and actively maintained: it is released often, several times a
week at times, and each release is small. The CLI, every `@ddd-ts-kit/*` package and the plugin
share one version. Its API and the layout of a generated project still move: a change that breaks
says what to run in a `To move:` line of [CHANGELOG.md](CHANGELOG.md), with no alias or shim in
between ([ADR 0005](docs/adr/0005-a-refusal-is-an-error-at-once-before-1-0.md)). The latest
version receives the fixes, security fixes included ([SECURITY.md](SECURITY.md)). What each
version promises, how to upgrade and the road to 1.0:
[Versions and stability](docs/versioning.md).

## How the kit is built

The kit is held to what it asks of a project, and each claim below can be checked in this
repository:

- **Tested as it asks you to test.** Every pull request holds each package to its coverage floor,
  and the end-to-end suite generates real projects, installs them with npm and with pnpm and runs
  their whole gate. Every night the mutation score of the example application is held to its
  floor.
- **One way to `main`.** A change is a pull request; the merge queue runs its pipeline again on
  top of the trunk before it lands, so `main` is never a combination nobody tested.
- **Releases you can verify.** Packages are published from CI by npm trusted publishing: the
  repository stores no publish token, and a maintainer approves each publication. Each tarball carries its
  npm provenance and, from version 0.114.1, a signed attestation of the commit and workflow that
  built it and the bill of materials of the release.
  [SECURITY.md](SECURITY.md#verifying-a-release) gives the command that verifies one.
- **A watched supply chain.** CodeQL, the audit of production dependencies and a secret scan run
  on every pull request, the actions of the workflows are pinned by commit, and the
  [OpenSSF Scorecard](https://scorecard.dev/viewer/?uri=github.com/ddd-ts-kit/ddd-ts-kit) scores
  the repository every week.
- **Decisions on record.** What was decided, why, and what would reverse it is kept as decision
  records, indexed in [docs/README.md](docs/README.md).

## Community and support

- **Questions and ideas**: [GitHub Discussions](https://github.com/ddd-ts-kit/ddd-ts-kit/discussions).
- **Bugs and proposals**: [issues](https://github.com/ddd-ts-kit/ddd-ts-kit/issues/new/choose),
  from their templates.
- **Security**: never in a public issue; see [SECURITY.md](SECURITY.md).
- Everyone who takes part follows the [code of conduct](CODE_OF_CONDUCT.md).

## Contributing

ddd-ts-kit is built in the open, and contributions of every size are welcome: a typo, a
translation, a test, an adapter or a new rule. Good places to start:

- issues labelled
  [good first issue](https://github.com/ddd-ts-kit/ddd-ts-kit/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)
  or [help wanted](https://github.com/ddd-ts-kit/ddd-ts-kit/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22);
- an adapter for a broker, an ORM or an HTTP framework the kit does not support yet: it passes
  the contract suite of its port;
- the documentation, in English or in French, and the [example application](examples/scheduling/README.md);
- feedback from a real project, in [Discussions](https://github.com/ddd-ts-kit/ddd-ts-kit/discussions):
  what held, what got in the way.

[CONTRIBUTING.md](CONTRIBUTING.md) gives the setup, the ground rules and how a change reaches
`main`.

## Contributors

The people who build ddd-ts-kit, then everyone whose commits reached `main`.

<table>
  <tr>
    <td align="center"><a href="https://github.com/gbourgeat"><img src="https://github.com/gbourgeat.png?size=160" width="80" alt=""><br><sub><b>Gary Bourgeat</b></sub></a><br><sub>maintainer</sub></td>
    <td align="center"><a href="https://github.com/jd-bargy"><img src="https://github.com/jd-bargy.png?size=160" width="80" alt=""><br><sub><b>Jean-Daniel Bargy</b></sub></a></td>
  </tr>
</table>

<a href="https://github.com/ddd-ts-kit/ddd-ts-kit/graphs/contributors"><img src="https://contrib.rocks/image?repo=ddd-ts-kit/ddd-ts-kit" alt="The contributors of ddd-ts-kit"></a>

## License

[MIT](LICENSE) © Gary Bourgeat and the contributors.
