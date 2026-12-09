**English** · [Français](token-economy.fr.md)

# Token economy: spending less with coding agents

**Summary.** A coding agent pays for everything it reads, on every turn, and most of what it
reads on an unstructured project is spent finding out where things are. This kit removes a
large part of that cost by construction: predictable paths, one concept per small file,
generated boilerplate, machine-readable maps, rules scoped by path and generated per-context
documentation. The first half of this guide explains why that works and the habits that go
with it. The second half reviews complementary tools that are widely used and maintained as of
2026-10-10 (symbol navigation through a language server, structural and text search, symbol
indexes, repository packers, library documentation retrieval), with what each does, its
maturity, its limits and how it combines with the kit, and ends with a decision table.
No tool below is required by the kit.

## An order of magnitude

One build is measured in tokens in this repository: the [example application](../../examples/scheduling/README.md),
four bounded contexts built on 2026-10-10 by one conductor and seven sub-agents. Its figures are
what that build cost, not a forecast for another project. The report gives no token figure for
the conductor and no price.

| What | Figure | Source |
|---|---|---|
| From the statement of needs to a green gate and a recorded real run | about 1 h 25 min of wall clock | [headline numbers of the build](../../examples/scheduling/README.md#headline-numbers-of-the-build) |
| The sub-agents | 7, about 2.0 million tokens between them | [tooling report, headline numbers](../../examples/scheduling/docs/tooling-report.md#headline-numbers) |
| One worker for the platform | 157 k tokens | [wall clock per phase](../../examples/scheduling/docs/tooling-report.md#wall-clock-per-phase) |
| Five workers in parallel, one per context or part of a context | analytics 12 min (215 k tokens), notification 17 min (288 k), identity 19 min (284 k), scheduling calendars 26 min (352 k), scheduling appointments 32 min (455 k) | [wall clock per phase](../../examples/scheduling/docs/tooling-report.md#wall-clock-per-phase) |
| Two workers for the journeys across contexts | 244 k and 20 k tokens | [wall clock per phase](../../examples/scheduling/docs/tooling-report.md#wall-clock-per-phase) |
| Generator runs | 213 succeeded in 77 s of generator time in all, 27 refused | [tooling report, headline numbers](../../examples/scheduling/docs/tooling-report.md#headline-numbers) |
| What that built | 32 commands and queries, 25 routes, 1 288 unit and adapter tests, 57 end-to-end tests | [tooling report, headline numbers](../../examples/scheduling/docs/tooling-report.md#headline-numbers) |

## Where the tokens go

An agent session re-sends its whole conversation with each request, and every tool result
(a file read, a search output, a test log) stays in that conversation until it is cleared or
compacted. Three costs dominate:

1. **Exploration**: listing directories, searching, opening candidate files to find the one
   that matters.
2. **Reading more than needed**: a 900-line file opened for one method; a test log of ten
   thousand lines read for one failure.
3. **Rework**: code written in the wrong place or the wrong shape, then found by a check or a
   reviewer and rewritten.

Output is the smaller part, and generated boilerplate removes most of it. The levers are
therefore: know where to look without searching, read small things, and be right the first
time.

![Four requests of one session drawn as bars: each carries the instructions, every earlier turn and every tool result still in the conversation, so a 900-line file read at the second request is paid again by the third and the fourth; after a clear, the next task starts small](../assets/diagrams/token-economy-context-growth.svg)

The second cost is the one that grows quietly: a tool result is not paid once, it is paid by
every request that follows until the conversation is cleared or compacted. Reading 40 lines
instead of 900 saves on every later turn of the session, not only on the turn that read them.

## Why structure saves tokens

| Property of a project built with the kit | What the agent no longer does |
|---|---|
| **Predictable paths.** The canonical tree is closed, and a file's role is in its directory and suffix (`*.aggregate.ts`, `*.handler.ts`, `*.repository.ts`) | search for "where is the handler of X": the path is computable from the use case name |
| **One concept per small file** (`naming/one-concept-per-file`, a size ceiling on functions and files) | read a large file to use ten lines of it |
| **Generated boilerplate.** `generate` writes the file, its spec, its builder and its wiring | write, and get subtly wrong, the constructor visibility, the suffix, the registration |
| **`--json` output with `todos`**: the `file:line` of every `TODO(domain)`, with its first words | open the generated files to find what is left to decide |
| **Maps of facts.** `ddd-ts-kit list` gives contexts, aggregates, use cases, events, handlers, permissions; `describe <context>` gives one context as facts (use cases with their permission, routes, events, ports with their adapters, policies, gateways, dependencies), as text: the map an agent reads, `--json` being the same facts for a script (`describe scheduling` of the example is 14.8 KB as text, 32.5 KB as JSON); `status` and `todo` give the next step of the plan, the slices and the markers left as `file:line` | walk the tree to learn what exists and what is left |
| **Path-scoped rules.** `init` writes `.claude/rules/*.md`, each scoped by a `paths` frontmatter, the same rules for Copilot in `.github/instructions/`, scoped by `applyTo`, next to a short `AGENTS.md` that every agent reads | carry the domain rules in context while editing a route, and the reverse |
| **Generated per-context documentation.** `CONTEXT.md` with its generated lists and `## Reference`, `docs/context-map.md` | read the code of a neighbouring context to learn what it publishes |
| **A fix sentence on every violation**, and `explain <rule-id>` | guess at a rule from a failing check |
| **Checks at each write** (the plugin's hook runs the per-file check) | discover a layer violation after the whole feature is written |
| **Fast, local test levels**: domain and application specs run in milliseconds without infrastructure | wait on, and read the output of, a full stack to check one rule |

The same task, walked both ways:

![The same task on two projects: on the left, listing directories, searching, opening candidate files, writing by hand, being refused and rewriting, in six steps with a rework loop; on the right, describe, generate, fill the listed places and check what changed, in four steps](../assets/diagrams/token-economy-search-or-map.svg)

The session start hook of the plugin also reminds which way a change takes, the order of work, the next step of the plan
and a one-line map per context, capped in size, so a new session does not begin by
rediscovering them. When the installed `ddd-ts-kit` is not the version the skills of the plugin
describe, a line says so first, with the move to make. On the [example application](../../examples/scheduling/README.md), with
the CLI installed, a session starts with:

```text
ddd-ts-kit project (DDD, Clean Architecture). The rules are checked: `npx ddd-ts-kit explain <rule-id>`.
Which way: a defect, /ddd-ts-kit:fix; one new behaviour in one context, skill ddd-ts-kit:use-case; several behaviours or acceptance criteria of an owner, /ddd-ts-kit:story; an idea still to agree, /ddd-ts-kit:intent; a new project or area, /ddd-ts-kit:start; several contexts built at once, skill ddd-ts-kit:parallel-work. A /ddd-ts-kit: command is the user's to type.
A change that adds no behaviour (no rule, route, permission, event or table: a rename, a refactor inside a context, a message, a dependency bump) takes no story and no slice row: the change, its tests, `npx ddd-ts-kit check --changed-since <ref>`, one commit; a file is renamed with `git mv`.
Order of work: glossary of the context (CONTEXT.md), `npx ddd-ts-kit generate <kind> ... --json`, fill only the TODO(domain) places it lists, tests, `npx ddd-ts-kit check --changed-since <ref>`, then commit the slice.
Never write by hand a file a generator produces; never edit a generated file (declaration barrels, contracts).
Read `npx ddd-ts-kit list` (text; `--json` for a script) and the CONTEXT.md of one context instead of browsing the tree.
Plan (docs/architecture/plan.md): "done".
Contexts:
analytics [supporting] upstreams: scheduling; glossary: 9 terms; 0 aggregates, 0 commands, 1 queries, 0 published events
identity [supporting] upstreams: none; glossary: 21 terms; 3 aggregates, 7 commands, 0 queries, 6 published events
notification [supporting] upstreams: scheduling, identity; glossary: 16 terms; 2 aggregates, 4 commands, 1 queries, 0 published events
scheduling [core] upstreams: identity; glossary: 65 terms; 4 aggregates, 19 commands, 8 queries, 8 published events
```

Twelve lines, and the agent knows the rules of the house, where the project stands and what each
context holds, before it has opened a single file.

None of this is specific to one agent product: a path convention and a map of facts help any tool
that reads files. The path-scoped rule files and the hook use the Claude Code formats, since
the kit's plugin targets it.

## Habits

**Generate, then fill.** Run the generator with `--json`, open only the locations listed under
`todos`, implement each `TODO(domain)`, replace each `it.todo`. Do not ask an agent to "create
an aggregate": ask it to run the generator and fill the three decisions it lists.

```bash
npx ddd-ts-kit generate command ordering PlaceOrder --permission order.place --grant customer --aggregate Order --json
```

answers, abbreviated and laid out here for reading (the CLI prints it on one line). The directory
every path shares is said once, as `root`, and each path is written from it; a list that holds
nothing is left out, and `dryRun` appears under `--dry-run` only. Each place of `todos` gives the
first words of its `TODO(domain)`, whose whole sentence is in the file at that line; a step on a
line the command changed, written in no file, also gives its whole `text`:

```json
{
  "root": "src/",
  "created": [
    "contexts/ordering/ordering.permissions.ts",
    "contexts/ordering/application/commands/place-order/place-order.command.ts",
    "contexts/ordering/application/commands/place-order/place-order.handler.ts",
    "contexts/ordering/test/unit/place-order.handler.spec.ts",
    "contexts/ordering/application/application.declarations.ts"
  ],
  "updated": [
    "platform/auth/authorization/role.ts",
    "platform/auth/roles/roles.ts",
    "contexts/ordering/ordering.declarations.ts",
    "contexts/ordering/CONTEXT.md"
  ],
  "todos": [
    {
      "file": "contexts/ordering/application/commands/place-order/place-order.command.ts",
      "line": 7,
      "gist": "declare the input of \"place order\" as a constructor with the actor..."
    },
    {
      "file": "contexts/ordering/application/commands/place-order/place-order.handler.ts",
      "line": 12,
      "gist": "\"place order\" changes Orders that exist and refuses until you decide how"
    },
    {
      "file": "contexts/ordering/test/unit/place-order.handler.spec.ts",
      "line": 36,
      "gist": "replace each entry below by a test named after the business behaviour..."
    },
    {
      "file": "platform/auth/roles/roles.ts",
      "line": 15,
      "gist": "check this grant",
      "text": "check this grant: the role customer now holds ordering:order.place."
    }
  ]
}
```

Four `file:line` locations are the whole reading list of the task: the input of the command,
the decision of the handler, the tests to write, the grant of the role to check. The agent
reads those lines and their neighbours, not the four files from the top, and never the files
the generator wired for it.

**Read the map, not the tree.** Start with `npx ddd-ts-kit describe <context>` (or `list` for
the whole project) and the `CONTEXT.md` of the context in hand;
`npx ddd-ts-kit todo <context> --brief` then says what is left to write, as `file:line` and the
first words of each marker. Read a
neighbouring context's `CONTEXT.md` and `published-language/`, never its internals: the rules
forbid depending on them anyway.

```bash
# Instead of: walking the tree and reading what the search returns
ls -R src/contexts/ordering
grep -rn "Handler" src/contexts/ordering

# Write: one call, facts only
npx ddd-ts-kit describe ordering
```

An extract of what it answers, for the context of the first slice above (the kinds it holds none
of print `none`, left out here). The text is the map an agent reads: on the scheduling example,
`describe scheduling` is 14.8 KB as text against 32.5 KB as `--json`, which gives the same facts,
with their files, on one line for a script:

```text
ordering [core]
  purpose: Takes the orders of the customers.
  language: src/contexts/ordering/CONTEXT.md (2 terms)
  aggregates: Order
  permissions: order.place
  use cases:
    command PlaceOrder (order.place)
  ports:
    OrderRepository [repository], by DrizzleOrderRepository
  contracts: openapi/openapi.yaml, docs/integration/event-catalog.md
```

The full answer also lists the glossary, the upstreams and downstreams, the aggregates, the
routes with their guards, responses and error codes, the events published and consumed, the
policies, the jobs and the contracts. `todo --brief` answers one line per marker, its first words
(without `--brief`, its kind and its whole text):

```text
src/contexts/ordering/application/commands/place-order/place-order.handler.ts:12  "place order" changes Orders that exist and refuses until you decide how
src/contexts/ordering/test/unit/place-order.handler.spec.ts:37  applies the business decision to the order
```

**Ask the help of one command.** `npx ddd-ts-kit <command> --help` prints the usage lines and
the notes of that command alone (`--json` gives them as data), and `npx ddd-ts-kit generate <kind> --help --json` one kind as
one object; `npx ddd-ts-kit --help` prints an index, one line per command, about 5 kB. An option a command
does not know is refused with the usage line of that command, or of the kind under `generate`.

**Small, scoped tasks.** One use case in one context per task, then a fresh session. A task
stated as "add the ability to cancel an appointment, in `appointments`, permission
`appointment.cancel`" gives the agent the context, the path and the vocabulary; "improve the
booking flow" makes it scan.

```text
Instead of:
  Improve the booking flow.

Write:
  In appointments, add CancelAppointment: a client cancels one of their appointments,
  permission appointment.cancel, refused when the appointment is already cancelled
  (APPOINTMENT_ALREADY_CANCELLED). Route POST /appointments/:id/cancel.
  Generate, fill the TODO(domain) places, then check --changed-since origin/main.
```

The second brief names the context (one directory), the use case (the file names follow), the
permission, the refusal code and the route: every word of it saves a search.

**One context per agent.** With several agents, each owns one directory and receives the
contract of its upstream, not the upstream's code; see [Parallel work](parallel-work.md).
Remember that each agent carries its own context window: parallelism buys time, not tokens.

**Check narrowly while working.** One run of `verify-slice` per slice instead of three
commands, each with its own output to read: it regenerates, checks the changed files, runs the
tests of one context and lists what to stage. Run `npm run verify` once at the end.

```bash
npx ddd-ts-kit verify-slice ordering --since origin/main   # regenerate, the rules on the changed files, the tests of ordering
npm run verify:affected                                    # after each correction of a review: verify but the end-to-end specs, on the contexts reached
npm run verify                                             # the whole gate, once, before the pull request
```

**Check the design against the trunk, not by searching.** Before building a row whose design
names classes and paths, `npx ddd-ts-kit cited --rows <id> --base origin/main` prints only the
names the trunk removed or refuses, one line each with what replaced them, instead of a search
of the tree for every name the design cites.

**Keep noisy output out of the main conversation.** Run long test suites and log reading in a
subagent, or filter the output before it is read. Ask for failures only: with Vitest 5, the
test runner `init` installs, `--reporter=minimal` prints the failed tests and nothing else.

```bash
npx vitest run src/contexts/ordering --reporter=minimal
```

**Clear between unrelated tasks.** Stale context is paid again on every later turn.

**Keep state in files, not in the conversation.** The plugin's `start` skill records where the
project stands in `docs/architecture/plan.md`, and its `plan-slices` step writes the slices in
`docs/architecture/slices/<code>.md`, so a new session resumes from two short files instead of a long
history, and `npx ddd-ts-kit status` reads both back in a few lines:

```text
Next: 7 use-case - fill the TODO(domain) places of PlaceOrder

Slices (docs/architecture/slices/US1.md): 3, 1 in progress, 1 todo, 1 done
  in progress
    #2 ordering slice "Place order" (owner ordering, depends on 1)
  todo
    #3 ordering slice "Cancel order" (owner ordering, depends on 2)
  by owner
    conductor: 1 done
    ordering: 1 in progress, 1 todo

Remaining
  ordering: 25 TODO(domain), 0 TODO(platform), 11 it.todo, 0 TODO(review)
  outside the contexts: 9 TODO(domain), 6 TODO(platform), 0 it.todo, 0 TODO(review)
```

Whether a story or a milestone can close is one more call, `npx ddd-ts-kit story-check <code>`:
one line when it can, else only the markers of its own, each with its `file:line`, instead of
the whole `todo` list to sort by hand. `--brief` cuts each marker to its first words, as
`todo --brief` does, and says once why a group of markers is the story's.

**Do not paste what a path can say.** Point to `docs/ARCHITECTURE.md` by rule id rather than
quoting it; the skills of the plugin do the same, on purpose.

## Complementary tools

Checked on 2026-10-10 against each project's repository and documentation. Stars and dates
show activity, not quality. Savings are qualitative: no vendor figure below was reproduced
here, and where a project publishes one it is quoted as its own claim.

### Symbol navigation through a language server

A language server answers "where is this defined" and "who references this" from the
compiler's own understanding of the code, in one call, where text search returns every line
that contains the word.

- **A language-server plugin of the agent itself.** Claude Code documents "code intelligence
  plugins": one per language, connecting the agent to a language server through LSP. For
  TypeScript the plugin is `typescript-lsp` and the binary to install is
  `typescript-language-server` (v6.0.2 released 2026-10-09). The agent gains diagnostics after
  each edit and a read-only navigation tool. Stated limits: terminal sessions only (not
  started in cloud sessions), memory use while the server indexes, and possible false
  diagnostics in a monorepo.
- **Serena** (`oraios/serena`, about 30 000 stars, v1.7.0 released 2026-08-09, commits this
  week). An MCP server that gives any MCP-capable agent symbol-level retrieval and editing:
  find a symbol, an overview of a file's symbols, referencing symbols, rename, replace a
  symbol's body. It runs on language servers by default (over 40 languages listed, TypeScript
  included) or on a paid JetBrains plugin. Installed with `uv`; its README asks not to install
  it through a plugin marketplace. Licence: the application is GPL-3.0-or-later, its language
  server library MIT. Stated limits: declaration lookup generally fails for external
  dependencies, find-implementations depends on the language server, and move, inline and
  interactive debugging need the JetBrains backend.

*With this kit:* symbol navigation is most useful across the seams the tree does not make
obvious: who calls a port, which handlers use a value object, where an integration event is
consumed. Inside a context the path convention already answers "where". Choose one of the two,
not both: two language servers on one project double the memory and the startup time.

*Limits:* a language server must index the project before it answers, and it reflects the
state of the files, so it is slower and heavier than a path lookup. The kit compiles with the
native TypeScript 7 and keeps TypeScript 6 for tools that need the compiler's JavaScript API;
which of the two a language server loads, and whether it agrees with your build on every
diagnostic, was not verified here.

### Structural search: ast-grep

`ast-grep/ast-grep` (about 16 000 stars, MIT, 0.50.0 released 2026-10-09). It searches,
lints and rewrites code by syntax tree, built on tree-sitter, with patterns written as code
with placeholders (`$NAME`), and rules in YAML. TypeScript and TSX are supported.

*What it saves:* a question like "every class that extends `AggregateRoot` and has a public
constructor" or "every call of `publish` inside `application/queries`" is one precise query
instead of a text search followed by reading the false positives. It also performs mechanical
rewrites across many files without the agent editing each one.

*Limits:* it matches syntax, not meaning. It has no type information and resolves no import,
so it cannot tell two classes of the same name apart or follow a re-export (its documentation
does not claim otherwise; this is inherent to a tree-sitter based tool). It is still pre-1.0.

*With this kit:* the ESLint plugin already holds the architecture's own structural rules. Use
ast-grep for ad hoc questions and one-off migrations, not to re-implement a rule.

### Text search: ripgrep

`BurntSushi/ripgrep` (about 69 000 stars, MIT or Unlicense, 15.2.0 released 2026-07-15). A
recursive regular-expression search that respects `.gitignore`. It is the baseline: fast, no
index, no setup, and several agents use it underneath their own search tool.

*What it saves:* with this kit, a lot, because the suffixes make globs exact:
`rg -l "appointment.cancel" -g "*.command.ts"`, or `rg --files -g "*.integration-handler.ts"`
to list every consumer. List files (`-l`) before reading matches, and bound the output.

*Limits:* text only: it finds a name in a comment and misses a renamed import.

### Symbol indexes: Universal Ctags and SCIP

- **Universal Ctags** (`universal-ctags/ctags`, about 7 000 stars, GPL-2.0, v6.2.1 released
  2025-10-25, commits this week). It writes a flat index of definitions (name, file, line,
  kind). Cheap to build, language-agnostic, and enough to answer "where is X defined" from a
  file a script can read. *Limits:* definitions only, no references, no types; its TypeScript
  parser is syntactic.
- **SCIP** (`scip-code/scip`, formerly under the `sourcegraph` organisation, Apache-2.0,
  v0.10.0 released 2026-09-03) is a protocol for precise code indexes: definitions and
  references resolved by a real compiler. `scip-typescript` is the indexer for TypeScript
  (v0.4.0 released 2025-10-02, repository active this week). *Limits:* it is an index format
  made for code search platforms; no agent integration was verified here, so using it from an
  agent means a consumer of your own. It reads the project through the TypeScript compiler
  API; whether it runs against the dual TypeScript 6 and 7 setup of a generated project was
  not verified.

*With this kit:* `ddd-ts-kit list` (and `describe <context>`, with `--json` for a tool) is already an index of the architecture's concepts
(aggregates, use cases, events, handlers, permissions). A symbol index complements it for
everything below that level. For most projects a language server covers the need and neither
of these is worth setting up.

### Repository packers: Repomix

`yamadashy/repomix` (about 29 000 stars, MIT, v1.18.1 released 2026-09-21). It packs a
repository, or a selection of it, into one file for a model, with per-file token counts, glob
includes and ignores, a secret check (Secretlint) on by default, and an optional MCP server.
`--compress` keeps signatures and drops bodies using tree-sitter; the project labels it
experimental and states a reduction of about 70% as its own figure.

*What it saves:* it does not reduce what a model reads, it replaces many tool calls by one
document. That fits a one-shot question to a model without tools ("review the published
language of these two contexts"), a handover, or measuring where the tokens of a repository
are (`--token-count-tree`).

*Limits:* for an agent that can already read files on demand, packing a whole repository
usually costs more tokens than it saves: everything is read whether needed or not. Pack one
context, or only `published-language/` and `CONTEXT.md` files, never `src/` whole.

*With this kit:* the closed tree makes selections exact, for example every `CONTEXT.md` and
every `published-language/` folder as a compact brief of the whole system.

### Library documentation retrieval: Context7

`upstash/context7` (about 63 000 stars, MIT for the client and MCP server, released almost
daily; `@upstash/context7-mcp` 4.3.0 on 2026-10-09). It returns version-specific documentation
and examples of a library on request, through an MCP server (`resolve-library-id`,
`query-docs`) or a CLI used by a skill.

*What it saves:* the agent neither guesses an API from training data that predates the
library's current major (several dependencies of this kit changed major recently: Express 5,
Fastify 5, zod 4, Prisma 7) nor fetches and reads whole documentation pages.

*Limits, as the project states them:* the documentation is community-contributed and its
accuracy, completeness and security are not guaranteed; the service is hosted, with its
backend, parser and crawler not open source; an API key is recommended for higher rate
limits. It is a third-party service receiving your queries: treat what it returns as
untrusted input, and check a surprising answer against the library's own documentation.

*With this kit:* the kit's own packages are documented by their READMEs in the repository and
in `node_modules`; read those directly. Use documentation retrieval for the third-party
libraries behind the adapters.

### Semantic (embedding) indexes

Tools that embed the codebase into a vector database and retrieve by similarity exist and are
used; `zilliztech/claude-context` is one (about 12 600 stars, MIT, last commit 2026-07-14, no
tagged release on GitHub). It needs an embedding provider and a Milvus or Zilliz Cloud
database, and reports about 40% token reduction at equivalent retrieval quality as its own
measurement. It was not evaluated here, and it sends code to an embedding service unless a
local model is configured. On a project with a closed tree and role suffixes, similarity
search answers a question the paths mostly answer already; this guide does not recommend it
as a default.

## Decision table

| Problem | Tool | Expected saving | Cost to set up |
|---|---|---|---|
| "What exists in this project?" | `ddd-ts-kit list`, `describe <context>` (`--json` for a script), `CONTEXT.md`, `docs/context-map.md` | high: replaces tree walking | none, generated |
| "Where does this file go, what is it called?" | the canonical tree, `ddd-ts-kit generate` | high: no search, no boilerplate written | none |
| "What is left to write in what was generated?" | `generate --json` (`todos`), `ddd-ts-kit todo [<context>] --brief`, `ddd-ts-kit status` | high: opens only the places to fill | none |
| "Why is this check failing?" | the violation's `fix`, `ddd-ts-kit explain <rule-id>` | medium: no reading of the reference | none |
| "Who calls or implements this symbol?" | a language-server plugin of the agent, or Serena | medium to high on cross-context questions | install a language server and a plugin or an MCP server; memory while indexing |
| "Every place with this code shape", a mechanical rewrite | ast-grep | medium: one query, no false positives to read | one binary; learn the pattern syntax |
| "Every file of this role mentioning X" | ripgrep with suffix globs | medium | usually already installed |
| "Where is X defined?", without a language server | Universal Ctags | low to medium | one binary and a regeneration step |
| A precise cross-reference index for a custom tool | SCIP with `scip-typescript` | unknown here: not verified with an agent | an indexing step and a consumer to write |
| One-shot question to a model without tools; a handover; a token census | Repomix on a selection | medium for those cases, negative for whole-repository packing in an agent | `npx`, no install |
| "What is the current API of this library?" | Context7 | medium: no guessing, no page reading | an MCP server or a skill, an API key recommended; third-party service |
| Long test or log output | a subagent, or a filter before the output is read | medium to high | a few lines of configuration |

Start with the first four rows, which cost nothing. Add a language server next. Add the rest
only for a problem you have observed: every MCP server and every tool also adds its own
definitions and its own failure modes.

## Limits and when not to use it

- **Structure is paid for up front.** The glossary, the closed tree and the generator are a
  cost on a small script; the saving appears with the number of files and of sessions.
- **A map can be stale.** `list` reads the code, so it cannot be; a hand-written section of
  `CONTEXT.md` can. The drift gate covers the generated lists only.
- **Small tasks need a person to slice them.** The habits above move effort from the agent to
  whoever writes the brief.
- **Savings here are not measured.** This guide reports mechanisms and the tools' own claims.
  Measure on your project: most agents report token use per session.
- **Tools change fast.** The versions and dates above are a snapshot of 2026-10-10. Check the
  repository before adopting one, and prefer a tool whose failure leaves the agent able to
  fall back on reading files.
- **More tools is not less cost.** Each server adds startup time, memory and context; a
  language server and a text search cover most needs.

## Sources

- Claude Code documentation, "Manage costs effectively" (reduce token usage: context
  management, code intelligence plugins, hooks, skills, subagents),
  https://code.claude.com/docs/en/costs
- Claude Code documentation, "Code intelligence plugins",
  https://code.claude.com/docs/en/plugins/code-intelligence
- Serena, https://github.com/oraios/serena
- ast-grep, https://ast-grep.github.io/ and https://github.com/ast-grep/ast-grep
- ripgrep, https://github.com/BurntSushi/ripgrep
- Universal Ctags, https://github.com/universal-ctags/ctags
- SCIP, https://github.com/scip-code/scip and https://github.com/sourcegraph/scip-typescript
- Repomix, https://github.com/yamadashy/repomix
- Context7, https://github.com/upstash/context7
- Claude Context, https://github.com/zilliztech/claude-context
- typescript-language-server,
  https://github.com/typescript-language-server/typescript-language-server
- This repository: the [CLI README](../../packages/cli/README.md) (`--json`, `list`, `describe`, `status`, `todo`, the
  generated `AGENTS.md`, `.claude/rules` and `.github/instructions`), the root README (the hook).

## See also

- [Parallel work](parallel-work.md)
- [Commit discipline](commit-discipline.md)
- [Methodology](methodology.md)
- [Static analysis and pipeline](../tools/static-analysis-and-pipeline.md)
- [Clean code](../concepts/clean-code.md)
- [Architecture reference](../ARCHITECTURE.md)
