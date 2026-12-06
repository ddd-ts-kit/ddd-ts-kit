# Changelog

What each version changes for someone who uses the kit. The packages of `packages/` are released
together, under one version; the notes of each [GitHub release](https://github.com/ddd-ts-kit/ddd-ts-kit/releases)
list the pull requests behind it.

## 0.122.0

**`ddd-ts-kit drafts-check` checks the drafts of steps 1 to 4 before the bootstrap, without a project.** Until now `discovery.md`, `contexts.md`, the glossary and the draft context map were held by the yes of the owner alone, and the first tool to judge a plan was `plan-waves`, at step 6. `npx ddd-ts-kit@latest drafts-check` reads those of the four drafts under `docs/architecture/` (or `--dir <path>`) that exist and reports, each with its file, its line and the fix, as errors: a line of the timeline owned by no context of the `Owns` column or by two, a policy whose two lines are owned by two contexts with no row of the context map between them, a rule of `## Rules and examples` without its accepted or its refused example, a term given twice in one section of the glossary, a context the glossary or the map names that `contexts.md` does not hold, a cycle of the map; and as warnings an example still `(proposed)`, a context without its section of the glossary, each open hot spot with their count, a section or a table it cannot read. It reads the forms a French project writes as well (`1 à 4`, `chaque fois que <event>, <command>`, `Aucun` under `## Hot spots`), an inserted line `15b`, every table of a section and no fenced code, and counts in one warning the policies whose command is no cell of the `Command` column. It exits 1 on an error, takes `--json`, and does not check that every word of the timeline is in the glossary. The conductor of `/ddd-ts-kit:start` runs it before the closing question of steps 1 to 4, and `/ddd-ts-kit:bootstrap` before its preview of `init`.

**`ddd-ts-kit prepare-row <id> [--worktree <path>]` runs the generators of a slice row on the branch of its worker, shared files included, before the worker starts.** A worker runs with `--local-only` only the generators that stay in its context, so a row whose commands write shared files (a `--grant`, a policy, a stored read model) used to stop it at its first command, the conductor running the generators on its branch and resuming it. The conductor now runs `prepare-row` once, after `worker-scope`: every `generate` command of the `Start with` cell of the row, in order and without `--local-only`, in the worktree of the worker, committed there in one commit `chore(<context>): prepare row #<id>, <slice>` without a `Slice:` trailer; the worker's own runs of the same commands then write nothing new. Run again, it commits nothing and says nothing is left to generate; a refused command or commit leaves the worktree as it was. It refuses an unknown id, a row of another kind or `done`, a dirty worktree and a cell that is not a list of `generate` commands, and `--json` prints its report as data. It refuses too a worktree that is not the one of the worker of the row (no `.ddd-ts-kit/worker.json`, another context, a row the worker was not briefed on), a command of the cell in another context, and `--force` in the cell. The working migration follows the same rule: the guard of the plugin refuses to a `context-builder` agent `db:generate`, the migration commands of the kit (`drizzle-generate`, `knex-generate`, `prisma-generate`, `typeorm-generate`) and `drizzle-kit generate`, since the migrations and their order are shared (under drizzle-kit, its journal and snapshots too), and the briefing, the `parallel-work` skill and the `context-builder` agent say the same: the worker reports the migration as a blocking need, and the conductor generates it in its worktree (`npm run db:generate working-<what>`, under TypeORM `npm run build && npm run db:generate migrations/working-<what>`) and commits it there. The guard refuses `prepare-row` to a sub-agent ([parallel work](docs/guides/parallel-work.md)).

To move: a briefing, a script or an `AGENTS.md` of your own that has a worker run `db:generate`, a migration command of the kit or `drizzle-kit generate` now meets a refusal of the guard: have the worker report the migration as a blocking need instead, and generate the working migration yourself in its worktree, then commit it there.

**`ddd-ts-kit story-scope` refuses a story code that a branch of origin already uses.** Two people starting `US5` on two machines each numbered rows `US5.01` and met at the merge. `story-scope <story>` now reads the remote branches as the last fetch left them (it fetches nothing: run `git fetch` first, as the story skill does) and refuses, exit code 2 and in a dry run too, a code whose branch `story/<story>`, in any case, origin already has, naming that branch: take the next code free in the plan, or, when the branch is yours, resume it with `--branch story/<story>`. A branch asked with `--branch` that only origin has is now cut from its remote copy instead of the base, with a note: the story resumes the work pushed there. A story whose worktree or local branch exists in the clone resumes as before. `--json` carries the refused branch as `error.remoteBranch`.

**The rows of a story or a milestone live in a file of their own, `docs/architecture/slices/<code>.md`, and `story-check --archive` archives them once the story closes.** One `docs/architecture/slices.md` held the rows of every story, done or not: it grew with each story delivered, every open story edited it, and each merge of the trunk met it. Every command that reads the plan (`status`, `plan-waves`, `worker-scope` and the briefing, `story`, `story-check`, `stories`, `cited`, `acceptance`, `generate acceptance`, `verify-slice`, `verify-merge` and `merge-trunk` with their row by row merge of the slices) now reads `slices.md`, when it is there, and every file of `docs/architecture/slices/` (a translation such as `US5.fr.md` left out) as one plan, an id used twice across the files being refused as it was in one. `story-check <code>` still reads only; `story-check <code> --archive`, once it exits 0, moves `slices/<code>.md` and its translations to `docs/architecture/slices/archive/` with `git mv` (or, for a story whose rows are still in `slices.md`, takes its rows and rule lines out to `archive/<code>.md`, and removes a file left with its title alone), in the working tree for the commit that closes the story, writes each relative link again from its new place, and says so. The skills `ddd-ts-kit:story` (at the close) and `ddd-ts-kit:parallel-work` (the conductor) pass `--archive`. The archive is read only where an id must resolve: the rows a dependency names (done) in `status`, `plan-waves` and `worker-scope`, the ids a new row may not take again, `cited --rows`, `story` and `acceptance` for a closed story, and `verify-merge`, which reads a row moved to the archive as the same row. `status --archived` lists the archived rows too. A row not done in the archive, which a merge carries there when one branch archives a story while the other adds a row to it, is named by `status` (`slices.openInArchive` in `--json`) and stops `verify-merge` and `merge-trunk` (`row-open-in-archive`), with the fix: move it back to an open file, or reopen the story. `status --json` names the files read in `slices.files` (it held `slices.file`), and each row of `landedNotDone` and `citedOnTrunk` names its `file`. The skills `ddd-ts-kit:plan-slices`, `ddd-ts-kit:story`, `ddd-ts-kit:use-case`, `ddd-ts-kit:parallel-work` and `ddd-ts-kit:quality-gate`, the `context-builder` agent and the guides write a new story's rows in its own file. The decision and its measurement: `docs/adr/0012-the-plan-of-a-story-in-a-file-of-its-own.md`.

To move: the rows of each story or milestone move from `docs/architecture/slices.md` to `docs/architecture/slices/<code>.md`, their rule lines with them: `npx ddd-ts-kit apply-moves --since <version left>` makes the move, by the code of each row id (`US5` for `US5.03`), and leaves in `slices.md` what is not a row of a story (notes, other tables, rows without a code), or removes it when only its title is left; `doctor --since` names the first row of each story still there. A project that keeps one file is read as before. The move rewrites neither `slices.fr.md` nor the links to `slices.md#...` in other documents: move the translation and those links by hand. The delivered stories land in open files like the others, and stay there until each gets `npx ddd-ts-kit story-check <code> --archive`. A script that read `slices.file` of `status --json` reads `slices.files`.

## 0.121.0

**The plugin leads an owner who is not a developer: the discovery works in four passes with the owner's examples, the bootstrap takes the proven member of each family unless the team prefers another supported one, and a story has its criteria read back before they are locked.** `discover-domain` closes a timeline, then one accepted and one refused example per rule, then the lifecycles, deadlines and outages, then a read back in prose; it records in the words of the business who sees what, what is kept about persons, who did what, past states, organisations and volumes, and `bootstrap` infers `--authz`, `--privacy`, `--audit`, `--event-sourcing` and `--tenancy` from these answers instead of asking for them by name. `stack-criteria.md` lists, per need, the default and the supported members a team may prefer. `start` records `owner profile: business` and then takes the recommended technical options as provisional decisions. `story` shows the acceptance criteria to the owner, each with an example, before phase 2. The `architecture-reviewer` agent looks for a rule kept on one path only, a projection or a reaction that depends on the order of arrival or fails a replay, and a handler that erases what another one wrote.

**`worker-scope --rows` reads a row the branch of an existing worktree wrote, and the guard tells a worker without a scope which command gives it one.** Run from the checkout of the conductor on a worktree that exists (`--worktree <path>`), `worker-scope` answered `Row #<id> is not in docs/architecture/slices.md` for a row written on the branch of that worktree and not yet on the checkout it ran from; it now reads the slices file of the worktree when the checkout lacks a row asked for that the worktree has, says so in a note, and checks the design of those rows against the base from that worktree too. The refusal of a row no file has names `--worktree <its path>`. In the plugin, the refusal of a write by a `context-builder` in a checkout that holds no scope names the command of the conductor (`npx ddd-ts-kit worker-scope <context> --worktree <path> --rows <ids>`), and a command that moves under the home directory (`cd ~/project/.worktrees/billing && ...`) is read where the shell takes it instead of under the working directory of the session.

**`discover-domain` works the examples out itself and puts them to the owner for a yes or a correction, in its message.** Asked to wait for examples the owner would give, a discovery with an owner who is not a developer filled its table with cells to fill, turned rules as clear as "1 euro a day" into hot spots and did not close. The agent now computes one accepted and one refused example from each rule as it was said, shows them with the read back in the message instead of pointing at the file, and asks only for the outcome it cannot work out, which is where the rule is unclear (the first late day). A rule the owner did not say stays a question. The `architecture-reviewer` agent counts a rule one path skips, and a write an order of arrival or a replay loses, as blocking.

**`ddd-ts-kit verify-merge` names a row id that the merged `docs/architecture/slices.md` gives to two rows.** Two branches that each add a row under the same id both pass `plan-waves`, and until now nothing run at the merge said that the result held the id twice. `verify-merge` reports it as an error of the merge (`row-id-twice` in `--json`, with the `id`), each of the rows on its line of the result with the side it came from, under `row numbers given twice`; `merge-trunk --continue` runs the same check and stops on it before its commit. It is reported when the result carries the id more times than either side did, or on a row of each side, so a merge is not blamed for an id one branch alone already gave twice. No `Lost-Accepted:` trailer accepts it, `--accept-lost` included, and it stands while a later commit keeps the id on two rows, whatever they say, and is listed as renumbered once each row has its own number. The pre-push hook and `verify-slice`, which run `verify-merge --warn`, show it as a warning in this version, like what a merge lost.

**A `boundary-challenger` agent challenges the cut into bounded contexts before the bootstrap.** The boundaries are the most expensive decision of a project and were the only artefact no independent reader saw. Once `contexts.md` is drafted, the `bounded-contexts` skill launches this read-only agent in a fresh context: it writes the strongest competing cut, replays lines of the timeline on both and counts what crosses a boundary, names the warning signs of the draft (a command writing in two contexts, a rule needing a neighbour's data), and returns the entry for `## Rejected cuts` and the questions to put to the owner. It decides nothing.

**The eval suite of the plugin holds the strategic steps too: four cases on the discovery, the bounded contexts, the bootstrap and `start`.** `discovery-asks-business-only` puts a statement of needs from an owner who is not a developer and passes when the session works the examples out from the rules and asks only questions of the business; `contexts-rejected-cut` passes when `contexts.md` argues each boundary and writes a rejected cut; `bootstrap-infers-from-discovery` passes when the `init` command keeps the default member of each family and infers `--authz`, `--privacy` and `--audit` from the discovery; `start-names-skipped-steps` passes when a request to skip the method gets each skipped step named and the choice left to the owner. They share a fixture of drafts (`plugin/evals/lib/tool-library-drafts.sh`), need no shell and no built CLI, and each told the two arms apart in a first run (with the plugin 1.0, without it 0 to 0.5).

**`check --changed-since` and `verify-slice` list apart a finding the base already reported, and it fails nothing.** A warning the trunk already had on a file the change touches (a cycle between modules that touching a declarations file brings back) was printed with the findings of the change, and the reader had to check the trunk to know who caused it. Both commands now judge the project as the branch left the trunk (its tree written under the temporary directory of the system from git, never checked out, and removed afterwards; only when a finding sits on a file the base held) and compare by the fingerprint of the GitLab report: the rule, the file and the message, not the line; a number of the message (a line, a count of lines) is left out of that comparison, and a file the change renamed is followed from its former name. Such a run checks the base in full too, so it takes about twice as long. A finding the base had, at a severity as high, follows under `Already reported before this change, by the base (not counted):`, is left out of the counts and of the exit code, and sits in `before` of `--json` (`check.before` for `verify-slice`); `--format github` gives it as a notice, and `--format gitlab` keeps every finding, GitLab comparing with the report of the base itself. A warning the change raises to an error is the change's.

**`ddd-ts-kit status` names a row still `in progress` or `todo` whose id a commit of the trunk cites in its `Slice:` trailer.** A row could stay open in `docs/architecture/slices.md` after its commit reached the trunk, and nothing said so unless a worker's branch had landed it. `status` now prints `#M1.02 is in progress while the trunk cites it in 3f9c2a1 "feat(billing): cancel an invoice": set it done in docs/architecture/slices.md, or say why it is not`, with the newest commit that cites the row, and `--json` gives these rows in `slices.citedOnTrunk`, each `{ id, status, commit, subject }`. The trailer is read as the kit writes it, on the commit that closes its row (the commit command `verify-slice` prints). The trunk is the base the checkout records (`.ddd-ts-kit/worker.json`, else `.ddd-ts-kit/story.json`), else origin/HEAD, else origin/main, else the local main or master; its history is read from the commit that added the slices file to it, with two `git log`, only when a row is not done. A commit only on the current branch is not counted, a row that `landedNotDone` already names is not named twice, and a project outside git or without a commit gets no such line. The skill `ddd-ts-kit:parallel-work` says so at the step that marks the merged rows done.

## 0.120.1

**The guard of the plugin counts what an upgrade reads before it writes among the commands that write nothing.** `ddd-ts-kit doctor` (with `--since` or `--strict`), `init --diff`, `init --dry-run`, `apply-moves --dry-run` and `kernel-entries --dry-run` run from the checkout of the conductor like `check`, `lint` or `affected`: a builder that works in its worktree was told to move there first, for commands that create nothing. Without the option that keeps them from writing, `init`, `apply-moves` and `kernel-entries` are held to the worktree as before.

## 0.120.0

**The `architecture-reviewer` and the `story-verifier` agents write their report as they go, and the reviewer has 50 turns.** A targeted review of nine points reached the 30 turns of the reviewer and returned no report: its definition kept the last five turns for the output, and an agent cannot count its turns. Both definitions now tell the agent to open each message, after a point or a file reviewed (a step or a route for the verifier), with the output as it stands: the verdict so far, every finding confirmed, what is left to review. A run that ends early ends on what it established, and the output names each point and file not reviewed. The reviewer takes the points of a request in the order given, sends independent reads in one message, and its limit goes from 30 to 50 turns.

**The guard lets a conductor end its turn while a `context-builder` it launched still works in its checkout.** The `Stop` hook refused the end of the turn on the architecture errors left in the tree, even when a builder the session had launched was at work on those very files: the conductor could neither fix them nor end its turn to wait for the notification of its worker. The guard now keeps, in the state of each run of a builder, the session that launched it, the time of its last counted call and its stop. While one of them was seen within three minutes and has not stopped since, in the checkout of the session or in no worktree of its own, the turn ends and the guard says why (`N architecture error(s) remain while M context-builder(s) of this session still work here`); once none works, ending is refused as before. Three minutes is the bound `worker-scope --resume` already reads a record with: a builder that ended at its turn limit, which runs no hook, stops counting after it. A builder in its own worktree never lifts the refusal in the checkout of the conductor, and neither does the builder of another session.

**A `ConcurrencyError` says in its `reason` which concurrent write was lost, hence what can run again.** `stale-write`: a write guarded by what was read (the version of an aggregate, of a stream, of a process, a checkpoint, the stamp of a row of a read model) changed nothing, the database refused no statement, the unit of work is alive and the work can load, decide and save again inside it. `transaction-given-up`: the database gave the transaction up, nothing of it can commit, and only a new unit of work runs the work again. A handler of the domain or of the application reads the fact on the `ConcurrencyError` of `@ddd-ts-kit/kernel`, without the class of the infrastructure and without guessing from the `cause`; the type is `ConcurrencyReason`. The code (`CONCURRENCY_CONFLICT`), the 409 over HTTP and the JSON of the error are what they were; a structured log that spreads the error writes `reason` beside `code`. Every place of the kit that raises one says it: `optimisticUpdate`, hence `saveAggregate` and `saveTenantAggregate` of Drizzle, Knex, Prisma and TypeORM and `InMemoryRepository`, the four process stores and the one in memory, the checkpoint stores, `writeIfNewer` and `ReadModelKeyHeldElsewhereError`, the event store in memory and the check of the PostgreSQL one say `stale-write`; `TransactionConflictError` always says `transaction-given-up`, and so does an append the PostgreSQL event store was refused by the database for a concurrent one (a duplicate version, a serialization failure, a deadlock), which now carries the error of the driver as its `cause`: inside a transaction, PostgreSQL lets nothing follow a refused statement. `repositoryContract`, `eventStoreContract` (its checkpoints included) and `processStoreContract` of `@ddd-ts-kit/testing` hold a write refused at a stale version to the reason `stale-write`, so every adapter is proven to say it. The replay of a `stale-write` inside its unit of work is proven on a real PostgreSQL for the four ORM, at READ COMMITTED: the same transaction loads again, sees what the other one committed and saves. At REPEATABLE READ or SERIALIZABLE there is nothing to replay: PostgreSQL itself refuses the first save of a row another transaction changed since the snapshot (`40001`, Prisma `P2034`), that save raises the error of the driver and the unit of work ends as a `transaction-given-up`. The persistence skill of the plugin names the two reasons. See [Persistence](docs/tools/persistence.md).

To move: `new ConcurrencyError(id)` becomes `new ConcurrencyError(id, 'stale-write')`, and `new ConcurrencyError(id, { cause })` becomes `new ConcurrencyError(id, 'stale-write', { cause })`, or `'transaction-given-up'` when the adapter raises it for a statement its database refused inside a transaction; a class that extends `ConcurrencyError` passes the reason to `super` the same way. A store of your own that answers a stale version with another error carrying the code `CONCURRENCY_CONFLICT` gives it a `reason` of `'stale-write'` to keep passing the three contracts. A guard that told the two cases apart with `failure.cause === undefined` or `instanceof TransactionConflictError` reads `failure.reason === 'stale-write'`.

**`ddd-ts-kit doctor --since <version>` lists the moves an upgrade left in the files of the project.** An upgrade across several versions meant reading every section of `CHANGELOG.md` between the two, hundreds of long lines of which a few concern one project. Given the version the project leaves (`npx ddd-ts-kit doctor --since 0.114.1`), `doctor` now looks in the sources, the test configs, the migrations, the scripts and the pipelines for the former form of each move it knows, and prints only those it finds: `move <name>`, `no longer compiles` when the compiler names the place too or `left to do` when nothing else tells the project, the version that asks it, what to write as its `To move:` line says it, and each place as `file:line` (the first eight in the text, all of them under `places` of `--json`, which also carries `version` on the finding and `since` beside `findings`). `--strict` exits 1 while a move is left. It knows nineteen moves of 0.115.0, of 0.116.0 and of this version, those a pattern finds exactly, read in the code with comments and strings blanked: the event class that hands nothing to `NamedDomainEvent`, `pullEvents()`, a version written into an aggregate, a `UnitOfWork` on `withinUnitOfWork`, `stampUpdate` with a stamp, `storedStampOf`, `HELD_FOR_ORDER`, `eventBusFailures` and `failures: 'as-thrown'`, a value object whose props hold a `Map`, a `Set` or `unknown`, the tenant options of `RoleBasedAuthorizer`, a project of `shared-table` with no `TenantBoundAuthorizer`, a test config without the setup file of the kit, migrations that create `background_jobs` and never name `claims` when the queue is the database, the former words of `startFrom`, `ids` given to `EventSerializer`, `rollsBack`, the former options of the contract suites, `verify-merge --base` in a script or a pipeline, and a `ConcurrencyError` of the kit built, or reached through `super`, without its reason. The names taken from the root of the kernel are still counted with or without the option, by the dry run of `kernel-entries`. The list is not the changelog: a move no pattern finds exactly (a behaviour a spec relied on, a migration of data, a port a class of your own implements) is in `node_modules/ddd-ts-kit/CHANGELOG.md` alone, and the output says so each time, with the number of moves it looks for. Without `--since`, `doctor` prints what it printed; the fix of a package at another version now names the option.

**The scheduling example makes the two moves of 0.115.0 that `ddd-ts-kit doctor --since 0.114.1` found in it.** Its three Vitest configs list the setup file of the kit (`setupFiles: ['@ddd-ts-kit/testing/setup/vitest']`), so the sequences of its builders and the data generator start again before each test; one spec that only passed while they did not, an appointment built with the id the handler was about to give, names its appointment. Its authorizer of roles and relationships is bound to the networks of the actor where `authorization.ts` binds it, `new TenantBoundAuthorizer({ model, rowsConfinedBy: 'stores' })`, as `init --tenancy shared-table` writes it: the edge already refused a caller outside the network of a request and the stores already confined every row, and a list is now also refused to who does not belong to the network of the work. A spec of the CLI holds every example of `examples/` to no move left.

**`assertContent(bytes, limits)` of `@ddd-ts-kit/kernel/application` checks a content a use case already holds in memory.** It refuses a content larger than `maxBytes` (`FILE_TOO_LARGE`) and one whose first bytes do not prove the media type it declares, among the accepted ones (`UNSUPPORTED_MEDIA_TYPE`), then answers the content: `assertContent(bytes, { maxBytes: 1_000_000, expected: { mediaType: 'application/pdf', accepted: ['application/pdf'] } })`. Until now only `FileInspection` of `@ddd-ts-kit/kernel/files` made those two checks, on a stream, from an entry the application layer cannot import (`layer/application-inward`), so a handler that held bytes had to write the ceiling and the proof again with `acceptsMediaType` and `contentMatches`. The rule is written once in the application entry of the kernel: `FileInspection` stays in `/files`, since it is a Node stream that also counts and hashes what passes, and applies the same two refusals as the content streams. Nothing changes for a connector, for `FileStaging` or for an upload route.

**`EventStamp`, `isNewer`, `isTenantId` and `ERASED_PERSONAL_DATA` are exported by the root of `@ddd-ts-kit/kernel`, no longer by `@ddd-ts-kit/kernel/application`.** A domain decides on each of them: an aggregate or a value object keeps the stamp of the last fact it heard and refuses an older one (`isNewer`), a value object reads a tenant id out of an address or a token with the one grammar of the kit (`isTenantId`), a domain service pseudonymises a value or recognises the text that stands for an erased one (`ERASED_PERSONAL_DATA`). All four are pure, they read no port and nothing of the application, so `domain/` now imports them from the root, which `layer/domain-purity` opens; a name still lives in one entry, and the application entry no longer exports them. `EventStamp` is declared as a `type`, no longer as an `interface`, so that the props of a value object can hold it, as they hold a `StoredFile`: `class LastHeard extends ValueObject<{ readonly status: string; readonly stamp: EventStamp }>` compiles. Its fields and the order `isNewer` gives are unchanged, and so are `stampOf` and `sameStamp`, which stay in the application entry.

To move: run `npx ddd-ts-kit kernel-entries`, which rewrites `import { isNewer, isTenantId, ERASED_PERSONAL_DATA, type EventStamp } from '@ddd-ts-kit/kernel/application'` to the root and leaves the other names of the statement where they are. A declaration that merged into the interface (`interface EventStamp { ... }` under `declare module`) no longer compiles: declare a type of your own that holds the stamp.

**The packages that hand `ConcurrencyError` over hand its `ConcurrencyReason` type too, and `ddd-ts-kit cited` reads a generator.** `@ddd-ts-kit/drizzle/postgres`, `@ddd-ts-kit/knex`, `@ddd-ts-kit/prisma`, `@ddd-ts-kit/typeorm` and `@ddd-ts-kit/testing` export the type `ConcurrencyReason` beside `CONCURRENCY_CONFLICT` and `ConcurrencyError`, so an adapter that imports the error from its persistence package types the reason from the same place. A PascalCase name declared as a generator (`function* Name`, `function *Name`) is a declaration for the two indexes of `ddd-ts-kit cited`, as `function Name` already was: a document that names it is no longer told the name is declared nowhere.

**The CI of the kit and the project `init` writes run on Node 26, the newest LTS.** Node 22 stays the oldest supported line and `engines.node` stays `>=22.12.0`. The `Dockerfile` of `init` builds and runs on `node:26-slim`, the setup action of the GitHub pipeline defaults to Node 26, and the GitLab pipeline and its `claude-review` job run on `node:26-bookworm` images. In the CI of the kit, the unit specs with their coverage floors and the trunk's alias run use Node 26, the oldest line stays on Node 22, and the night and the pull request of a release add Node 24 to the alias matrix on GitHub. A project generated with `--broker kafka` asks for `@confluentinc/kafka-javascript` `^1.11.1`, the first release of the client with a prebuilt binary for Node 26; the range `@ddd-ts-kit/kafka` accepts is unchanged (`>=1.11.0 <2`).

To move: on a project already generated, `init --force` rewrites the `Dockerfile` (its three stages move from `node:24-slim` to `node:26-slim`) and `.github/actions/setup/action.yml` (the `default` of `node-version`, from `'24'` to `'26'`): `npx ddd-ts-kit init --diff` shows both before anything is written. The pipeline definitions stay the team's, `init --force` leaves them: `npx ddd-ts-kit init --diff --kept` shows what to take by hand in `.gitlab-ci.yml`, `NODE_IMAGE` and the `image` of the install and `mutation_changed` jobs, from `node:24-bookworm-slim` and `node:24-bookworm` to the `26` ones, and the `image` of `.gitlab/claude-review.gitlab-ci.yml`. A project on Kafka raises `@confluentinc/kafka-javascript` to `^1.11.1` before it moves to Node 26: on 1.11.0 the install finds no binary there and builds librdkafka from sources.

**`ddd-ts-kit apply-moves --since <version>` makes the upgrade moves whose new form is certain, and names the places it leaves.** `doctor --since` listed the moves an upgrade left in the files of a project; each one was still made by hand, file after file. The table `doctor` reads now carries, beside the pattern that finds a move, the rewrite that makes it where one target is certain, and `npx ddd-ts-kit apply-moves --since 0.114.1` runs those rewrites under the source root, `test/` and `scripts/`, in the code with comments, strings and templates blanked. Three moves of 0.115.0 carry one. An event class that extends `NamedDomainEvent(...)` loses `readonly` before `aggregateId: string` and `occurredAt: Date` and hands them to `super`, and a constructor of those two alone is deleted. `pullEvents()` becomes `return withoutRecordedEvents(built)` where a builder discarded the events then returned the aggregate, `expect(recordedBy(order))` in a spec where leaving the events on the aggregate changes nothing (the aggregate is declared in the block of the assertion, which reads its events once, and only assertions that await nothing follow), and `takeRecordedEvents(aggregate)` in a file of `infrastructure/` or of the platform. `const loaded = Invoice.rehydrate(...); loaded.version = row.version; return loaded;` becomes `return loadedAt(Invoice.rehydrate(...), row.version);`, or, in the mapper the generators wrote, the object is wrapped in `aggregateMapper({ .. })` and `toDomain` returns the aggregate. The import each rewrite needs joins the import of its entry the file already holds. A form the command would have to guess stays as it is: `aggregate?.pullEvents()`, a statement that discards the events without returning the aggregate, a spec that reads the events twice or goes on acting, an id of an event that is no `string`, a version that is computed. Those places, and the moves the table knows no rewrite for, are listed under `Left to you:` with `file:line` and what the move asks; `doctor --since` then reports those places and no other, and a second run rewrites nothing. `--dry-run` writes nothing, `--json` gives `{ dryRun, since, rewritten, left, manual }`, and a `--since` that is not a version is refused with exit code 2. `doctor --since` says of each move how many of its places the command makes (`apply-moves makes 2 of them`, `rewritable` under `--json`) and gives the command in a `fix:` line; it also looks for the former constructor of an event inside the classes that extend `NamedDomainEvent(...)` alone, so a command or an error of the same file, whose `super()` is right, is no longer a place. The quality-gate skill names the command.

**`repositoryContract` holds a repository to the promise of the reason `stale-write`: the unit of work whose save was refused goes on.** Give it `createRepositoryInUnitOfWork`, which answers `{ unitOfWork, repository, elsewhere, whereItRuns?(), close?() }` (`RepositoryInUnitOfWork` of `@ddd-ts-kit/testing/contracts`): the repository bound to a unit of work, and the same storage as somebody else reaches it, outside the unit of work and on a connection of its own. Inside one `run`, the suite loads an aggregate, lets `elsewhere` change it and commit, and checks that the save of the stale copy is refused with the code `CONCURRENCY_CONFLICT` and the reason `stale-write`, that a fresh load in the same run sees the other write, that its save is accepted, and that both changes are stored once the run has ended. With `whereItRuns` (`txid_current()` and `pg_backend_pid()` on PostgreSQL) it also checks that the accepted save ran where the run began. The option is optional: a spec that calls the contract today runs the same cases as before. Give it where the storage serves several connections, a real server and not PGlite; without `mutate` the cases stay pending. The repositories of `@ddd-ts-kit/drizzle`, `@ddd-ts-kit/knex`, `@ddd-ts-kit/prisma` and `@ddd-ts-kit/typeorm` pass it on a real PostgreSQL, and `InMemoryRepository` passes it with `InMemoryUnitOfWork` ([Persistence](docs/tools/persistence.md#optimistic-concurrency-and-one-contract-for-the-fake-and-the-adapter)).

**`ddd-ts-kit init --diff` shows what `init --force` would write today, file by file and line by line, and writes nothing.** After an upgrade, a team reads what the new version changes in the files `init` owns before it takes them, where it had to generate a project aside and compare by hand: `init --force --dry-run` names the files and shows no line. The output is a unified diff as `git diff` writes it (`diff --git`, `--- a/<path>`, `+++ b/<path>`, three lines of context), one per file that would change, a file that would be created or removed set against `/dev/null`, then one line that counts the files it would change, create, remove and leave, and the notes of the run; `git apply` and `patch -p1` read it as it is, so `npx ddd-ts-kit init --diff > init.diff && git apply init.diff` writes what `init --force` writes, and `git apply --include=<path>` takes one file. It is computed from the plan `--force` carries out, with the recorded stack and the flags given, and read against the disk instead of written: a file `--force` merges is shown as merged (`package.json` with the scripts and the dependencies of the team, the config with its contexts and its other keys, `.gitignore` and `.dockerignore` with the lines they would gain, a file of the platform with its regions and its wiring), and the files of the team (`README.md`, `src/main.ts`, the pipeline), which `--force` leaves, are listed in a note and in no diff. `init --diff --kept` adds them in a section of its own, under a heading that says nothing writes them: each one set against what a project generated today holds in it, from the same plan, to take by hand where a version moved an image or an action of the pipeline; the journal of the Drizzle migrations and the tables the tests keep, which a project fills, are compared with nothing and a note says so. The note of `init --force` on the files it kept names it in place of a run of `init` in an empty folder. `--diff` alone is enough: it implies `--force` and `--dry-run`, takes no lock, creates no directory, and does not refuse a file that differs from the last commit, since it replaces none. Where no project is initialised yet, every file is shown as created and a note says what `init` without `--force` keeps. `--json` gives the same facts as data: `files`, each with its `file`, its `status` (`changed`, `created`, `deleted`) and its `hunks`, and `unchanged`, the number of files that would stay, with `--kept` the files of the team under `keptFiles` and `keptUnchanged`. The exit code does not depend on the diff: 0, or 3 as for `--dry-run` while a file could not be written where the command runs. The guide of an upgrade ([docs/versioning.md](docs/versioning.md), [docs/guides/commands.md](docs/guides/commands.md)) and the `quality-gate` skill name it.

## 0.119.0

**Two test runs of one project at the same time no longer fail on the cache of `decorators()`.** The Vitest plugin of `@ddd-ts-kit/testing` compiles a file that holds a standard decorator once per content and moves the result into its cache. When two runs started together on an empty cache, as two end-to-end runs sharing one server do, both compiled the same file and the second move failed with `ENOTEMPTY: directory not empty, rename ...ddd-ts-kit-decorators/...`, which failed the test file. The run that arrives second now keeps the entry the first one moved in, the same output, and answers what it compiled.

**The rule table of the `@ddd-ts-kit/eslint-plugin` README says of each rule the sentence `ddd-ts-kit rules`, `explain` and the ESLint rule say.** The table was a third set of texts, written by hand, and had drifted from the other two: a row now holds the description of its rule word for word, with paths and names set as code, and a spec of the plugin fails on a row that differs. A rule that `eslint --fix` corrects is marked `fixable` in the last column, held against the rule as well. The French table is translated from the same sentences. The three rows the plugin delegates (`clean/blank-lines`, `clean/braces`, `clean/formatted`) keep their own summary. The sentences of `layer/domain-purity` and `layer/application-inward` now say that an allowed package of the kit does not allow its entries for an outer layer, in `ddd-ts-kit rules`, `ddd-ts-kit explain` and the ESLint rule alike.

**`ddd-ts-kit cited` reads the code of a ref as it reads the working tree: the same sources, whole, with comments and strings blanked.** Against a ref (`cited --base <ref>`, `worker-scope`) a name was counted present when a line of any file under the source root wrote a declaring word before it: `// class Ghost` in a comment, `'class Ghost'` in a string or a template, a line of a Markdown file or of a `.d.ts`. The working tree never read those, so the same code gave two answers. A ref now gives the sources the checker reads (`.ts`, `.mts`, `.cts`, no declaration file), each one whole and scanned as on disk, and both sides declare the same names. Since a source is read whole on both sides, a type alias whose `=` or `<` opens the next line is declared too, which neither side read. A ref costs more to read: on the repository of the kit, 7384 sources and 17 MB, 0.57 s where the matched lines took 0.12 s. A name only a text wrote is no longer present at a ref: `cited` reports it removed, close to a newer name, or counts it planned, as its history says.

**`ddd-ts-kit cited` no longer reads a declaration where a declaring word declares nothing.** The `const` modifier of a type parameter made the parameter a name of the project (`function pick<const T>`, `class Box<A, const T>`, a method or an arrow function alike), and so did, in a source written without semicolons, a line that ends with `as const` or with a property named `class`, `enum`, `function`, `interface`, `type` or `const` (`schema.enum`) before a line that opens with a PascalCase name. None of them declares a name now, in the working tree or at a ref.

**`KitCodes` and `KitCode` are exported by `@ddd-ts-kit/kernel/application`, no longer by the root of the kernel.** The list names the codes of every refusal the packages of the kit raise, those of the transport (`UNAUTHORIZED`, `NOT_ACCEPTABLE`, `UNSUPPORTED_MEDIA_TYPE`, `PRECONDITION_REQUIRED`), of resilience (`TIMEOUT`, `CIRCUIT_OPEN`, `BULKHEAD_FULL`), of access and of files beside those of the domain, and its readers are routes, guards and tests: no domain file reads it. The root of the kernel, which is the domain, no longer holds it; each error of the domain keeps its own `code` (`NotFoundError`, `ConflictError`, `InvariantViolation`, `ConcurrencyError` with `CONCURRENCY_CONFLICT`, `PreconditionFailedError` with `PRECONDITION_FAILED`, `TransitionError`), and the codes are unchanged. The generators write the new import: a function route takes the list in the import of its bus (`import { KitCodes, type QueryBus } from '@ddd-ts-kit/kernel/application'`), a route group, a guard and a spec in an import of their own, and `ddd-ts-kit controllers` reads it there.

To move: run `npx ddd-ts-kit kernel-entries`, which rewrites `import { KitCodes } from '@ddd-ts-kit/kernel'` and `import type { KitCode } from '@ddd-ts-kit/kernel'` to the application entry and leaves the other names of the statement at the root. A file under `domain/` that named `KitCodes` cannot import the application entry (`layer/domain-purity`): write the code its error carries, or compare with the error class.

**The READMEs and the rule pages name the entry of the kernel a name is imported from.** Since 0.117.0 the root of `@ddd-ts-kit/kernel` exports the domain alone, and some sentences still sent a reader to it for a port or a declaration. The pages of `@ddd-ts-kit/auth`, `@ddd-ts-kit/audit`, `@ddd-ts-kit/di`, `@ddd-ts-kit/events` and `@ddd-ts-kit/scheduling`, five rule pages of `@ddd-ts-kit/eslint-plugin` (`authz-in-application`, `context-extractable`, `domain-events-transactional-before-commit`, `event-sourcing-projection-never-appends`, `event-sourcing-store-behind-repository`), `docs/ARCHITECTURE.md` and `docs/proposals/read-side.md` now say `@ddd-ts-kit/kernel/application`, `/declarations`, `/infrastructure` or `/event-sourcing` where they named the root. No rule and no export changes.

The fix and explain sentences of the checker and of `@ddd-ts-kit/eslint-plugin` name the entry too: `layer/application-inward` and `layer/domain-purity` on an outside concern (`Cache`, `JobScheduler`, `FileStorage`, `ErrorReporter`), `events/outbox-required`, `files/port-not-connector`, `persistence/no-file-content`, `search/store-from-platform`, `standard/no-parallel-interface`, `event-sourcing/store-behind-repository`, `event-sourcing/projection-never-appends` and `nest/no-parallel-pipeline` on the logger of Nest now say `@ddd-ts-kit/kernel/application` or `/event-sourcing`. No rule reports more or less than before.

`ddd-ts-kit generate` does the same in what it prints: the refusal of a read model whose port is not a `ReadModelStore`, the note of `--personal` on `personalFields` and the note of an event-sourced aggregate on `EventSourcedRepository`. The error of the kernel on a unit of work that opens no scope for the domain events names `unitOfWorkOver` of `@ddd-ts-kit/kernel/infrastructure`.

## 0.118.0

**`ddd-ts-kit cited` counts a name present when the project declares it, whatever the form of an import (#945).** A name imported as an inline type, `import { type Clock } from '...'`, was read as declared by the file that imports it, so the same name was present under that form and planned under `import type { Clock }`. An import or an export of a name declares nothing now: a specifier `type Name` on one line or several, an alias, `export { type Name } from`, `import type Name from` and `import type Name = require(...)` are read alike. The working tree and a ref are read by one function, and a type alias is read where `=` or `<` follows its name on the same line. Only the counts of `Also cited: N present, M planned` move, for a design that cites a name of a package; `story-check` still holds a cited name to what the code declares or imports.

**`ddd-ts-kit doctor` says when a project still takes from the root of `@ddd-ts-kit/kernel` a name the root no longer exports.** Since 0.117.0 the root exports the domain alone, and a project written before does not compile until `ddd-ts-kit kernel-entries` moved its imports; nothing but the release notes said so. `doctor` now runs that command as a dry run on the sources (the source root, `test/`, `scripts/`) and prints one line, `import @ddd-ts-kit/kernel: from the root`, with the number of files to rewrite and the command as its fix; `--json` holds it as a finding of area `import`, and `--strict` exits 1 on it. A project that takes each name from its entry gets no line.

**The quality gate skill tells an agent what to do when an upgrade leaves a name missing at the root of `@ddd-ts-kit/kernel`.** After an upgrade to 0.117.0 or later the type-check reports each port, command, query or adapter a project still imports from the root, and nothing an agent reads named the command that moves them. The skill `ddd-ts-kit:quality-gate` now says, next to the type-check, that the name is in an entry and that `npx ddd-ts-kit kernel-entries` rewrites every import, with `npx ddd-ts-kit doctor` to count what is left; `kernel-entries` is in the tools the skill allows. Three pages that still named the root for a name of another entry are corrected: the scheduled jobs concept, the file storage tool page, and the README `init` writes (the ports of the kernel and `personalFields` come from `@ddd-ts-kit/kernel/application`).

**`UniqueViolationError` and `TransactionConflictError` leave the root of `@ddd-ts-kit/kernel` for `@ddd-ts-kit/kernel/infrastructure`.** Both say what a database answered (a unique constraint refused a row; a deadlock or a serialization failure gave a transaction up), and only the persistence adapters raise them: `optimisticUpdate` and `unitOfWorkOver` of the kernel, `insertIgnoringConflict` of Knex and TypeORM, `rowsCreated` of Prisma. They sit beside `TransactionTimeoutError`, which was there already. Their parents stay in the domain, at the root: `ConflictError` (code `CONFLICT`) and `ConcurrencyError` (code `CONCURRENCY_CONFLICT`). Nothing changes in what is raised, in the codes or in the HTTP answers. Since the layer rules read the entry of an import, a file of `domain/` or `application/` no longer names either class: a handler that answers a taken value with a refusal of its own (`EMAIL_TAKEN`) catches the `ConflictError` of the save, and a retry reads `ConcurrencyError`. See [Persistence](docs/tools/persistence.md).

To move: run `ddd-ts-kit kernel-entries`, which takes the two names from `@ddd-ts-kit/kernel/infrastructure` in every file that imported them from the root. Then `ddd-ts-kit check`: where `layer/domain-purity` or `layer/application-inward` reports the new import in `domain/` or `application/`, catch `ConflictError` in place of `UniqueViolationError` and `ConcurrencyError` in place of `TransactionConflictError`, both still at the root.

**The generated dependency-cruiser configuration refuses the outer entries of the packages of the kit to `domain/` and `application/`.** `.dependency-cruiser.cjs` let every file of an allowed package through, so a domain file that imported `@ddd-ts-kit/kernel/infrastructure`, or a handler that imported `@ddd-ts-kit/kernel/testing` or `@ddd-ts-kit/auth/jwt`, passed `npm run depcruise` while `ddd-ts-kit check` and ESLint refused it. Two rules are added, under the names `layer-domain-purity` and `layer-application-inward`: the domain imports the kernel by its root alone, never `@ddd-ts-kit/kernel/declarations`, and neither layer imports an entry for an outer layer (`@ddd-ts-kit/kernel/application` in `domain/`, `/infrastructure`, `/event-sourcing`, `/files`, `/read-model`, `/testing`, `@ddd-ts-kit/auth/jwt`, `/passport`, `/rebac`, `/di`, `/testing`) unless `domainAllowedPackages` or `applicationAllowedPackages` names that entry itself. The entries are read from the table of `@ddd-ts-kit/architecture` the two other analyzers read (`outerEntries`), and the standalone `pipeline/depcruise-config.mjs` holds the same rules.

To move: run `npx ddd-ts-kit depcruise-config --write` and commit `.dependency-cruiser.cjs`: `depcruise-config --check`, the first step of `npm run depcruise`, reports the file as stale until then. An import the new rules report was already reported by `ddd-ts-kit check`.

**The ESLint rule `layer-domain-purity` refuses `@ddd-ts-kit/kernel/declarations` in a domain file in the explicit style too.** `ddd-ts-kit check` already reported the import in both styles, and `@ddd-ts-kit/eslint-plugin` only in the declared style: a project wired by hand could import a decorator or a `Token` of the declarations in `domain/` and pass ESLint while the checker refused it. Both analyzers now give the same verdict on every entry of `@ddd-ts-kit/kernel` and `@ddd-ts-kit/auth`, from both inner layers, in both styles, and `docs/ARCHITECTURE.md` names the entry in the row of `layer/domain-purity`: a declaration is wiring, and the domain declares nothing, whatever `domainAllowedPackages` names.

To move: a file under `domain/` of a project in the explicit style that imports `@ddd-ts-kit/kernel/declarations` is now reported by ESLint, as it was by `ddd-ts-kit check`: move the declaration to the class of `application/` or `infrastructure/` that plays the role.

**A rule says the same sentence in `ddd-ts-kit rules`, in `ddd-ts-kit explain` and in the ESLint rule.** Of the 75 rule ids `@ddd-ts-kit/eslint-plugin` holds, 51 carried two different one-line descriptions, one in the checker of `ddd-ts-kit` and one in the `meta.docs.description` of the ESLint rule. Both now read one table of `@ddd-ts-kit/architecture` (`RULE_DESCRIPTIONS`), written in the words of `docs/ARCHITECTURE.md` section 3: where the two texts differed, the one that stated the rule most exactly was kept, and the document where neither matched it (`clean/stepdown` names the protected members, `clean/no-escape-hatch` names the type assertion with `any`, the non-null assertion and `@ts-ignore`, `governance/recorded-deviation` names the control plane of the tenants). The sentence states the rule, not the part of it one analyzer reads. `clean-function-ceiling`, the ESLint rule that holds the 100-line ceiling of `clean/function-size` under a name of its own, keeps its own sentence. No rule judges anything differently.

## 0.117.0

**`@ddd-ts-kit/kernel` has one entry per layer and per topic of infrastructure, and its domain entry imports no Node built-in.** Beside `@ddd-ts-kit/kernel/declarations` and `@ddd-ts-kit/kernel/testing`, the kernel now publishes `@ddd-ts-kit/kernel/application` (the ports, `Command` and `Query`, the actor, the session, the execution context, pagination, criteria, jobs, tenancy, personal data), `@ddd-ts-kit/kernel/infrastructure` (the single-process adapters, the unit of work, the domain events on save, the persistence helpers), `@ddd-ts-kit/kernel/event-sourcing` (the event stores and what backs them), `@ddd-ts-kit/kernel/files` (the storage connectors and the staging) and `@ddd-ts-kit/kernel/read-model` (the read model stores and their rebuild). A name lives in exactly one entry. The files behind the root that hold the tactical patterns of the domain (`AggregateRoot`, `Entity`, `ValueObject`, `DomainEvent`, `EventSourcedAggregate`, the errors and refusals, `Result`, `StateMachine`, `Repository`, `StoredFile`) import no `node:*` module, no package and no file of another entry, and the application entry loads no Node built-in either: a spec of the kernel holds both. `ddd-ts-kit init` and `generate` write each import from its entry, and so do the packages of the kit, the examples and the documentation. `FixedClock`, `SequentialIdGenerator`, `FixedActorContext` and `FixedExecutionScope` are exported by `@ddd-ts-kit/kernel/testing`, with the recording buses. The checker, the ESLint plugin and the mutation ignorer of `@ddd-ts-kit/testing` read a name of the kernel the same from any entry. The table of the entries is in the README of `@ddd-ts-kit/kernel`.

The root exports the domain names alone as of this same release: see the entry "`@ddd-ts-kit/kernel` exports the domain alone from its root" of this version.

To move: import from `@ddd-ts-kit/kernel` only the domain names listed above, and take the rest from its entry; `npx ddd-ts-kit kernel-entries` rewrites the imports of a project. From `@ddd-ts-kit/kernel/application`: every port (`Clock`, `IdGenerator`, `UnitOfWork`, `CommandBus`, `QueryBus`, `EventBus`, `IntegrationEventPublisher`, `Logger`, `Metrics`, `Cache`, `Lock`, `FileStorage`, `EventStore`, `ReadModelStore`, `JobScheduler`, `JobQueue`, ...), `Command`, `Query`, `AuthorizedCommand`, `AuthorizedQuery`, `Actor`, `systemActor`, `Session`, `ExecutionContext`, `executionContext`, `IntegrationEvent`, `Page`, `PageRequest`, `defineCriteria`, `scoped`, `hydrate`, `stampOf`, `expectVersion`, `undecided`, `NOT_IMPLEMENTED`, `ScheduledJob`, `BackgroundJob`, `ProcessManager`, `FileUpload`, `FileError`, `tenantScopeOf`, `stampCreation`, `personalFields`, `eraseDataSubject`, `defineStoredEvent`, `personalData`; and `declare module '@ddd-ts-kit/kernel'` becomes `declare module '@ddd-ts-kit/kernel/application'` (`SessionExtensions`, `ExecutionContextExtensions`, `ActorExtensions`, `AuditEntryExtensions`, `ErrorReportExtensions`, `LogFields`, `MetricLabels`, `SessionScopes`). From `@ddd-ts-kit/kernel/infrastructure`: `InMemoryCommandBus`, `InMemoryQueryBus`, `InMemoryEventBus`, `InMemoryDomainEventDispatcher`, `InMemoryUnitOfWork`, `InMemoryCache`, `InMemoryLock`, `InMemoryRateLimiter`, `InMemoryLogger`, `InMemoryMetrics`, `InMemoryErrorReporter`, `InMemoryProcessStore`, `InMemoryProcessedEventStore`, `InMemoryTenantDirectory`, the `Noop*`, `SystemClock`, `UuidGenerator`, `AsyncLocalStorageExecutionScope`, `AsyncLocalStorageActorContext`, `unitOfWorkOver`, `unitOfWorkMiddleware`, `dispatchingOnSave`, `afterCommit`, `atCommit`, `onRollback`, `takeRecordedEvents`, `aggregateMapper`, `loadedAt`, `optimisticUpdate`, `appendChanges`, `schemaNameOf`, `advisoryLockKey`, `idempotent`, `errorReportingMiddleware`, `TransactionTimeoutError`, `TENANT_ISOLATION_POLICIES`. From `@ddd-ts-kit/kernel/event-sourcing`: `InMemoryEventStore`, `PostgresEventStore`, `postgresEventSourcing`, `EventSourcedRepository`, `EventSerializer`, `PersonalDataCipher`, `CatchUpSubscription`, `EventSourcingStores`, `SnapshotPolicy`, the snapshot, checkpoint and subject key stores, `EventStorePersonalDataExport`, `EventStoreProjectionRebuild`. From `@ddd-ts-kit/kernel/files`: `LocalFileStorage`, `InMemoryFileStorage`, `SelfSignedFileStorage`, `FileStaging`, `FileInspection`, `TenantFileKeys`, `AcceptEveryFileScanner`, `PurgeStagedFiles`, `fileUploadsMiddleware`. From `@ddd-ts-kit/kernel/read-model`: `TableReadModelStore`, `InMemoryReadModelStore`, `InMemoryReadModelTable`, `ShadowReadModelStore`, `ProjectionRebuild`, `PostgresReadModelRebuild`, `ReadModelTables`, `PostgresTraceColumns`, `writeIfNewer`. From `@ddd-ts-kit/kernel/testing`: `FixedClock`, `SequentialIdGenerator`, `FixedActorContext`, `FixedExecutionScope`. The compiler names what is left: a name it no longer finds at the root is in the entry of its layer.

**A generated project scans its code with `github/codeql-action` 4.39.4 and reviews its dependencies with `actions/dependency-review-action` 5.0.1.** The workflow of `--ci-extras codeql` pins `github/codeql-action/init` and `github/codeql-action/analyze` to the commit of 4.39.4, and the step `--ci-extras dependency-review` adds to `ci.yml` pins `actions/dependency-review-action` to the commit of 5.0.1, the versions the kit runs in its own workflows.

To move: nothing is required, a project that stays on these versions keeps working. To follow, a project with `.github/workflows/codeql.yml` replaces `33d7b85da1a04171e211befe2c739303b9a4c066 # v4.39.3` by `1bd86f2fdb4b86187fa4059f16f31a3202acc9ea # v4.39.4` on both lines, and a project with the dependency review step replaces `a1d282b36b6f3519aa1f3fc636f609c47dddb294 # v5.0.0` by `bbc44d14a204704ccc493733616cd1e93a0321ec # v5.0.1` in `.github/workflows/ci.yml`.

**The ESLint plugin reads `*.background-job.ts` as a role file of the declared style, as `ddd-ts-kit check` does.** The plugin kept its own copy of the table of the role files, which had never gained the background job: in a declared-style project, `ddd-ts-kit/declarations-role-declared` reported nothing on a file of `application/background/` whose exported class carries no `@Background`, and the rules that read the declarations of a class (`declarations/constructor-injection`, `ports/no-concrete-dependency`, `ports/value-import`) did not read `@Background` as one. Both analyzers now read the one table of `@ddd-ts-kit/architecture` (`DECLARED_ROLES`), with the role a file plays by its place (a port, a job, a value object), the names of the standard interfaces and the past participles of an event name, which each also kept a copy of.

To move: nothing when `ddd-ts-kit check` passes, which already held these files. A project that runs ESLint alone may see `declarations/role-declared` on a background job that does not carry `@Background`: put the decorator on the exported class.

**`ddd-ts-kit check` and the ESLint plugin read the config and place a file with one implementation, the new package `@ddd-ts-kit/architecture`.** The checker of the CLI and `@ddd-ts-kit/eslint-plugin` each kept a copy of the reading of `ddd-ts-kit.config.json`, of the place of a file (context, layer, module, test or not), of the target of an import and of the aliases, held equal by a spec on sample paths. Both now import them from `@ddd-ts-kit/architecture`, a package without dependency (no ESLint, no CLI, no compiler) that a tool of your own can import too: `parseConfig`, `locate`, `isTestFile`, `resolveImport`, `aliasRoots`, `toAlias`, `moduleSplit` ([its README](packages/architecture/README.md)). `ddd-ts-kit` and `@ddd-ts-kit/eslint-plugin` depend on it, so a project installs nothing by name. Two readings of the plugin now follow the checker where the copies had drifted: a directory of the config written with `.` or `..` segments (`"platformDir": "src/x/../platform"`) is normalised before a file is placed, and a directory that leads out of the project (absolute, on a drive, above the root) is read as its default inside it, which `check` reports as `config/valid`; the plugin read both as written and placed no file under them.

To move: nothing in a project. The CLI has one runtime dependency where it had none: an install that pins or mirrors packages by name lists `@ddd-ts-kit/architecture`, released under the version of the kit.

**The `purity/*` rules no longer stop on an import by name from a module named like a member of every object.** In a file of `domain/` or `application/`, `import { name } from 'constructor'` (or from `toString`, `valueOf`, `hasOwnProperty`) made `ddd-ts-kit check`, `check-file` and the three `purity/*` rules of `@ddd-ts-kit/eslint-plugin` fail with `includes is not a function` instead of judging the file: the table of the named imports a rule forbids answered the method every object inherits. Such a module is now read as any module no table lists, by both analyzers, which read the tables of the `purity/*` rules from `@ddd-ts-kit/architecture` (`PURITY_TABLES`) where each kept a copy of them.

**Breaking: `@ddd-ts-kit/kernel` exports the domain alone from its root, the layers are held to the entries of the kernel, and `ddd-ts-kit kernel-entries` moves a project in one command.** The root of the kernel now exports the tactical patterns of the domain and nothing else (`AggregateRoot`, `Entity`, `ValueObject`, `DomainEvent`, `EventSourcedAggregate`, the errors and refusals, `Result`, `StateMachine`, `Repository`, `StoredFile`): a port, `Command`, `Query`, the actor, the session and the execution context come from `@ddd-ts-kit/kernel/application`, the single-process adapters and the persistence helpers from `@ddd-ts-kit/kernel/infrastructure`, the event stores from `@ddd-ts-kit/kernel/event-sourcing`, the storage connectors from `@ddd-ts-kit/kernel/files`, the read model stores from `@ddd-ts-kit/kernel/read-model`, the doubles from `@ddd-ts-kit/kernel/testing`. A name lives in one entry, and a spec of the kernel holds the root to the domain.

The two layer rules read the entry an import names, in `ddd-ts-kit check` and in `@ddd-ts-kit/eslint-plugin` alike, from one table of `@ddd-ts-kit/architecture` (`outerEntry`). `layer/domain-purity`: a file of `domain/` imports the root of the kernel alone, so `@ddd-ts-kit/kernel/application`, `/infrastructure`, `/event-sourcing`, `/files`, `/read-model` and `/testing` are refused there; a value a port produces (the time of a `Clock`, the id of an `IdGenerator`) reaches the domain as a parameter. `layer/application-inward`: a file of `application/` imports the root, `@ddd-ts-kit/kernel/application` and `@ddd-ts-kit/kernel/declarations`, so `/infrastructure`, `/event-sourcing`, `/files`, `/read-model` and `/testing` are refused there. Both are errors at once. `infrastructure/`, `presentation/`, the platform and the tests import any entry. As for the adapters of `@ddd-ts-kit/auth`, an allow-list that names `@ddd-ts-kit/kernel` does not name these entries: a layer imports one only when `domainAllowedPackages` or `applicationAllowedPackages` names that entry itself, which is a recorded deviation.

`FileStaging` is now a port, an abstract class of `@ddd-ts-kit/kernel/application` with the same members and the same injection token, so that a use case that receives a file names no entry of infrastructure. The class that implements it over a `FileStorage` is `StorageFileStaging` of `@ddd-ts-kit/kernel/files`, built with the same three arguments. `ddd-ts-kit init --storage` and `generate file-upload` write both.

`ddd-ts-kit kernel-entries [--dry-run]` rewrites the imports of a project, under the source root, `test/` and `scripts/`, so that each name comes from the entry that exports it. It reads named imports, `import type`, an inline `type`, an alias, a statement on several lines and a re-export of names, from the root and from an entry that no longer exports the name; a statement whose names all go to one entry names that entry, otherwise each name joins the import of its entry the file already holds, or a new statement, and a name is never bound twice. It also moves `declare module '@ddd-ts-kit/kernel'` to the entry of the interfaces it extends, and makes `new FileStaging(..)` construct `StorageFileStaging`. It lists, with its file and its line, what it leaves: a namespace (`import * as kernel`), `export *`, a dynamic import or a mock of the root, a name the kernel does not export. Run again, it has nothing to do. Its table of the names is held to the sources of the kernel by a spec. See `packages/cli/README.md`, "kernel-entries".

To move: run `npx ddd-ts-kit kernel-entries --dry-run` to read what it would rewrite, then `npx ddd-ts-kit kernel-entries`, then the formatter, `npx ddd-ts-kit lint --fix` (a port now named as a type alone takes `import type`) and `npm run verify`. What the command lists under "Left to you" is written by hand: a namespace import or a mock of the root takes the entry of the names it uses. Where the compiler still names something: a name it no longer finds at the root is in the entry of its layer (the table is in the README of `@ddd-ts-kit/kernel`), and a class of your own that extended `FileStaging` extends `StorageFileStaging`. A file of `domain/` that imported a port or `Command` from the kernel is now reported by `layer/domain-purity`: pass the value in as a parameter, or move the code to `application/`. A file of `application/` that imported an adapter of the kernel (`InMemoryCache`, `SystemClock`, `aggregateMapper`, a connector, a store) is reported by `layer/application-inward`: depend on the port and bind the adapter in `infrastructure/` or in the platform.

## 0.116.0

**RabbitMQ's `publish`, `assertTopology` and `close()` never wait for ever on a broker that stopped answering, and the bus gains `connectTimeoutMs`, as on Kafka.** A broker that accepted the connection and never answered AMQP, never opened a channel or never answered a declaration held `publish` and `assertTopology` for ever, and held the connection too: the bus never tried again, so it stayed stuck once the broker was back. `publish` now settles within `publishTimeoutMs` for the whole call, the opening of the connection included, not per step, rejecting with `BrokerUnavailableError` of reason `REQUEST_TIMEOUT` (as Kafka does, and as `replayDead` does since #923) when it was held up before sending, and with `PUBLISH_NOT_CONFIRMED` as before when the confirmation did not come. The new option `connectTimeoutMs` (default 10000, Kafka's meaning and default) bounds each attempt to open the connection and set it up, the start of a subscription, and `assertTopology` as a whole, however many declarations it makes. An attempt to open the connection, or a subscription start, that the broker does not finish within it now fails after 10 seconds, is reported to `onFailure` as `REQUEST_TIMEOUT`, and is retried with the delays of `reconnect`. A connection or a channel the broker opens after its timeout, the confirm channel of `replayDead` among them, is closed when it arrives, and `close()` no longer waits for the broker to answer the close of the connection.

**A command that fails leaves nothing in the fakes, as a real adapter rolls back.** With `createTestBuses` of `@ddd-ts-kit/testing` and the test application of `@ddd-ts-kit/di`, a command whose handler, before-commit handler or commit step failed used to keep in the fakes what it had saved, and a spec could assert a state no database would leave. `InMemoryUnitOfWork` now rolls back: when its outermost `run` rejects, the stores in memory undo what the work wrote, newest first, and the aggregates it saved are given back at the version they were loaded at, with their events, as on the four ORM. After a failed command a spec sees in `InMemoryRepository` what it held before, removals included; nothing of it in `InMemoryOutboxStore`, `InMemoryReadModelStore` (and `InMemoryReadModelTable`), `InMemoryProcessStore`, `InMemoryCheckpointStore`, `InMemorySnapshotStore` or `InMemoryEventStore` (whose positions leave a gap, as a database sequence does); the mark of `InMemoryProcessedEventStore` given back; and, as before, no domain event of the command reached an `after-commit` handler and no job of `InMemoryJobStore` was added. The undo of a key leaves what a command running alongside wrote since. `unitOfWorkContract` now holds `InMemoryUnitOfWork`, an `InMemoryRepository` and an `InMemoryOutboxStore` to the same contract as the ORM. `@ddd-ts-kit/kernel` exports what the fakes are built on, for a fake of your own: `onRollback(undo)`, which hands an undo to the unit of work in progress, and `RollbackMap`, a Map whose `set` and `delete` are undone that way. The in-memory outbox wakes a relay once the unit of work committed, no longer at the append. The repository `generate repository` writes on `--orm none` keeps its rows in a `RollbackMap` too, so a failed command leaves nothing in it either.

`InMemoryEventBus.published` is not rolled back: the bus stands for a broker, and no transaction covers a broker. In a generated application with `--events outbox` a publisher writes to the outbox, which rolls back with the command; the test buses and the test application hand the publisher the bus itself, so in a spec what a handler published straight on the bus stays in `publishedEvents()` after a failure.

To move: a spec that asserted a save, a row or an outbox record left by a command that failed now sees it gone: assert what the database would hold, the state before the command.
To move: `unitOfWorkOver(transaction, { rollsBack: false })` no longer compiles: the option is gone, every unit of work gives the aggregates back. A unit of work of your own over a store that undoes nothing hands its undos to `onRollback`, or keeps its rows in a `RollbackMap`.
To move: a fake of your own over a plain `Map`, saved again with the same instance after a failed command, now refuses it with a `ConcurrencyError` (the aggregate is given back, the Map kept the save): keep its rows in a `RollbackMap` of `@ddd-ts-kit/kernel`, or extend `InMemoryRepository`.

**A kind of `generate` reads its flags as it declares them, as a command reads its options.** A refactoring of the CLI, with no change of what `generate` writes, says or refuses: a kind gets its flags as the `Arguments` of the options it declares, and a kind that reads a flag it does not declare, itself or through a helper, no longer compiles. The kind a command line asks for, when a flag stands before it (`generate --command CancelInvoice job billing Remind`), is found by one rule: the kind that, its flags read as it declares them, is named first.

**The factory options of the contract suites are named after what they hand over.** In `@ddd-ts-kit/testing/contracts` and `@ddd-ts-kit/auth/testing`, an option that builds something is `create<Noun>`, the noun being what it returns, its type named after the same noun: the event store with its outbox in one unit of work is `createStoreInUnitOfWork(): EventStoreInUnitOfWork`, no longer a `createSubject` answering an `EventStoreUnderContract`; the table of `readModelStoreContract` with the unit of work of its database is `createTableInUnitOfWork(): ReadModelTableInUnitOfWork`, no longer a `createTable` answering a `ReadModelStoreUnderContract`. The unit of work the job and process stores are used in, the store of a tenant, the table that cannot be reached, the aggregate built again under an id, the purger, the personal data adapters, the authorizer and the relation tuple store follow the same rule, and so do the contracts the documentation writes for a port of your own (`createMailer`, `createGeocoder`). The suites test what they tested.

To move: rename, in the specs that call these contracts (`tsc` names each one):

| Contract | Before | After |
| --- | --- | --- |
| `eventStoreUnitOfWorkContract` | `createSubject` | `createStoreInUnitOfWork` |
| `eventStoreUnitOfWorkContract` | type `EventStoreUnderContract` | type `EventStoreInUnitOfWork` |
| `readModelStoreContract` | `createTable` | `createTableInUnitOfWork` |
| `readModelStoreContract` | type `ReadModelStoreUnderContract` | type `ReadModelTableInUnitOfWork` |
| `readModelRowsContract` | type `ReadModelRowsUnderContract` | type `ReadModelTableUnderContract` (`createTable` stays) |
| `cachePurgerContract` | `createCache` | `createPurger` |
| `personalDataErasureContract` | `create`, `createWithoutFiles` | `createErasure`, `createErasureWithoutFiles` |
| `personalDataExportContract` | `create` | `createExport` |
| `personalDataRetentionContract` | `create` | `createRetention` |
| `jobStoreContract`, `processStoreContract` | `unitOfWork` | `createUnitOfWork` |
| `processStoreContract` | `storeInTenant` | `createStoreInTenant` |
| `readModelTablesContract` | `unreachable` | `createUnreachableTable` |
| `tenantIsolationContract` | `recreate` | `createAggregateAgain`, the name `repositoryContract` gives the same function |
| `authorizerContract` | `create` | `createAuthorizer` |
| `relationTupleStoreContract` | `create` | `createStore` |

A project generated by `init` with a job or process table runs `ddd-ts-kit init --force`, or renames `unitOfWork` and `storeInTenant` in `src/platform/database/persistence.contract.spec.ts`; one on `--authz rebac` renames `create` in `src/platform/auth/relationships/create-tuple-store.contract.spec.ts`, one on `--authz custom` in `src/platform/auth/custom/custom-authorizer.contract.spec.ts`.

**`ContractSuite` closes after each test a subject that has a `close()`.** The base class of the contract suites of `@ddd-ts-kit/testing/contracts` registers the hook once, when the runner gives `afterEach`, so a suite of your own written on it no longer registers `afterEach(() => this.subject.close?.())`. The suites of the kit closed such a subject already: nothing changes for a caller.

**A port, a guard, a schema and a controller of `generate` are declared, not scripted.** A refactoring of the CLI, with no change of what `generate` writes, says or refuses: a port, a guard and a schema are one `labelKind` each, the sibling of `conceptKind` for a name that is not a concept of the model; a controller shares the declaration of a route; and a kind that writes for the HTTP stack declares it, refused in a project without one before it reads any name.

**`verify-merge` names the base of the merge it verifies `--merge-base <commit>`, so `--base <ref>` means one thing across the CLI.** Everywhere else `--base` is the ref a branch, a worktree or a selection starts from (`worktree`, `story-scope`, `worker-scope`, `affected`, `digest`, `cited`, `drizzle-generate`); `verify-merge` alone used it for the merge base of one merge. The option is renamed, with its refusals and fix lines, its help and its documentation. The old `--base` is refused as any unknown option is.

To move: a script or a CI step that calls `verify-merge --base <commit>` passes `--merge-base <commit>`.

## 0.115.0

> **Two changes of this version show at run time only: the compiler says nothing.**
>
> - The version of an aggregate is the rank of the last event it recorded, no longer the count of its saves: a save that records three events moves the version by three, and by one when it records none. Code and specs that counted saves by `version` read another number; the `version` column of a table keeps its rows.
> - A value object keeps a copy of its props, frozen in depth, with its dates copied: the object, the list or the date it was built from is no longer the one it holds. A cache keyed by the identity of what was given to the constructor (a `Map` or a `WeakMap` keyed by that object, a `===` between a prop and its source) no longer finds it; compare by value, or key by the value object.
>
> Both are described below, each with its `To move:` line.

**A guide says how to run the kit inside an Nx workspace, from a real session.** `docs/guides/with-other-tools.md` holds one kit project as one Nx project: the targets Nx infers from its scripts, the cache to declare, `nx affected` beside `ddd-ts-kit affected`, the CI and the Prettier of the workspace, and the two sets of agent instructions, with what an agent did when the plugin of the kit and the one of Nx were loaded together. It says why one Nx project per bounded context is not recommended (the import alias of the kit is invisible to the graph of Nx, and a cached check answered green over a forbidden import), and which tool reports which import beside `@nx/enforce-module-boundaries`.

**`ddd-ts-kit lint` runs beside an ESLint plugin that prints on standard output.** It read the answer of ESLint from that output, so a plugin printing there stopped it with `internal error ... is not valid JSON`: `@nx/enforce-module-boundaries` does while the graph of Nx is not cached. The answer now comes back in a file, and what a plugin prints is passed on to standard error, which keeps `--json` one line.

**`generate context` declares an `--upstream` on a context that exists.** Run on a context already in the config, it kept the context as it was and recorded nothing, so a relationship found after `init --context` had to be written into `ddd-ts-kit.config.json` by hand. It now adds each `--upstream` the context does not declare yet to `contexts.<name>.upstreams` and redraws the `CONTEXT.md` of both sides, and refuses one that already depends on the context, naming the chain (`context/no-cycle`), or another pattern for an upstream it declares already, naming the key of the config that holds the pattern.

**`typecheck` and `build` find the native compiler in a workspace.** The scripts called `node node_modules/@typescript/native/bin/tsc`, a path that fails with `Cannot find module` once a workspace hoists the package to its root (an npm or Nx workspace, a kit project in `packages/api`). They now run `ddd-ts-kit tsc`, which finds `@typescript/native` wherever the package manager installed it and passes its arguments on; `sdk:build` too.

To move: in `package.json`, replace `node node_modules/@typescript/native/bin/tsc` by `ddd-ts-kit tsc` in `typecheck`, `build` and `sdk:build`; `npx ddd-ts-kit doctor` lists the scripts that still differ. In `knip.json`, add `"@typescript/native"` to `ignoreDependencies`: no script names the package any more, and `deadcode` would report it as unused.

**`init` takes the package manager of the workspace a project is a package of.** Run in a package of an npm workspace (an Nx workspace, `packages/api`), it chose pnpm, its default, and wrote a project the repository does not install. Without `--package-manager`, a new project now reads the nearest folder above it that declares a workspace (`workspaces` in its `package.json`, or a `pnpm-workspace.yaml`): the `packageManager` it pins, else its `pnpm-workspace.yaml` or lockfile, else npm. A note says where it was read. Outside a workspace, or in a workspace of a manager the kit does not write for (yarn, bun), the default is unchanged.

**`init` writes no `pnpm-workspace.yaml` in a package of a pnpm workspace.** pnpm takes the nearest `pnpm-workspace.yaml` as the root of a workspace, so the file `init` wrote in `packages/api` cut the project out of the workspace that lists it: an install from the package wrote a second lockfile and applied overrides the install from the root never read. When the nearest `pnpm-workspace.yaml` above lists the project in its `packages`, `init` now writes none, and a note says what the root file lacks of what the stack needs (`strictDepBuilds: false`, the `overrides`, the `allowBuilds` entries). `ddd-ts-kit sdk` asks the root file to list the clients, and `doctor` reads the overrides and the allowed build scripts there. A project under a workspace that does not list it keeps a file of its own.

To move: in a project that is a package of a pnpm workspace, copy `strictDepBuilds`, `overrides` and `allowBuilds` from its `pnpm-workspace.yaml` to the one of the workspace root, delete the file and the `pnpm-lock.yaml` beside it, then run `pnpm install` from the root.

**`init` says how a package of a workspace builds its image.** The `Dockerfile` that `init` writes copies the manifest and the lockfile of its folder, and a package of an npm or pnpm workspace has no lockfile: the root of the workspace holds it. `init` still writes the same file, and a note now says that the image builds from the root (`docker build -f packages/api/Dockerfile .`) and what to change in the file: the manifest and the lockfile of the root copied with the `package.json` of the package, the install and the build filtered on the package (`npm ci --workspace packages/api`, or `pnpm install --frozen-lockfile --filter ./packages/api...`), and the same folders kept in the last stage. A project under a workspace that does not list it installs alone and gets no note.

**A guide says how the kit and Superpowers share a session, from real ones, interactive included.** `docs/guides/with-other-tools.md` now has a section on Superpowers 7.0.2 loaded beside the plugin of the kit: a request that says what to build goes to the skills of the kit, while one phrased as an idea goes to `brainstorming` in most interactive sessions, which then conducts the whole feature and leaves the kit the code alone. It gives a section of `AGENTS.md`, tried in six sessions, that hands such a request back to `ddd-ts-kit:use-case`, and what clashed.

**A guide says how the kit works beside Spec Kit and BMAD, from a whole flow of each.** `docs/guides/with-other-tools.md` now has sections on Spec Kit 1.4.3 and BMAD Method 6.12.4 added to a project of the kit: what each step wrote and what it took from the kit, which documents end up twice (glossary, plan, spec of a story) and how to say which one counts, the line of `biome.json` that leaves `.specify/` to Spec Kit, and what clashed.

**The guard asks about a suppression in a source, a test or a script only.** A document that names `eslint-disable`, `@ts-ignore`, `it.skip` or `as any`, such as a decision record or the constitution of Spec Kit that forbids them, suppresses nothing: the guard no longer puts it to the project owner, which in `claude -p` refused the write. Adding one to a `.ts`, `.js` or `.mjs` file or to a `.vue`, `.svelte` or `.astro` component, is asked about as before.

**The skill `use-case` says where a refusal gets a status other than 422.** In the sessions of the guide with other tools, agents wanted 404 for a loan that does not exist or 409 for a state that forbids the action, searched the packages, and kept 422, one of them thinking the error mapper too shared to touch. The skill and `docs/concepts/presentation-layer.md` now name the entry of `src/platform/composition/platform-error-mapper.ts` that does it, one code at a time.

**The test DSL of `@ddd-ts-kit/testing` reads a refusal, a waiting scenario and a builder as the test wrote them.** Six defects, and four alignments in the same files (#879).

- `pending(...)` holds a scenario that waits with `until` or `settled`: both now fail with an `AssertionError`, where their plain `Error` made `pending` call the scenario broken.
- `expectRefusal` awaits a promise, the one an action returns or one given in its place (`await expectRefusal(bus.execute(command), code)`), and reads what it answers as it reads a synchronous answer. An asynchronous action that answered a refusing `Result` read as "nothing was refused", and a promise given directly was taken for the error, its rejection left unhandled.
- After `thenError`, `thenNoEvent`, `thenEvents` and `thenEventNames` read the events the action recorded before it threw, as `thenState` already read the aggregate: `.thenError('ORDER_ALREADY_PAID').thenNoEvent()` asserts a refusal that recorded nothing.
- A builder copies its plain data (object literals and lists) at each build, in the defaults and in what `with` was given: a nested object of the defaults was shared by every build, so changing a built value changed the next one. An instance of a class is handed as it is.
- `given(aggregate)` refuses a second `when` with a `TypeError`: it ran on the aggregate the first one had changed, where `given(builder)` and `scenario(() => aggregate)` start each `when` from a fresh one.
- A `Builder` subclass declares no `#private` field: a step copies the builder without running its constructor, so such a field is absent from the copy. The rule is now stated on the class and in the README; a field declared `private` or `readonly` follows the copy.
- An event or command matcher by properties is a subset inside a list too, read position by position (`{ lines: [{ sku: 'pen' }] }` matches a line that carries more), and names at least one property: `{}` is refused.
- `expectProblem` shows what was expected, what was received and the body of the answer when it fails.
- `givenProcess(...)` fails as a scenario does: a sentence, then the commands or timeouts expected and decided, and where they differ, positions from 1 (`command 1.invoiceId: expected 'invoice-2', decided 'invoice-1'`).

To move: a spec that compares by identity (`toBe`) a plain object it gave to a builder compares it by value (`toEqual`); a spec that runs two `when` on one `given(aggregate)` gives the builder, or `scenario(() => aggregate)`; an event or command matcher `{}` becomes the name or the class; a spec that asserts the text of a failure of `givenProcess`, or of `expectProblem`, reads the new one.

**The three `purity/*` rules of `ddd-ts-kit check` no longer refuse a port method named `fetch`, and see `globalThis.Date.now()`: they judge from the table of their ESLint twins.** `purity/no-system-clock`, `purity/no-ambient-randomness` and `purity/no-environment` had two analyzers with two lists of what is forbidden and two wordings (#883). `ddd-ts-kit check` and `@ddd-ts-kit/eslint-plugin` now read one table per rule (members, calls, constructions, modules, named imports, the names of the global object) with one description and one fix sentence, and a finding says the same thing in both: `process.env is used in the application layer.`

What the checker stops reporting: a method declared under the name of a global (`abstract fetch(id: string): Promise<string>` in a port, `fetch(id) { .. }` in its adapter), and a name the file declares itself, where it is in scope: a parameter (`console: Logger`), a variable, a destructured name, a function, a class.

What it starts reporting, as ESLint did: a global reached through `globalThis`, `window`, `self` or `global` (`globalThis.process.env`, `globalThis.fetch(url)`), `Date()` called as a function, `performance.timeOrigin`, a quoted member (`Date['now']`), an optional one (`process?.env`), `randomBytes`, `randomInt`, `getRandomValues`, `randomUUID` and `webcrypto` imported by name from `node:crypto`, `new (Date)()`, `{ ...process.env }`, and each forbidden key of a destructuring where it is written.

The ESLint plugin stays the authority where the two differ, and its rule pages list where: the checker follows no alias (`const clock = Date`, `import { randomUUID as id }`), and reads as a call a signature that has neither body, return type nor modifier.

To move: run `npx ddd-ts-kit check`. A new finding of a `purity/*` rule names an access to the clock, to randomness or to the environment that ESLint already refused: take it from the `Clock` port, the `IdGenerator` port or a port of the context. The messages of the three rules changed in the checker (`Date.now is used`, where it said `Date.now() is used`): a script that reads them reads the new ones, and a baseline keeps its counts by rule and file.

**The HTTP pipeline writes the answer itself, and every adapter only sends it.** `executeRoute` of
`@ddd-ts-kit/http` now answers a `payload` already decided, `{ kind: 'none' }`, `{ kind: 'text', text }`,
`{ kind: 'bytes', bytes }` or `{ kind: 'stream', stream }`, that Express, Fastify, Hono, Nest and the oRPC and
tRPC procedures write as it is; `body` stays the value answered, for a spec. What it fixes:

- A route that answers a list read as it comes, mounted without `representations`, answered `200 {}`: it now
  answers the list as one JSON array, and a list nobody reads (an RPC call that refuses it, a `304`) is closed.
- A value JSON cannot write (a cycle) failed in the adapter, after the pipeline: `onError` was never told, and
  Express answered its 500 under the caching headers of the success. It is now an error of the route like any
  other, answered 500 as a problem under `no-store`. A big integer is written as its text in a plain answer, as
  it already was in a streamed list.
- Express kept a `close` and an `error` listener on the response at every pause of a slow client reading a
  streamed list (`MaxListenersExceededWarning`). The list goes through the pipeline of Node, as a file does.
- Express answered 400 `MALFORMED_BODY` for the valid JSON `null`, `12` or `"text"`, where Fastify and Hono answer
  422. `mountExpress` now reads the body of each route itself, up to `bodyLimit` (1 MiB by default, a new
  option), whatever JSON value it is; the generated servers set `strict: false` on the parser they keep, on
  Express and on Nest.
- `mountFastify` added the text parser of a media type a route consumes to the whole instance; it now adds it
  in the context of its routes only.
- `problemErrorHandler` (Express, Fastify, Hono) and `ProblemExceptionFilter` (Nest) answered 500 for an
  `UnauthorizedError`, a `ForbiddenError` or any `DomainError` a middleware raises in front of the routes. They
  now answer the problem a route answers for it, and take the `errorMapper` of the application as an option,
  which the generated servers give them.
- A code named after something every object inherits (`constructor`, `toString`) is no longer read as a status
  by the error mapper.
- `text/json` and `application/json-seq` are no longer taken for JSON by Hono, by the filter of Nest and by the
  RPC answer: JSON is `application/json` and every `+json` suffix, whatever the case and the parameters, as
  the representations already read it.
- Two class-validator DTO classes of one name (an `AddressDto` in two bounded contexts) each get the JSON
  Schema of their own fields in `@ddd-ts-kit/validation`: they were merged, and the contract required fields
  the server did not. One class that nests two classes of one name is refused with a `DeclarationError` when
  its schema is asked.

To move: an adapter of your own writes `response.payload` in place of `serializeBody(response)` and
`response.stream`, both removed; a spec that read the bytes of an answer (XML, CSV, a streamed list) through
them reads `await writtenText(response)` of `@ddd-ts-kit/http/testing`, and `response.body` is now the value
answered in every representation, absent for a list read as it comes.
To move: on Express, `app.use(express.json())` is no longer needed in front of `mountExpress`. If you keep it
(oRPC and tRPC read the body it parsed), give it `strict: false` so that `null`, a number or a text reach the
schema of the route, and on Nest over Express call `app.useBodyParser('json', { strict: false })` before the
application listens. Without a parser of yours, the limit of a body goes from 100 kB to 1 MiB: set `bodyLimit`
to keep the old one.
To move: give `problemErrorHandler({ logger, errorMapper })` and
`new ProblemExceptionFilter(adapter, { logger, errorMapper })` the error mapper your routes are mounted with, if
a middleware of yours raises errors of the domain whose code your mapper names.
To move: a class-validator DTO that nests two different classes of the same name: rename one of them. A
contract generated from two classes of one name changes: regenerate it (`npm run regenerate`).

**`ddd-ts-kit check` reads what it used to miss: a changed file whose name git quotes.** `check --changed-since <ref>` and `verify-slice --since <ref>` dropped the findings of a file with a non-ASCII character in its name (`café.vo.ts`), because git printed the path quoted: a gate on the changed files passed a file it should have refused. The three commands that ask git what changed (`check --changed-since`, `mutation --changed`, the files of a worker and of a story) now read it through one function, which takes each name as it is on disk and counts a renamed file under both its names. `mutation --changed <ref>` counts from where the branch left `<ref>`, as `check --changed-since` does, so the files the trunk changed meanwhile are no longer listed.

**The checker sees an import whatever stands between its keyword and its specifier.** Four forms let a domain file import infrastructure with `layer/domain-purity` clean: `import(/* a comment */ '...')`, a dynamic import broken over two lines under 20 spaces of indentation, a named list longer than 4000 characters, and a binding named by a string (`import { "a-b" as ab } from '...'`). A statement is now read forward from its `import`, `export` or `require` to its specifier, with no limit of distance. `ddd-ts-kit build`, which rewrites the aliases of the same statements, reads them the same way.

To move: run `ddd-ts-kit check`; an import it did not see is now judged by the layer and context rules.

**A division after `!`, `++`, `--` or `}` no longer hides the rest of its line from the checker.** `return total! / count; const now = Date.now(); const half = count / 2;` was clean for `purity/no-system-clock`: the slash was read as the start of a regular expression, up to the next slash. A slash now divides after a non-null assertion (`total!`, `rows[0]!`, `sum()!`), after a postfix `++` or `--`, and after a closing brace on the same line.

**A suppression names several rules, and one that silences nothing is reported.** A line that broke two rules could not keep a recorded deviation: two `// ddd-ts-kit-disable-next-line` comments one above the other covered the next line only, and `<rule-id>, <rule-id>` was read as one id. A directive now holds a list of ids after commas, and directives one above the other all cover the line of code after the last of them, in `ddd-ts-kit check` and in `@ddd-ts-kit/eslint-plugin` alike. A new rule, `config/unused-suppression` (an error), reports a directive that names an id no rule has, wherever the file is judged, and a directive of a rule that has nothing to report on the line it covers. The second is judged by a run of every rule on every file (`ddd-ts-kit check` without `--rule`; `check-file`, which the guard runs at a file write, never says it), for a rule that is on for the file and that the checker alone holds: for a rule ESLint judges too, the directive is left to stand, since ESLint may find what a reading of the text does not. `config/suppression-needs-reason` is now a rule like the others: a setting of `rules` for some files applies to it.

To move: run `ddd-ts-kit check`. Remove each directive `config/unused-suppression` reports, or correct the id it names; where a directive stood above a comment or a blank line and not above its line of code, move it down.

**`check --clean-only` and `check --baseline` refuse the options they would not honour.** `check --clean-only --changed-since nope src` exited 0: the mode read the directories as they are and ignored the ref, known or not. It is now refused, as is a `--rule` that needs a project (the mode used to run every rule in its place). `--baseline write` and `--baseline prune` refuse `--explain` and `--clean-only` as they refused `--rule`, a path and `--changed-since`.

To move: a script that passes `--changed-since` or a rule outside the `clean/*` ones the mode holds to `check --clean-only`, or `--explain` to `check --baseline`, drops the option.

**`--json` and `--format json` are one thing in `check`, `affected` and `measures`.** Beside another format, `--json` won in `check` and `affected` and lost in `measures`. The three now refuse `--json` with a `--format` other than `json`, and answer a format they do not print with the same sentence and the list of those they do.

To move: a script that passes both `--json` and `--format <other>` keeps the one it reads.

**The fake of a tenant-scoped aggregate is confined to its tenant, as the real repository is.** `InMemoryRepository` takes `{ confinedTo: scope }` as a second argument: a tenant finds, lists and counts what it saved only, a save under an id another tenant holds is refused with `ConcurrencyError`, an elevation widens reads and no write, and work that names no tenant is refused with `NoCurrentTenantError`. `generate repository` writes the fake of a tenant-scoped aggregate so, on the four ORM, with a scope that defaults to `oneTenantScope()` (new in `@ddd-ts-kit/testing`: the work of a member of `acme`), and the generated contract spec runs `tenantIsolationContract` on the fake and on the adapter, in place of the one case it held about the adapter. `tenantIsolationContract` takes `mutate` as an option, as `repositoryContract` does: without it the case of the update under a held id stays pending (#880).

To move: nothing is required, a fake already generated keeps working as a repository of no tenant. To confine the fake of a tenant-scoped aggregate, give its constructor `scope: ExecutionScope = oneTenantScope()`, pass `{ confinedTo: scope }` after the snapshots, and add `tenantIsolationContract(runner, { ...expectations, name: 'Fake<Aggregate>Repository', elevatedReads: true, createRepository: (scope) => new Fake<Aggregate>Repository(scope) })` to its contract spec; or run `generate repository <context> <Aggregate> --force` on committed files. A spec about a leak between tenants hands the fake the `executionScope` of its harness.

**The in-memory cache and event bus keep and hand values as the real ones do, as JSON carries them.** `InMemoryCache` keeps a copy at each write and hands a copy at each read; `InMemoryEventBus` delivers to the handlers of a type one copy of the event, and logs another in `published`. In both, a `Date` is its text, a class instance a plain object, and a value JSON cannot carry (a bigint, a cycle) is refused with a `TypeError`, at the write or at the publication. `cacheContract` gains two cases (a copy of its own, a value given back as JSON carries it) and `eventBusContract` one (an event received as JSON carries it, never the object that was published); the Redis cache with its default codec and the RabbitMQ, Kafka, NATS and Redis Streams buses serialise the same way (#880).

To move: a spec that read a `Date` or a class instance back from `InMemoryCache`, from a handler subscribed to `InMemoryEventBus` or from `published` / `publishedEvents()` now reads its JSON form, and one that compared a published event by identity (`toBe`, `toContain`) compares it by value (`toEqual`, `toContainEqual`): what it read before is what a broker or Redis never gave. A handler or a reader that needs an instant parses the text (`new Date(payload.at)`). A project that runs `cacheContract` on a `RedisCache` built with a `codec` that is not JSON leaves the contract to the default codec.

**The sequences and the data generator start again before each test, from a setup entry the generated runner configs list.** `@ddd-ts-kit/testing/setup/vitest` and `@ddd-ts-kit/testing/setup/jest` call the new `restartTestData()` before each test: every `sequence(...)` starts again at 1 and, where `@ddd-ts-kit/testing/faker` is in use, the data generator at its seed, so an id or a generated value no longer depends on the order of the tests of a file, nor on the files a worker ran before. `init` lists the entry in the unit, end-to-end and mutation configs of Vitest (`setupFiles`) and of Jest (`setupFilesAfterEnv`). `vitest` becomes an optional peer of `@ddd-ts-kit/testing`, imported from the Vitest entry only (#880).

To move: add `setupFiles: ['@ddd-ts-kit/testing/setup/vitest']` under `test` of `vitest.config.ts`, `vitest.e2e.config.ts` and `vitest.mutation.config.ts`, or `setupFilesAfterEnv: ['@ddd-ts-kit/testing/setup/jest']` to `jest.config.js`, `jest.e2e.config.js` and `jest.mutation.config.js`. A spec that expected an id drawn after those of an earlier test (`invoice-3` in the third test of a file) now reads the first of its own test (`invoice-1`); a `beforeEach(() => resetSequences())` of a spec can go.

**A contract case that fails says what the adapter did.** `ContractSuite` gains `holds(condition, otherwise)`, and the assertions of the contract suites that compared a boolean with `true` or `false`, more than a hundred, are written with it: an adapter that fails one reads `the key is still refused after its holder released it`, `the heartbeat of a cancelled job was accepted`, `a write of work that names no tenant was not refused with NoCurrentTenantError: got ...`, where it read `expected false to be true`. The cases, their names and what they ask of an adapter are unchanged (#880).

**Breaking: a unit of work run inside the one of another database dispatches its domain events before its own commit, and is built on `unitOfWorkOver`, which replaces `withinUnitOfWork`.** With two databases (a context on its own database, a second client), the inner unit of work opened and committed its own transaction while the events of what it saved waited for the end of the outer one: their `before-commit` handlers, the outbox append first, ran after that commit, outside any transaction of that database, and a failure there lost the event. Whether a `run` joins a transaction or opens one was decided twice, by the kernel on "a unit of work runs on this call chain" and by the adapter on "my transaction is open". It is now decided once: `unitOfWorkOver(transaction)` of `@ddd-ts-kit/kernel` answers a unit of work that keeps its own scope, calls `transaction` only to open one, and lets a nested `run` join the transaction and the scope of that unit of work, also when the `run` is made through the unit of work of another database. A new transaction is a new scope: its events are dispatched before its own commit, its `after-commit` handlers run after it. The units of work of `@ddd-ts-kit/knex` (the tenant-routed one included), `@ddd-ts-kit/drizzle`, `@ddd-ts-kit/prisma` and `@ddd-ts-kit/typeorm` and `InMemoryUnitOfWork` are built on it, and `unitOfWorkContract` of `@ddd-ts-kit/testing` proves it with two cases. `unitOfWorkMiddleware` no longer opens a scope of its own around the unit of work it is given: it calls `run`, and refuses before the handler a unit of work that opened no scope for the domain events (`UnscopedUnitOfWorkError`), where the events would leave at each save and the `after-commit` handlers run before the commit.

To move: in a `UnitOfWork` of your own, replace `withinUnitOfWork(work, (scoped) => ...)` by a unit of work built once, `private readonly unitOfWork = unitOfWorkOver((work) => this.database.transaction((transaction) => this.current.run(transaction, work)))`, and `run(work) { return this.unitOfWork.run(work); }`; drop the test that joined the open transaction, `transaction` is no longer called for a nested `run`. A unit of work written without the kernel and given to `unitOfWorkMiddleware`, to `kernelModule({ unitOfWork })` or as a fake in a test (`{ run: (work) => work() }`) is now refused with `UnscopedUnitOfWorkError`: build it the same way, or give `new InMemoryUnitOfWork()`.

**Breaking: a unit of work no longer commits once a nested `run` failed, also when the work caught the failure.** "A nested `run` joins the outer transaction: it commits or rolls back as a whole" held only while the failure travelled up. A handler that wrote `await unitOfWork.run(step).catch(fallback)`, or that caught the failure of a command it sent through the bus, kept what the step had written before it failed, and the domain events its saves had queued were dispatched. A `run` that joined and rejects now marks the unit of work, on the four ORM and in memory alike: the outermost `run` rejects with a `UnitOfWorkAbortedError` (`@ddd-ts-kit/kernel`) whose `cause` is the first such failure, before any event is dispatched, and the transaction rolls back. A failure that travels up rejects the outermost `run` as itself, as before. A unit of work of another database that failed and rolled back on its own aborts nothing. A retry (`retry` of `@ddd-ts-kit/aspects`, a loop) around a nested `run` or around a command sent from inside a unit of work no longer saves it: the second try may succeed, the unit of work still rolls back.

To move: where a handler catches the failure of a nested `unitOfWork.run` or of a command it sends, and goes on: check the condition before the write in place of catching after it, or let the failure through and catch it around the outermost `run` (the caller of the command), or move the step that may fail out of the unit of work (an `after-commit` handler that sends a command, an integration event). A retry belongs around the outermost `run`.

**`S3FileStorage.put` rejects with the failure of the service whatever the size of the content.** Above one part (8 MiB by default), a failure of the service (the network, a refused access, a missing bucket) was reported as `The operation was aborted`: the SDK destroys the stream that feeds a failed upload, and `put` preferred the failure of that stream. It now rejects with the failure of the upload, as it did for a content of one part; a content refused on its way (`FILE_TOO_LARGE`) still answers its refusal, and a source that fails still says why.

To move: nothing.

**Breaking: the read model of `@ddd-ts-kit/knex` is refused by name on a database that is not PostgreSQL.** It read as portable, beside an outbox and a processed-event store that do run on SQLite and MySQL, and it never was: on SQLite a `KnexReadModelStore` threw the raw `no such function: to_regclass` of the driver at its first write, and its rows alone answered `'stale'` to a later event (the stamp read back as a number) and read the trace of a deleted row as a live row. A `KnexReadModelStore` or a `KnexReadModelTable` built on a knex instance of another dialect now throws `The read model of @ddd-ts-kit/knex runs on PostgreSQL, and this knex speaks sqlite` when it is built; under database per tenant, where the database is known only inside a unit of work, at its first statement. The comments and the README no longer say "on every dialect".

To move: nothing on PostgreSQL. A test that builds a `KnexReadModelStore` on SQLite runs it on PGlite or on PostgreSQL, as the suites of the kit do, or gives the port its in-memory fake.

**Every `JobStore` answers a job already kept under the same id as a duplicate, and `jobStoreContract` holds them to it.** A second `add` of an id already kept raised the unique violation of the driver on `@ddd-ts-kit/knex` and `@ddd-ts-kit/drizzle`, which on PostgreSQL also ended the transaction of the command, answered `{ id, duplicate: false }` on `@ddd-ts-kit/typeorm`, `@ddd-ts-kit/prisma` and `@ddd-ts-kit/redis` although nothing was written, and replaced the first job in `InMemoryJobStore`. The six now add nothing, leave the first job as it was added and answer `{ id, duplicate: true }`, as they do for an idempotency key already kept; nothing is raised. `RedisJobStore.add` reads the id in Redis before it stages its write, as it read the idempotency key: inside a unit of work, with a server that is away, `add` now rejects in the command where a job without a key was reported lost after the commit (`onLostJob`).

To move: nothing for a project that enqueues through `JobQueue`, whose ids are generated. A `JobStore` of your own passes the new case of `jobStoreContract`: answer `{ id, duplicate: true }` for an id already kept, without writing.

**`TenantDatabases` leaves no rejection unhandled when an idle pool cannot be closed, and `S3FileStorage` no longer reads a missing bucket as an absent file.** Under database per tenant, an idle knex instance closed to make room for another tenant whose `destroy` rejected (a server that hung up) left a rejection nobody handled, which ends a Node.js process by default. The place is given to the next tenant all the same, and the new option `onCloseFailure(error, tenantId)` of `TenantDatabases` is told; without it the failure is dropped. `get` of `S3FileStorage` answered `undefined`, and `copy` and `move` `FILE_NOT_FOUND`, for any 404 of the service, `NoSuchBucket` included: a bucket that does not exist, a deployment to fix, read as "the file is absent". Only `NoSuchKey` and the `NotFound` of a head now do; any other answer is raised as it is. `stat` cannot tell: the service answers a head on a missing bucket as it answers a missing key.

To move: nothing.

**Every raw given to a where of a tenant table stays one conjunct.** On a statement of `tenantTable`, `ownTenantTable` or `whereTenant` of `@ddd-ts-kit/knex`, a `knex.raw` given to `where`, `andWhere`, `whereRaw` or `whereNot` was written in parentheses; the builder now does the same for a raw given to any other where (`whereIn`, `whereNotIn`, `whereBetween`, `whereNull`, `whereNotNull`, `whereLike`, `whereILike`, `whereColumn`, the JSON ones) as its column, a value or a bound. The subquery of a `whereIn` or of a `whereExists`, which knex writes in parentheses itself, is left as given.

To move: nothing.

**The generators edit a source file where they read its code, or refuse.** A generator that adds to a file a team has edited now finds the place in the code of the file, never in a comment or a string that looks like it, and stops with what to write by hand when it cannot tell the place.

- `generate ... --grant <role>`: the grant is written in the list of the role named, or refused when that list cannot be read. A role whose grants are a named constant (`[Role.Admin]: EVERYTHING`) is refused with the grant to write by hand; a role keyed by its value (`admin: [...]`) is found; an object of roles written on one line is refused.
- An import a generator adds follows the last import of the file whatever its style: without semicolons, with double quotes, on several lines, with a comment after it. It was written inside the first function of a file formatted without semicolons. A file that already binds the name, however its statement is written, is left as it is.
- `generate error` adds a factory in the body of the error class, after its type parameters and what it extends: a class written `extends Refusal<{ invoiceId: string }>` had the factory written inside that type. A factory that returns an object type is followed after its block.
- The `imports` region of a wiring file is merged statement by statement. An import written on several lines with a comment after a name is kept as it is written, and a new name of its module is imported beside it: the statement was folded into one line whose comment swallowed the names after it. An import written with double quotes or without a semicolon takes the new name in its own style, where the name was imported a second time.
- The Prisma main schema is edited inside its `datasource` and its `generator client` blocks: a comment that shows a list is left alone, `schemas = []` becomes `schemas = ["billing"]`, a list on several lines keeps its commas, and the preview features go to the generator of the client when another generator has the same body. A datasource that lists no `schemas` is refused with the line to write, where the schema of the context was silently left out.
- A concept named after a reserved word of the language (`Return`, `Case`, `Default`, `Package`, `Class`, `Import`...) or after a global the generated code uses (`Date`, `Error`, `Record`, `Map`, `Set`, `Promise`...) is refused at once, with the reason, whatever the flags: `generate command --aggregate Return --creates` wrote `const return = Return.create(...)`, and an aggregate `Date` a class that hid the `Date` of its own factory.
- A name is read the same whatever the separators it was typed with: `"credit 2 note"`, `credit-2-note` and `Credit2Note` all write `credit2-note.aggregate.ts`, the file every later command looks for. `generate aggregate billing "credit 2 note"` wrote `credit-2-note.aggregate.ts`, which `generate repository billing Credit2Note` did not find.
- The dialect of the package manager is spoken by what the kit renders, never over a file. A generator that added one glossary row to a `CONTEXT.md` rewrote every sentence of the page that named `npm` (`npm install` became `pnpm install`, `package-lock.json` became `pnpm-lock.yaml`), and the comments and strings of any source it updated: the text of the team now stays as the team wrote it, and what the kit writes is in the dialect as before.
- What a command writes lands whole or not at all: every file is written beside its place first, and the files are moved into place only once all of them are written. A write that failed on the second of three files (a full disk) left the first one in the project, and the next run reported it as skipped: it now leaves the project as it stood, with no temporary file and no folder made for one.
- Every command that reads the shared files of a project and writes them back holds the lock of the project: `docs` (which the pre-commit hook runs), `sdk`, `move-to-module`, `context-layout`, `platform-folders`, `controllers`, `value-objects`, `error-factories`, `acceptance --lock` and `depcruise-config --write` now take it as `init`, `generate` and `drizzle-generate` did, unless they only say what they would write (`--dry-run`, `--check`). The refusal of a command that waited names them all: `Another command holds the lock of this project`. Two commands taking over one lock left behind no longer both hold it: the lock is moved aside first and judged after, and one taken meanwhile is given back.
- A free text may hold `{{...}}`: `generate adr "Render pages with {{mustache}} tags"` and a `--purpose` with braces were refused as a broken template. A placeholder left unread is still refused, in the text of the template only.
- The plural and the singular of a word undo each other: `statuses` gives back `status` (it gave `statuse`), `buses` `bus`, `quizzes` `quiz`, `analyses` `analysis`, and `series` or `news` no longer lose a letter (`sery`, `new`). A search named after a word that is the same in both numbers binds one of its lines as `oneNews`.

To move: a concept generated from a name typed with a separator before a digit (`"credit 2 note"`) has files named `credit-2-note.*` and a table `credit_2_notes`: rename the files `credit2-note.*`, the name every command now reads; the table keeps the name its files give it.
To move: a concept already named `Return`, `Date` or another refused name keeps its files, and no generator accepts the name any more: rename it in two words (`ReturnOrder`, `DueDate`) before generating beside it.
To move: a script that reads the refusal of a held lock reads `Another command holds the lock of this project` where it read `Another generator`; a hook or a script that runs `docs`, `sdk` or `depcruise-config --write` while a generator runs now waits for it, five seconds at most.
To move: a Prisma datasource that lists no `schemas` is given its list by hand before `generate repository` adds the schema of a context to it.

**A rule of `ddd-ts-kit check` says everything about itself in its own file.** Its default severity, the explanation `ddd-ts-kit explain` shows and whether `check --clean-only` runs it were three tables keyed by the rule id, beside the rule; they are fields of the rule, required by the compiler, and the tables are gone. A rule that reads one source at a time now receives that source and answers what it finds, and the checker walks the sources: such a rule can ask for the config, the place of a file and a source it imports, never for the other sources, so `ddd-ts-kit check-file` and `ddd-ts-kit check` cannot disagree on it unseen. No rule id, message, severity or output changes, with one exception: when a file of a published language declares the same version of an integration event twice and another file declared it first, `events/defined-in-published-language` reports the second declaration against its own file, where it named the other one.

For who writes a rule of the kit: `CONTRIBUTING.md` says what a rule file holds (#905).

**What `generate` leaves to decide refuses until it is written, and its spec says so.** A generated stub answered a success that did nothing: the handler of a command that changes an aggregate answered 204, the reader of a query 200 `{}` for any identifier, an event handler, an integration handler and a projection let their fact through, the translator of `generate acl` answered an empty record, and each generated spec held a green test of it ("completes without answering anything", "sends no command until the policy is written"). Each now throws `undecided('what "confirm order" does')`, a helper of `@ddd-ts-kit/kernel` that names what is left to decide (`UndecidedError`, code `NOT_IMPLEMENTED`): a route answers it 501 with nothing of its message (`NOT_IMPLEMENTED: 501` joins the default error mapping of `@ddd-ts-kit/http`), a command that records a fact whose reaction is not written fails, a delivery to a handler or a projection that is not written fails. The spec holds one running test that says so, to replace by the first real test, beside the `it.todo` of the behaviour, so `test:coverage` stays green right after each generator. The fake of a query reader implements the port alone, where it extended the adapter of the infrastructure, and a plain query gets the spec of its reader. `generate e2e` writes a spec that is green as generated too: when the use case it drives through a route, or the handler of the event that starts it, still refuses, the scenarios that reach it are held by `pending(...)` of `@ddd-ts-kit/testing/e2e`, which passes while their assertion fails and fails them once the code is written, and a note names the file that refuses. The spec of a use case a job starts is written as before and fails until the use case is written, which the note says.

**A generated policy refuses everybody until its rule is written.** The stub was `allows(actor) { return isAuthenticated(actor); }`, under a spec titled "refuses a caller nobody identified" that asserted `true`. It answers `false`, and its spec holds that test and the `it.todo` of the rule; the case that restated the permission and the name of the declaration is gone. The use cases of its permission that are still as generated are written again to ask it about an element, never about their command or their query: the birth of an aggregate asks about the aggregate it builds, a query about what it read, and a handler that still refuses holds a `TODO(domain)` where it will ask, once the element is loaded. In a declared project the spec of such a birth or query says that the policy refuses its holder, beside the `it.todo` of the actor it lets through.

**`generate gateway` binds the upstream contract to a refusal that `ddd-ts-kit todo` lists.** The contract was bound to `{}` in the platform module and in the platform of the handler specs, with no marker: the first call failed with a `TypeError`. It is bound to a factory that throws `undecided(...)`, under a `TODO(platform)` that says what to bind there. The in-process adapter takes the contract as `private readonly`.

**Smaller fixes of `generate`.** `generate projection` receives the read model of the same name when `generate read-model` wrote it already: the port in the constructor and the fake in the spec in a declared project, the name of the port in the `TODO` of the other styles. `generate property` notes the install to run when it adds `fast-check` to `package.json`. A command that adds a table to the file of the tables of a context reports that file once, as updated, where it was also listed as skipped. `generate vocabulary` notes that the dead code check names its file until something reads it. A process manager is named after its concept in the generated code (`orderFulfilment`), where `process` shadowed the global of Node. The refusal of `generate e2e --event` names the contexts that receive the event and never proposes that a context consume the event it publishes; `generate acl` says to change the relationship of an upstream that is declared already. A statement on several lines that a generator adds first in a marked region is set apart from the statement above the region, as the lint of a generated project asks.

To move: nothing is required, a project keeps the files it has. A use case generated before and not written yet still answers a success: to make it refuse, end the body of its `execute` (or of `handle`, of the `read` of a generated `InMemory<Query>Reader`, of the `@On` method of a projection) with `throw undecided('what "<use case>" does');`, imported from `@ddd-ts-kit/kernel`, and replace the generated test that asserts the empty success by `await expect(...).rejects.toMatchObject({ code: NOT_IMPLEMENTED });`. A policy still as generated (`return isAuthenticated(actor);`) lets every authenticated holder of the permission through: write its rule, or `return false;` until then. A gateway contract still bound by `builder.bind(<Name>Contract).toValue({});` in `src/platform/composition/platform.module.ts` fails at its first call: bind the implementation of the upstream there. A spec that compares `DEFAULT_ERROR_MAPPING` whole gains the entry `NOT_IMPLEMENTED: 501`.

**An `onFailure` hook that throws no longer breaks the outbox relay.** `OutboxRelay` drops what its `onFailure` hook throws: a tick goes on with the other records of its batch, where it stopped after the first failed publication, and a started relay no longer leaves an unhandled rejection at each tick, which ended the process under the default policy of Node. `@ddd-ts-kit/kernel` gains `safely(observe)`, which runs a hook, a logger or a meter and keeps its failure to itself; the hooks of the four brokers, the recorders of the scheduler and of the job queue, and the aspects are written with it, with no change of behaviour (#902).

**A record held for order is postponed, not failed: `outbox_failed` counts failures only.** Under `ordering: 'per-key'`, the relay stored a record that waits behind a failed one of its key through `markFailed`, with the code `OUTBOX_HELD_FOR_ORDER`: `stats().failed` and the gauge `outbox_failed` counted it, so one failed publication on a key of three records read as three failures. The `OutboxStore` port gains `postpone(id, until)`, which puts a claimed record back until `until` untried: the claim is not counted as an attempt, the code of its last failure stays, and a record that is published, dead or was never claimed is left alone. The relay holds a record back with it, and no longer keeps in memory how many claims each record spent waiting. The in-memory store and the stores of Knex, Drizzle, Prisma and TypeORM implement it, and `outboxStoreContract` of `@ddd-ts-kit/testing` gains three cases that prove it, and one more assertion: a claimed record carries the end of its lease as `nextAttemptAt` (#902).

To move: an `OutboxStore` of your own implements `postpone(id, until)`: on a pending record with at least one attempt, one attempt less and `nextAttemptAt` set to `until`; `outboxStoreContract` says the rest. `HELD_FOR_ORDER` is no longer exported by `@ddd-ts-kit/events`, and no record carries `OUTBOX_HELD_FOR_ORDER` as its `lastErrorCode` any more: drop the filter of an alert or of a query that left it out. A fake outbox handed to `unitOfWorkContract` or `eventStoreUnitOfWorkContract` returns `nextAttemptAt` with each record of `claimBatch`. A Prisma client fits the delegate of `PrismaOutboxStore` as before.

**A tick of the outbox relay fails with its first error.** When the store failed in the middle of a batch, `OutboxRelay.tick()` marked what had gone out in a `finally`: a store that could not mark it either replaced the error of the tick with its own, and the first failure was never seen. The tick now rejects with its first error, and the publications it could not mark are told to `onFailure` as `{ kind: 'tick', code }` (#902).

**An outbox relay started again before its `stop()` resolved keeps one loop.** `OutboxRelay.start()` called while the last tick of a `stop()` that was not awaited is still in progress (a hot reload, a hand-over of leadership) started a second loop beside the first, for ever: two ticks ran at once and the store was claimed twice per interval. It now waits for that tick and runs its first tick after it, so ticks never overlap (#902).

**A circuit only listens to the calls its current state let in.** A slow call let in while the circuit was closed, and that answered once it was half-open, closed it while the trial call was still running: traffic went back to a dependency that was still down. The same call failing late opened the circuit again and started `resetAfterMs` over, and a failure of a call let in before the circuit opened counted in the circuit closed since. The outcome of a call now goes to the state that let the call in, and decides nothing once the circuit left that state: only a trial call closes or reopens a half-open circuit. The options, `CircuitOpenError` and the transitions `onStateChange` reports do not change (#903).

**An aspect answers a wrapper and leaves the instance it is given alone.** `aspect(instance)` answered the instance itself with its methods replaced: two aspects put around one instance were one object carrying both advices, and whoever had kept the instance was advised too. An aspect now answers a wrapper of the same class, a proxy in front of the instance, as it already did for a frozen one: `instanceof` and `private` members keep working, a method runs with the wrapper as `this`, a field read or assigned through the wrapper is the field of the instance, and nothing is added to the instance. An aspect that advises no method still answers the instance itself, and a method decorator of `@ddd-ts-kit/aspects/decorators` still wraps the method of the instances of its own class. The bindings of a container, `aspects(...)`, `ownPolicy` and `defaultPolicy` of a generated project already keep what an aspect answers and need nothing (#903).

To move: keep what the aspect answers (`const rates = policy(new HttpRates())`) where the code applied an aspect and went on with the instance it had. A class wrapped by an aspect that keeps its state in hard-private members (`#name`) throws a `TypeError` at its first call, since such a member is not reached through a proxy: write `private name`, which `clean/no-hash-private` of `@ddd-ts-kit/eslint-plugin` does.

**`cached` keeps the entries of each port of each context apart, and counts a cache that fails.** The key of an entry was the class name, the method and the key of the call: two adapters of one class name in two contexts, or two instances of one class bound under two ports, read each other's entries. The key now holds the context and the port the instance is bound to (its class name when it has no port), then the method and the key of the call. An object that has neither a port nor a class name, an object literal for one, is refused when it is wrapped, with an `AspectNotAllowedError` that names the method: pass `{ token }` or `{ className }` as the second argument of the aspect. A read or a write the cache fails is still a miss, and is now counted as `cache_errors_total`, labelled `operation`, `context`, `class` and `method`, on the new `metrics` option or on the metrics of the aspect runtime (#903).

To move: nothing for an instance wrapped without context and without port, whose key does not change. The entries of an instance bound through `aspects(...)` of the composition root are read under their new key: the old ones expire with their `ttlMs`.

**A value object compares and freezes all it holds, and its props hold values only.** `ValueObject.equals` answered true for values that differ: two different `Map`, `Set`, `RegExp` or `URL`, a `Date` and an empty record, a list and a record of its indexes, and a value object holding a value object of another class with the same props. It now asks a nested value object its own `equals`, so the class counts at every depth, tells a date, a list and a plain record apart, reads `0` and `-0` as one number, and throws a `TypeError` for a value it cannot compare instead of finding two of them equal. A value object keeps a copy of its props, frozen in depth, with its dates copied: the list, the record or the date it was built from, and what `toJSON()` hands out, no longer change it; props that hold themselves are refused. The props are a `ValueObjectProps`: each one a primitive, a `Date`, a value object, or a list or a plain record of those (`PropValue`); a `Map`, a `Set`, a function, an entity or `unknown` does not compile. `StoredFile` is a `type`, so that a value object holds it. A `Date` cannot be frozen: a getter that hands one out still hands the date the value object keeps.

To move: a value object whose props hold a `Map`, a `Set`, a function, an entity, `unknown` or an instance of another class holds its content as plain data instead (a list of pairs for a `Map`, a list for a `Set`, the text for a `URL` or a `RegExp`). A record nested in the props is declared as a `type`, not an `interface`, as the props themselves already were. Code that changed a list or a record of the props in place (`this.props.lines.push(..)`) builds a new value object.

**The building blocks of `@ddd-ts-kit/kernel` behave as they say.**

- `FixedClock.now()` answers a date of its own at each call: changing the date it answered, or the one it was built with, no longer moves the clock. The anonymous session and a system session answer a date of their own as `issuedAt`.
- A `StateMachine` keeps a frozen copy of its declaration: a declaration changed after `defineStateMachine` is not followed, and `describe()` hands lists that cannot be changed. `next` and `can` throw `InvalidStateMachineError` for a name that is not a transition of the machine, where the runtime threw a `TypeError`.
- `InMemoryEventStore.append` stores its whole batch or nothing.
- `InMemoryCommandBus.execute` and `InMemoryQueryBus.execute` reject whenever a handler fails and never throw, with or without a middleware.
- `KitCodes` names `ForbiddenTransition` (`FORBIDDEN_TRANSITION`, the default refusal of a state machine) and `InvalidFileUrlExpiry` (`INVALID_FILE_URL_EXPIRY`), and `errors/known-code` knows both.
- `idempotent` rejects with an `AggregateError` of both failures, the one of the handler first, when the handler failed and its mark could not be released; the caller saw the failure of `release` alone.
- `unwrap` of an `Err` that holds no `Error` throws with what it held as the `cause`.
- `InMemoryProcessStore` keeps apart two instances whose name and id join to one text (`billing:dunning` with `invoice-1`, `billing` with `dunning:invoice-1`).
- `Object.keys` of a refusal lists its `code` alone: its `name`, its `facts` and the names it exposes are out of enumeration, so a spread or a structured logger no longer writes them. `error.name`, `error.facts` and `toJSON()` are unchanged.
- `withActor(context, actor)` answers a context without the elevation of the context it was given: like the session, the elevation goes with the actor it was opened for.

**`InMemoryEventBus` rethrows the failure of a single handler as it is, and its `failures` option is removed.** `publish` runs every handler, then rejects with the failure of the one handler that failed, so its class and its `code` reach the caller: a `ConcurrencyError` is answered 409, where the `AggregateError` that wrapped it by default was answered 500. Several failures still come together in an `AggregateError`. The type `EventBusFailures` and the option `eventBusFailures` of `kernelModule`, `createTestApplication` and `createTestBuses` are removed, and `init` no longer writes them.

To move: replace `new InMemoryEventBus({ failures: 'as-thrown' })` by `new InMemoryEventBus()` (`src/platform/events/in-process-events.ts` of a generated project), and remove `eventBusFailures: 'as-thrown'` from the worlds (`test/worlds/*.world.ts`) and from any `kernelModule`, `createTestApplication` or `createTestBuses`. A test that expected an `AggregateError` from `publish` for one failed handler expects the failure itself.

**`stampUpdate` takes the scope and the clock only; the form that took the stored stamp is `restamped`.**

To move: replace `stampUpdate(stamp, scope, clock)` by `restamped(stamp, scope, clock)`. `stampUpdate(scope, clock)` is unchanged.

**The tenant of a request is checked the same way for every access model, and `init` turns it on in a project with tenants.** `@ddd-ts-kit/auth` has a `TenantBoundAuthorizer` that goes around any authorizer, roles, attribute policies, relationships, OpenFGA or one of the project, and around a `SignedInGrantsAuthorizer` placed in front of it: what the model allows is refused with `TENANT_MISMATCH` when the request targets a tenant the actor does not belong to, something that is not a tenant id, or another tenant than the one the work runs in, and what the model lists is kept to one tenant (`all` becomes `filter { tenantId }`, or stays as it is under `rowsConfinedBy: 'stores'` where the repositories confine every statement to the tenant of the work). `RoleBasedAuthorizer` decides on roles alone: its options `tenantOf` and `crossTenantRoles` are gone, and it refuses them at construction (`AuthorizationSetupError`), so that a project that still passes them starts with an error rather than without the rule. `init --tenancy shared-table` writes the bound authorizer around `createAuthorizer()` for the four values of `--authz`, and gives the guard of `--di manual` the execution scope, so the tenant of the work reaches the authorizer there too. `authorizerContract` of `@ddd-ts-kit/auth/testing` has two more cases, which every authorizer runs: bound to tenants, what it allows is refused in the tenant of somebody else, and it never lists everything. See the section Tenants of `packages/auth/README.md`.

The tenant of a context is refused when it is not a text: `tenantOfContext` hands `context.tenantId` as it came, and a number, a list, an object, `null` or an empty text is no tenant id. Absent, the request targets no tenant, as before.

`passportPrincipal` refuses, with an error that names the mapper, a user the strategy authenticated and for whom `actorOf` answers something that is not an actor (no `attributes`, no `roles`, nothing at all): the request fails instead of going on as nobody.

`PolicyAccess` refuses with `AuthorizationSetupError` a policy whose `allows` answers neither a boolean nor a decision, a promise included: `allows` is synchronous, and the error names the policy instead of reading as a refusal of the actor.

The Passport bridge refuses an empty credential with `InvalidCredentialError`, as `JwtAuthenticator` does: `passportAuthenticator` before the strategy runs (`MALFORMED_TOKEN`), and `passportPrincipal` when the strategy fails a request whose `Authorization` header is there and empty. A credential that was presented and is not acceptable is refused, only an absent one is anonymous.

To move: replace `new RoleBasedAuthorizer({ roles, tenantOf: tenantOfContext, crossTenantRoles })` by `new TenantBoundAuthorizer({ model: new RoleBasedAuthorizer({ roles }), crossTenantRoles })`; `tenantOf` moves with it and defaults to `tenantOfContext`. A role of `crossTenantRoles` is now read from the roles of the actor as its credential states them: take the `systemRole` out of that list, a system actor acts in the tenant of its work. When a `SignedInGrantsAuthorizer` wraps the model, the bound authorizer goes around it.

To move: in a project of `init --tenancy shared-table`, wrap the authorizer where it is bound, `authorizer: new TenantBoundAuthorizer({ model: createAuthorizer(), rowsConfinedBy: 'stores' })` in `src/platform/auth/authorization/authorization.ts` (in `src/platform/composition/create-platform.ts` under `--di manual`, where `UseCaseProtection` and `PolicyAccess` also take `scope`), or run `ddd-ts-kit init --force` and keep these two files.

To move: a custom `tenantOf` is typed `(request) => unknown`; nothing to change in one that answers a text or `undefined`.

To move: make an `allows` declared `async` synchronous, and load what it awaited in the handler, before it asks `Access`.

To move: an `actorOf` given to `passportPrincipal` answers a whole actor (`id`, `type`, `roles`, `attributes`) for every user the strategy lets through.

To move: a client that sent an empty `Authorization` header, or an empty credential, to call as nobody leaves it out.

**The guard of the plugin is an entry file and the modules beside it, eighteen of them new, with no change of behaviour.** `plugin/hooks/guard.mjs` keeps the modes of the hooks and the order in which the rules are asked; what it called moved as it was to modules beside it, each opening with what it holds (the hook input, the project, the scope of a worker, the rules on a written file, on a shell command, on git and on a story, the changes held outside a scope, the session briefing), and the state of one call is one object. No rule, no message and no decision changes, and the plugin ships as the files of `plugin/hooks`, as before. A project has nothing to do.

**A generated project is formatted by Biome 2.6.8.** `init` pins `@biomejs/biome` 2.6.8, the version the kit and the example run, and the `$schema` of the `biome.json` it writes names it.

To move: nothing is required, a project that stays on 2.6.6 keeps working; to follow, `npm i -D -E @biomejs/biome@2.6.8` and set the `$schema` of `biome.json` to `https://biomejs.dev/schemas/2.6.8/schema.json`, then `npm run format`.

**A run left behind no longer writes into the run that took its job: the lease of a background job is a claim of its own, never held twice.** A lease was `{ id, attempt }`, and the attempt number comes back: `release` gives it back and `retryDead` starts it again. A job that ignored its signal when its worker stopped went on behind with the very lease of the next claim, so its late `saveCheckpoint` or `reportProgress` was accepted and the next attempt resumed from a stale checkpoint. Every store now counts the claims of a job apart from its attempts and never gives one back, and `JobLease` is that fence, a value object the store mints at each claim (`JobLease.ofClaim(id, claim)`) and hands with the job (`ClaimedJob.lease`): `InMemoryJobStore`, `KnexJobStore`, `DrizzleJobStore`, `PrismaJobStore`, `TypeOrmJobStore` and `RedisJobStore` alike. `ClaimedJob.attempt` still says which attempt the run is. `jobStoreContract` gains two cases, a job released and a job revived are claimed under a new lease and the run of before is not heard, and asks of every claim the lease it hands (#900).

To move: the table of the background jobs gains a column, `claims`, an integer that is not null and defaults to 0. Write the migration before the new version runs, `alter table <schema>.background_jobs add column claims integer not null default 0`: by hand on Knex (`createJobTable` writes it for a new table only), generated from the table of the package on Drizzle and TypeORM, and on Prisma after adding `claims Int @default(0)` under `attempts` in the `BackgroundJob` model, as `prisma/jobs-and-processes.postgresql.prisma` shows it. Workers of the version before keep running over the migrated table, and Redis needs nothing. Code that wrote a lease by hand (`{ id: job.id, attempt: job.attempt }`) passes `job.lease`, the one the claim handed; a spec builds one with `JobLease.ofClaim('job-1', 1)`. A `JobStore` of your own counts the claims of a job at each `claim`, never moves that count back, hands `lease: JobLease.ofClaim(id, claims)` with each `ClaimedJob`, and holds its reports to `lease.claim` where it held them to `lease.attempt`: run `jobStoreContract` on it.

**A queue of the `QueueWorker` no longer stops when an attempt ends while its depth is counted.** A worker given `metrics` asks the store for the depth of a queue after it claimed; an attempt that ended during that count asked the queue to claim again and was not heard, so with the default concurrency of 1 the queue ran one job and no other, with no timer left to wake it. A wake-up that comes while a queue fills is now kept, and the queue fills once more after (#900).

**Kafka and Redis Streams take one `startFrom`: `'beginning' | 'end'`, default `'beginning'` on both.** The option had two vocabularies with opposite defaults: `'earliest' | 'latest'` on Kafka (default `earliest`), `'new' | 'beginning'` on Redis Streams (default `new`), while NATS always delivers the whole stream. A consumer deployed after its publisher replayed history on Kafka and NATS and missed it on Redis Streams. A new consumer group now starts at the beginning of what its topics or streams hold on the three, and `startFrom: 'end'` skips it. The former words are refused at construction with `StartFromRefusedError` (`START_FROM_REFUSED`), whose message names the word that replaced them; no alias is kept. On Redis Streams a group the server lost while its stream stayed is created again at the beginning too: what the stream still holds is delivered again, where it was skipped.

To move: on Kafka, write `startFrom: 'beginning'` for `'earliest'` and `startFrom: 'end'` for `'latest'`; a bus that passed neither changes nothing. On Redis Streams, a bus that passed `startFrom: 'new'`, or no `startFrom` and counts on a new group skipping what its streams already hold, passes `startFrom: 'end'`; without it a consumer name that has no group yet reads the whole stream at its first start (the groups that exist keep their position). `startFrom: 'beginning'` on Redis Streams stays as it is and can go.

**The NATS bus waits 30 seconds for the acknowledgement of a publication by default, as RabbitMQ and Kafka do.** `publishTimeoutMs` of `NatsEventBus` defaulted to 5000 where the two other brokers that take the option default to 30000: a publication the stream had not acknowledged was rejected with `PUBLISH_NOT_ACKNOWLEDGED` six times sooner on NATS.

To move: pass `publishTimeoutMs: 5000` to `NatsEventBus` to keep the former bound.

**Redis Streams hands each handler the events of its type on a stream several types share.** With a `streamOf` that maps several event types to one stream, `RedisStreamsEventBus` gave every handler of the stream every entry, whatever its type, and `describeTopology()` kept the first type only. A handler now receives the events of the type it subscribed to, as on Kafka with `topicOf`; an entry of a type the consumer never subscribed to is acknowledged unhandled, and `describeTopology()` lists every type (#901).

**RabbitMQ bounds every confirmation it waits for with `publishTimeoutMs`.** Only a publication was bounded: the copy of a failed message to its retry or dead queue, and each copy of `replayDead`, waited for ever on a broker that stopped confirming (a disk alarm), so the delivery held its prefetch slot and `close()` never returned. The three paths now share one bounded confirmation: a copy that is not confirmed in time hands the message back to its work queue, `replayDead` rejects with `PUBLISH_NOT_CONFIRMED` and leaves the message dead, and `close()` returns (#901).

**Kafka's `assertTopology()` resolves for every caller when a subscription is added while the group joins.** A subscription made before the coordinator answered the previous join replaced the promise the earlier callers were waiting on, so their `assertTopology()` never resolved and a composition root that awaited it before listening never started. A member now holds one wait at a time, shared by whoever asked during the join (#901).

**A message whose handlers all unsubscribed is kept for the next handler the same way on the four brokers.** It is never acknowledged, never sent to the dead destination, reported as no failure and never delivered again on the spot. RabbitMQ requeued it at once and NATS refused it without a delay, both in a hot loop until the consumer was gone; Redis Streams counted each redelivery and buried it as `ATTEMPTS_EXHAUSTED` without a handler having seen it. RabbitMQ now sends it to the retry queue with its `x-attempt` unchanged, NATS refuses it with `retry.delayMs`, Redis Streams leaves it pending with that delivery taken off its counter, and Kafka goes on holding its partition until a handler subscribes. It counts as no attempt, except on NATS, where the server counts each delivery (#901).

**An aggregate shows a read-only `version` and `record`, and nothing else of what its store manages.** `AggregateRoot.version` was a public writable field and `pullEvents()` a public method that drains: an adapter, a mapper and a use case could all write the concurrency token or empty the events. The version an aggregate was loaded at and the events it has yet to announce now sit behind functions of `@ddd-ts-kit/kernel` that the infrastructure calls: `loadedAt(aggregate, version)`, `recordedEventsOf(aggregate)`, `takeRecordedEvents(aggregate)`, with `optimisticUpdate` and `appendChanges` moving the version themselves. They are keyed process-wide, so an aggregate built by another copy of the kernel is loaded, saved and followed the same, and what is no aggregate is refused with a `TypeError` instead of being stored as nothing. `EventSourcedAggregate` records in the same place: one list, no second one. The version is no longer an enumerable field: spreading, serialising or comparing an aggregate does not see it. `@ddd-ts-kit/testing` reads the events for a spec: `recordedBy(aggregate)` reads and leaves them, `withoutRecordedEvents(aggregate)` hands the aggregate with none, and `given(...).when(...)` no longer empties the aggregate it is given. `InMemoryRepository` saves through `optimisticUpdate` and loads through `loadedAt`, as a real adapter does. A generated mapper declares the two directions inside `aggregateMapper(...)` and never writes a version: `toDomain` answers the aggregate loaded at the version of its row.

A unit of work that rolls back puts the aggregates it saved back as it found them: at the version they were loaded at, with the events its saves had taken, ahead of what they recorded since. The same instance can be saved again; it used to keep the version of a row that no longer existed and to have lost its events, so a retry failed with a `ConcurrencyError` no writer had caused. `unitOfWorkContract` proves it on every ORM. `InMemoryUnitOfWork` undoes nothing, as before, and leaves the aggregates in step with what the fakes stored; a unit of work of your own that undoes nothing says so with `unitOfWorkOver(transaction, { rollsBack: false })`.

To move: `aggregate.version = row.version` no longer compiles (`TS2540`). In a generated mapper, wrap the object in `aggregateMapper({ toDomain, toRow })` of `@ddd-ts-kit/kernel` and let `toDomain` return `Aggregate.rehydrate(...)`: the repository adapter stays as it is. In an adapter that rebuilds the aggregate itself, `return loadedAt(Aggregate.rehydrate(row), row.version)`; each ORM package exports both functions too.
To move: `aggregate.pullEvents()` no longer compiles (`TS2339`): in a spec, `expect(recordedBy(aggregate)).toEqual([...])`; in a builder that discards the events of its arrangement, `return withoutRecordedEvents(built)`; in infrastructure of your own that dispatches, `takeRecordedEvents(aggregate)`.
To move: `domain-events/dispatched-on-save`, in `ddd-ts-kit check` and in `@ddd-ts-kit/eslint-plugin`, now reports a call of `takeRecordedEvents(...)` in `application/` or `infrastructure/` of a context, where it reported `.pullEvents()`.
To move: an in-memory repository generated with `--orm none` wrote the version itself: generate it again (`generate repository <context> <Aggregate> --force`), or save through `optimisticUpdate` and load through `loadedAt` as the new one does.
To move: `optimisticUpdate` takes an aggregate, not a `{ id, version }` object: a hand-written fake that saved a plain object passes its aggregate.
To move: code that read `version` from a spread or a JSON of an aggregate (`{ ...order }`) reads `order.version`.

**Inside the CLI, each ORM is one member that answers what the commands ask of it.** Nothing changes in what `init`, `generate`, `merge-trunk`, `verify-merge` and `db:generate` write or say. What used to be a comparison on the name of the ORM in some forty files is now asked of `ORM_MEMBERS` (`packages/cli/src/orm`): how the migrations of the ORM follow those of a trunk (renamed after its last one by the migration tool of knex, Prisma or TypeORM, generated again under drizzle-kit), where the tables of a context are declared and what the schema index says of their names, and how the generated code reaches the database. A capability an ORM does not have is absent from its member, and the compiler lists what a new member has to answer.

**A key added through `redact` is hidden whatever its case, by every logger that redacts.** `createPinoLogger({ redact: ['iban'] })` writes `[redacted]` for `iban`, `IBAN` and `Iban` alike, at the top of a line and one level below, in the fields of a line, of a child and of `fields`, as `createWinstonLogger` does. The three redacting loggers ask one function of `@ddd-ts-kit/kernel`, `hiddenKeys(added)`, whether a field name is hidden: one of `CREDENTIAL_KEYS` or an added name, without case. `StdoutLogger` of `@ddd-ts-kit/aspects` takes `redact` too. Around a pino instance of your own, `PinoLogger` and `correlationMixin` take the list given to `credentialRedaction`: `new PinoLogger(instance, { redact })`, `correlationMixin(fields, redact)`. `loggerContract` of `@ddd-ts-kit/testing` proves it for a logger declared with `redacts: true`, whose `createLogger` then receives `redact`.

**`Logger.flush()` ends nothing, on every logger of the kit.** The port says so now: an entry logged after a flush is written like the others, and a later flush waits for it in turn. `WinstonLogger.flush()` resolves once winston has handed each of its transports every line logged so far, ten seconds at most for a transport that does not answer, and leaves the logger open, as `PinoLogger`, `StdoutLogger` and `InMemoryLogger` do. Ending is a verb of its own, `WinstonLogger.end()`: it ends the winston logger, resolves once each transport has finished, and is final. `loggerContract` holds every logger to an entry logged after a flush being written.

To move: nothing for a logger on the console, which is what `init --logger winston` generates. A project whose winston transports still hold lines they took (the `File` transport, until its file is closed) and that leaves the process by itself after `app.stop()` (`process.exit()`) calls `await logger.end()` first, on the `WinstonLogger` its composition root built: `flush()` no longer closes the file. A `Logger` of your own that dropped what was logged after a flush now writes it, or fails the flush case of `loggerContract`.

**Each ORM package saves an aggregate in one call: `saveAggregate`, and `saveTenantAggregate` for a table every tenant shares.** A repository adapter used to carry the optimistic-concurrency plumbing itself: `optimisticUpdate`, an insert that ignores a taken key, an update guarded by the version, the audit stamps, the tenant on the inserted row and in the condition of the update. `@ddd-ts-kit/knex`, `@ddd-ts-kit/drizzle`, `@ddd-ts-kit/prisma` and `@ddd-ts-kit/typeorm` now each export the two functions, which take where the row lives (a table, a model, an entity) and one save: `{ aggregate, row: Mapper.toRow(aggregate), scope, clock }`. The row is inserted at version 1 with its creation stamp the first time, then updated while it still holds the version the aggregate was loaded at; a taken key or a row that moved is a `ConcurrencyError`, a value another row holds a `UniqueViolationError`, as before. `saveTenantAggregate` writes the row in the tenant of the work in progress and confines its update to that tenant. Both are made of `saveAggregateRow` of `@ddd-ts-kit/kernel`, which an adapter over another store can call with its own two statements.

A generated repository, those of the identity preset included, now declares its table, its mapper and its lookups, and saves in that one call: no `insert`, no `update`, no `Versioned<Aggregate>` type, no stamp. On Knex it names its table once (`const TABLE = { schema, table }`) and reads it through `tableIn(database, TABLE)`, which `@ddd-ts-kit/knex` now exports, or `tenantTable` on tenant data. In a multi-tenant project, `tenancy/scoped-statement` reports an aggregate saved with `saveAggregate`, which names no tenant, and reads a Prisma model handed to `saveTenantAggregate` as confined.

To move: nothing has to: a repository written on `optimisticUpdate` works as before. To shrink one, replace its `save`, `insert` and `update` by `await saveAggregate(<database>, <table>, { aggregate: saved, row: Mapper.toRow(saved), scope: this.scope, clock: this.clock })` (`saveTenantAggregate` where it spread `tenantScopeOf` and an own-tenant condition; on Prisma the first argument is the model alone, `this.database.client().<model>`), then drop the `Versioned<Aggregate>` type and the imports left unused. Keep a `try` around the call where the save translated an error of the database. A repository with no lookup of its own can be generated again: `ddd-ts-kit generate repository <context> <Aggregate> --force`.

**A command of `ddd-ts-kit` declares itself once, and `check` reads the options of one of its modes at a time.** What was said of a command (its name, its options, its usage, the lock it takes) lived in several places joined by its name; it is one declaration in the file of the command, which the entry, `--help`, the usage a refused argument is answered with and `docs/guides/commands.md` read. `--help` and `--help --json` print what they printed, but for the lines of `check`. What changes for who runs the CLI:

- `ddd-ts-kit check` is five commands under one name, each with its own options and its own usage line: the check of a project, `--baseline write|prune`, `--clean-only <dir>...`, `--commit-size` and `--self`. The mode whose option comes first on the command line runs. An option another mode declares is refused with the reason of the mode asked, and the usage line of that mode as the fix. The refusals that change:
  - `check --baseline write|prune` beside `--rule`, `--changed-since`, `--explain` or `--clean-only` said `--baseline write judges every rule on every file.` with `Run it without --rule, a path, --changed-since, --clean-only or --explain.`; it says `check --baseline does not take --rule: it judges every rule on every file.` with `ddd-ts-kit check --baseline write|prune`. The same answers `--format`, which was read and ignored, `--self`, which ran instead, and `--commit-size`, `--staged` and `--strict`, which the parser refused (`Unknown option '--staged'.`).
  - `check --baseline write src` said `--baseline write judges every rule on every file.` with the same fix; it says `check --baseline does not take a path: it judges every rule on every file.` with `ddd-ts-kit check --baseline write|prune`.
  - `check --clean-only --changed-since <ref>` said `--clean-only compares with no ref.` with `Run it without --changed-since: it judges the directories given as they are, outside a project and its history.`; it says `check --clean-only does not take --changed-since: it judges the directories given as they are, outside a project, its history and its baseline.` with `ddd-ts-kit check --clean-only <dir>... [--rule <id>]... [--format text|json|github|gitlab] [--explain]`. The same answers `--baseline`, `--commit-size`, `--staged`, `--strict` and `--self`.
  - `check --commit-size --rule <id>` (and `--format`, `--changed-since`, `--explain`, `--baseline`, `--clean-only`, `--self`) said `Unknown option '--rule'.` with the four lines of `check`; it says `check --commit-size does not take --rule: it measures what is about to be committed and runs no rule.` with `ddd-ts-kit check --commit-size [--staged] [--strict]`.
  - `check --self --rule <id>` (and `--format`, `--changed-since`, `--explain`, `--baseline`, `--clean-only`, `--commit-size`, `--staged`, `--strict`) replayed the fixtures and ignored the option; it says `check --self does not take --rule: it replays the fixtures shipped with the CLI, whatever the project.` with `ddd-ts-kit check --self`.
  - `check --staged` or `check --strict` without `--commit-size` said `Unknown option '--staged'.` with the four lines of `check`; it says `--staged is an option of check --commit-size.` with `ddd-ts-kit check --commit-size [--staged] [--strict]`.

  An option no mode knows is still answered by the parser (`Unknown option '--nope'.`), with the usage line of the mode asked, or the five lines of `check` when none is. The usage of `check` follows: `--self` has its line and leaves the first one, and the line of `--clean-only` shows what it has always accepted, `--format text|json|github|gitlab` and `--explain`.
- An option that takes one of a few values is held to them by the parser, in one sentence: `Unknown value "<value>" for --<option>.` with `Use one of: <values>.`. It replaces `Unknown gate "<value>".` (`acceptance --gate`, `story --gate`), `Unknown kind "<value>".` (`story-scope --kind`), `"<value>" is not a form error-factories moves a project to.` (`error-factories --to`) and `Unknown --baseline "<value>".` (`check --baseline`). Such a value is refused before the command reads the project.
- An unknown command is answered with the commands in the order of `--help`.
- A refusal read as JSON, and the package manager its fix is written for, follow `--json` and `--cwd` as the commands read them: `--cwd=<dir>` counts, a `--json` after `--` does not.

To move: a script that matched one of the sentences above matches the new one; the exit code, 2, is the same. A script that ran `check --self` or `check --baseline` with an option they ignored drops the option: the command line exits 2.

For who writes a command of the kit: `CONTRIBUTING.md` says what a command file holds (#918).

**A domain event has a rank in its aggregate and an identity that follows from it, and a read model applies every event one command records.** A `DomainEvent` said its name, its instant and its aggregate, and nothing told two events of one aggregate apart: `stampOf` invented `<name>:<aggregateId>`, so of two events recorded at the same instant a read model kept the first and answered `stale` to the second, whichever the alphabet put last, and always under a fixed clock. The aggregate now gives each event it records its rank in its history, from 1 (`rankOf(event)`), and the identity of the event is `eventIdOf(event)`, `<name>:<aggregateId>:<rank>`: nothing is drawn, so the event a save dispatches and the same event read back from its stream are one. `stampOf(event)` of a domain event carries that identity and, as `version`, the rank: the rows of one aggregate follow its history, not the clocks, and the read model contract of `@ddd-ts-kit/testing` proves it on every store. What invented an identity reads it: `EventSerializer` stores an event under `eventIdOf(event)` and gives the event it reads back the rank of its stream, the side table behind `storedStampOf` is gone, and a projection fed by the event store and by the saves stamps both with `stampOf(event)`.

`NamedDomainEvent('<name>')`, the base of every generated event, carries what every event says: the id of its aggregate and its instant. An event with no fact of its own is `class InvoiceIssued extends NamedDomainEvent('billing.invoice.issued') {}`, built `new InvoiceIssued(invoice.id, now)`; one that carries facts declares them after the two and hands those to `super`. The id of the aggregate is kept as text there and nowhere else, so an aggregate keyed by a number hands its id as it is. `generate domain-event`, the events of the identity preset and the pages that show an event follow.

A save moves the version of an aggregate to the rank of the last event it recorded, and by one when it recorded none, where it moved by one whatever was recorded: the next event of the aggregate ranks after every one before it, across saves and loads. `optimisticUpdate` computes it, so every repository adapter follows without a change, and the `version` column of a table keeps its rows: a version only has to grow. The version of an event-sourced aggregate was already the rank of its last event.

To move: an event class that extends `NamedDomainEvent(...)` no longer compiles (`TS4115`, `TS2554`): in its constructor, drop `readonly` before `aggregateId` and `occurredAt` and write `super(aggregateId, occurredAt)` where it wrote `super()`; a constructor left with those two parameters alone is deleted. A class that implements `DomainEvent` itself, with `static readonly eventName`, stays as it is.
To move: `storedStampOf(event) ?? stampOf(event)` no longer compiles (`TS2724`): write `stampOf(event)`, and `rankOf(event)` where the code read `stamp.version` of a domain event.
To move: `stampOf(domainEvent, version)` no longer compiles (`TS2554`): a domain event brings its own version. A key that the domain events of several aggregates write has no single history: stamp it `{ eventId: eventIdOf(event), occurredAt: event.occurredAt }`, and the instants decide as they did.
To move: a spec that builds a domain event by hand and hands it to a projection or to `EventSerializer.serialize` is refused with `has no rank: no aggregate recorded it`: say where the fact stands, `ranked(new InvoiceIssued('inv-1', now), 1)`, or let the aggregate record it and read `recordedBy(aggregate)`.
To move: one event object recorded by two aggregates, or twice, is refused (`already stands at rank`): build an event per fact.
To move: `new EventSerializer(types, { ids })` no longer compiles (`TS2353`): drop `ids`. An event store already holding events needs no migration: its rows keep the id they were stored under, the new ones are stored under `<name>:<aggregateId>:<rank>`, and both are read back with the same stamp, the rank of the stream. An `EventStore` adapter of your own that keeps the id in a `uuid` column changes it to text before the first append of this version.
To move: a read model fed by the domain events of state-stored aggregates holds rows stamped without a version. They need no migration: against such a row the instants decide, as before, until an event of this version writes it. Rebuild the read model if two events of one instant may still meet an old row. A read model fed by the event store keeps its rows as they are: the version of a row was already the rank of its event.
To move: code that counted the saves of an aggregate by its `version` (a spec expecting `2` after two saves) reads the rank of its last event instead: a save that records three events moves the version by three.

**RabbitMQ's `replayDead` bounds every wait with `publishTimeoutMs`, not only the confirmation of its copies.** On a broker that stopped answering, opening the confirm channel of the replay and taking the next message of the dead queue (`get`) waited for ever, so the replay never returned. Both requests now reject with `BrokerUnavailableError` of reason `REQUEST_TIMEOUT`, as a request of the Kafka bus does, when the broker has not answered within `publishTimeoutMs`; the message stays in the dead queue, and the replay can be run again once the broker answers (#901).

**A scheduled job runs its next occurrence when the lock of the previous one cannot be released.** A `singleInstance` job keeps the lock of an occurrence until the next one, and lets it go then. When that release failed, a lock server that did not answer for instance, the next occurrence was not run: it was recorded `failed` with `JOB_LOCK_UNAVAILABLE`, although its own lock could be taken. The release is now at best: a lock that cannot be released ends at its time to live, as it would have had the process stopped, and the next occurrence takes its own lock (#900).

**A `start()` of the scheduler asked while a `stop()` is in progress begins once the stop ended.** `InProcessJobScheduler.stop()` waits for the occurrence a job is handling; a `start()` asked meanwhile followed the job again at once, and the occurrence in progress armed its own timer when it ended. The job then had two timers, every wake-up armed two more, and the next `stop()` cancelled one of them: the other fired later and ran an occurrence after the scheduler had stopped. A start or a stop now runs whole before the next one begins, so a start asked during a stop finds every job asleep, and each job has one timer at a time (#900).

**Each refusal and each question of the guard of the plugin opens with the id of the rule that took it.** The message reads `ddd-ts-kit [worker-scope]: You build the context "ordering": ...`, `ddd-ts-kit [held-changes]: Your commands, or another session, changed files outside your scope: ...` or `ddd-ts-kit [governed-file]: biome.json holds the rules or the pipeline ...`, on Claude Code, Codex and Copilot alike, where it used to open with `ddd-ts-kit: `; the sentence after the id is unchanged. A report to the conductor, an issue or a deviation can cite the rule by its id. Inside the guard, each chain of rules is now a table of rows `{ id, applies?, reason }` asked in its order, with no other change of answer. A project has nothing to do; a script that read the message by its `ddd-ts-kit: ` prefix reads `ddd-ts-kit [<id>]: ` now.

**The guard of the plugin keeps what a worker changed outside its scope in three steps, with no change of behaviour.** `plugin/hooks/held-changes.mjs` notes the state before code the guard cannot read (`note`), compares it at the next call (`settle`, which answers whether the worker is clear, held, or not compared yet, with the reason that refuses the call and what to tell it) and drops the note when a new run of a builder starts (`release`); these three alone write the two state files of a worker, and the entry of the guard alone says what goes with a decision. No rule, no message and no decision changes. A project has nothing to do.

## 0.114.1

**Version 0.114.0 was tagged and never published: 0.114.1 carries what it announced.** The release run stopped before the publication, when it attested the tarballs with the bill of materials: the file had no `serialNumber`, the field the attestation reads to recognise CycloneDX. The bill of materials now carries one, a new `urn:uuid` at each release. No package exists at 0.114.0 on the registry: a project that follows the kit goes from 0.113.2 to 0.114.1, and the line `To move:` of 0.114.0 applies to that step.

## 0.114.0

**The repository moves to the `ddd-ts-kit` organization: `github.com/ddd-ts-kit/ddd-ts-kit`, and the site to `ddd-ts-kit.github.io/ddd-ts-kit`.** The packages keep their names on npm. GitHub sends the old address of the repository to the new one, so a plugin already installed from the marketplace `gbourgeat/ddd-ts-kit` keeps updating; the old address of the site leads nowhere. `init` now writes the marketplace `ddd-ts-kit/ddd-ts-kit` into the settings of a new project, and the links of the generated files and of the rule documentation name the new address.

To move: in `.claude/settings.json` and `.github/copilot/settings.json`, replace `gbourgeat/ddd-ts-kit` by `ddd-ts-kit/ddd-ts-kit` in the marketplace of the kit, and replace any link to `gbourgeat.github.io/ddd-ts-kit` by `ddd-ts-kit.github.io/ddd-ts-kit`.

**Each published tarball is attested by GitHub, with where and from which commit it was built and with the bill of materials of the release (CycloneDX), which the GitHub release also carries.** `gh attestation verify <tarball> --repo ddd-ts-kit/ddd-ts-kit` checks the provenance, and with `--predicate-type https://cyclonedx.org/bom` the bill of materials; `SECURITY.md` says how. The provenance npm shows on each version is unchanged.

**A patch version never breaks, and the release enforces it: what each version may hold before 1.0, the ranges a project holds, how to upgrade and what 1.0 will guarantee are in [Versions and stability](docs/versioning.md).** A change that asks a project to act (a `To move:` line) now ships only in a new minor version; the ranges `init` writes (`^0.x.y`) take patches alone, so a break reaches a project only when its range is changed.

## 0.113.2

**`ddd-ts-kit merge-trunk` reads back the lines of both sides it keeps in a generated region, and merges the region declaration by declaration when those lines would mix the two sides.**

What you see. Your branch and the trunk conflict inside a generated region of a TypeScript, JavaScript or Prisma file (the tables of a context, the handlers of a module). `merge-trunk` keeps the lines of both sides of each conflict, and until now it committed the region whenever its brackets paired, exit 0, `generated registry: the lines of both sides kept`. After a hand edit inside the region that could be wrong: your branch adds a column above `version` in the table of the orders and stores an aggregate below it, the trunk adds a column at the same place, and the column of the trunk was written in the new table (on Knex the project still type-checked). From this version:

- a column, an argument or a statement of one side is no longer written inside a table, a function or a call of the other;
- a table one side removed and the other only moved does not come back, and a table is not written twice;
- a comment stays above the declaration it was written above, and a constant a side added under a table stays below that table when the other side moved it;
- a chain or a call written on several lines keeps its lines when the other side added one that shares some of them.

Three things can happen where the two sides conflict in such a region.

1. Nothing changes: the same file and the same report line as before, whenever the lines of both sides hold each declaration of the two sides whole and once, none above one it reads; the order of the lines of both sides is otherwise kept. Everything the generators write alone is in this case.
2. The region is merged declaration by declaration, and the report says `generated registry: the declarations of both sides kept, each one whole`: the table one side added is kept whole, the one a side changed or removed while the other left it alone follows that side, the declarations stand in the order of the side that alone changed it, and what a side alone added stands after the declaration it follows on that side.
3. The merge stops, exit 1, on one hunk per declaration the two sides do not agree on, the rest of the region being merged. The hunk holds each version of the declaration whole: ``the two sides do not agree on `orders` in the region `tables`: for each, write the one declaration that keeps the intent of both, whole, or remove it.`` Write the declaration once with what both sides meant, `git add` the file, then `npx ddd-ts-kit merge-trunk --continue`. This is what the example above now gives: one hunk on the table of the orders, with the version of each side, and the new table whole below it. The same holds for a table one side removed and the other changed. When a region has to be merged this way and each side set its declarations in an order of its own, nothing is written in the region and the hunks git wrote stay, as since 0.113.1.

When. Each conflicted region whose three sides the kit reads with certainty is read back, declaration by declaration, a comment belonging to the declaration it stands above. The lines of both sides are kept when the region they give holds, for each declaration, what the three sides merge into: the one a side added, changed or removed while the other left it as the base holds it, the one both wrote alike, and for one both changed the lines the kit keeps of that declaration merged alone (what git merges of its three versions and the lines of both sides of each conflict left). The order of the lines of both sides is kept, with one rule: a declaration that reads another one stands below it, as on the side that wrote it. The lines are not kept when a declaration names, in its code, one that stands below it in the region they give while every side that holds the two sets it above; a function a side wrote above the one it calls is as that side wrote it. A comment both sides wrote, word for word, above the declaration each added is kept once, above the first, as before. Blank lines are not compared: the lines of both sides keep one of each run, so a comment a side set apart from its declaration by a blank line stands right above it. In the `imports` region the lines are kept when they bring the same names from the same modules as the statements of both sides.

Three stops are new.

- A rename against a change, where the lines of both sides were right: one side gives a table another name by hand and the other side adds a column to it by hand (you rename `payments` to `invoices`, the trunk adds `paidAt` to `payments`). The kit cannot tell a declaration given another name from one replaced by another, so it leaves the table the trunk changed as one hunk, the rest of the region merged, and says so: `If a declaration of the side that removed it is this one under another name, write the change there and remove the hunk.`
- A declaration one side removed and the other started to read: one side removed a declaration the other left alone, and that other side wrote or changed a declaration that now reads it. Nothing is written in the region and the hunks git wrote stay: ``the region `tables` holds a declaration one side removed and that a declaration the other side wrote reads``; keep the one removed, or write the other without it.
- A declaration that would stand above one it reads: when the region merged declaration by declaration would set it there while the sides set it below, nothing is written in the region and the hunks git wrote stay: ``the region `tables` holds a declaration that would stand above one it reads once the two sides are merged``; write the region in the order that holds for both.

Limits.

- A merge git settles with no conflict is never read back: where git itself sets a column in the wrong table, nothing reports it.
- A region the kit does not read with certainty is merged by lines, as before, whatever its conflicts look like: one that holds a regular expression, a constant and a type or an interface of one name, the signatures of one function, one statement written twice, a region written inside it, or that a side does not hold once. So is a region in which a side holds lines that end no statement (entries of a list, statements written without `;`), whether the two sides differ on them or not.
- Two edits of one line are both kept, as before: each side adds an argument to a call written on one line, and the call stands twice.
- Statements that declare no name (a call, a registration) have no name to be paired by: one a side removed and the other changed is kept as changed, and a comment a side wrote above one may stay above its neighbour.
- Inside one declaration both sides changed, the lines of both sides are kept unless a conflict there breaks a statement written on several lines. The kit sees such a statement when it holds a bracket open from one line to the next; when a line starts with `|`, `&`, `?`, `:`, `.`, `+`, `-`, `*`, `/`, `=`, `satisfies` or `as` (three dots start an entry of their own); when a line ends with `=`, `+`, `-`, `*`, `|`, `&`, `?`, `:`, `.` or `=>`; when it is a block comment; or when a line starts with `@`, does not end with `;` and has a line under it. In a schema of Prisma, only the bracket and the block comment. Another way of writing a statement on several lines is not seen.
- Inside one declaration both sides changed, the lines of a conflict stand ours first, then the trunk's, as before: a line one side added under a line the other changed can stand above it, and a line one side removed and the other changed is kept as changed.
- A declaration both sides changed, one of them by setting a comment above it apart by a blank line, can be left as one hunk where the lines of both sides were right: git aligns the conflicts of the file otherwise than those of the declaration merged alone, and the kit then does not read the two as the same (4 in 12000 conflicts measured).
- Two import statements that name one module, one wrapped on several lines and the other not, are both kept, and a name can then be imported twice, as before.
- What a declaration reads is found by name, in its code, comments and strings left out, and no scope is read. A read is the name as a whole word: in an expression, in a type (`typeof orders`), spread (`...orders`), as a shorthand property (`{ orders }`). A member of another value is not a read (`other.orders`, `other?.orders`), nor a member the code declares under that name: a key (`orders: 1`), a member of an interface or of a type, a method or an accessor, a field of a class, a member of an enum. A declaration that binds the name itself is taken to read no outer declaration of that name at all: a parameter, with or without a type or a default, the parameter of an arrow (`orders =>`), a local `const`, `let`, `var`, `function` or `class`, a destructured binding, a catch clause, a label, an alias of an import or an export. A real read written beside such a binding is therefore not seen, and the region is merged as before this change.

To move: nothing.

## 0.113.1

**`ddd-ts-kit merge-trunk` keeps each table whole when both sides added one to the same context.** Two branches that each stored an aggregate in one context each add a table to its tables file, at the same place. git sets the two side by side and keeps the lines they share once, their last ones, and the merge then kept "the lines of both sides" of the conflict: the tables file it committed, exit 0, held two tables with the closing lines of one (`TS1005 '}' expected`), on the four ORM: the tables file of the context on Drizzle and on TypeORM, `create-<context>-tables.schema.ts` on Knex, `prisma/schema/<context>.prisma` on Prisma, the context flat or laid out in modules. The schema index was right, and still is.

The lines of both sides are still what a conflict inside a generated region keeps: the report says `generated registry: the lines of both sides kept` and the region is written as it was before this change, in every case but two. The first: the region those lines give does not pair its brackets, the case above. The second: in one conflict, two different statements that each hold a bracket open across several lines open on the same line or close on the same line (two `platform.commands.register(` written on several lines), a line the union keeps once; a chain written on several lines with no bracket across them is not seen; a statement both sides added alike does not count, it is kept once as before. In these two cases the region of a TypeScript, JavaScript or Prisma file is merged declaration by declaration instead, from the three sides of the file. The declaration each side added is kept whole; one both added alike is kept once; one a side changed or removed while the other left it as the base holds it follows that side; one both changed takes the merge of its lines, as git merges a file, when they merge without a conflict: a line one side removed stays removed. The declarations both sides hold stand in the order of the side that changed their order, ours when neither did, and what a side alone adds stands after the declaration it follows on that side, or first when it opened the region there. The report then says `generated registry: the declarations of both sides kept, each one whole`, in a dry run too, and `generated registry: the declarations of both sides kept, each one whole, and the lines of both sides kept` when another region of the file kept the lines of both sides.

What the kit does not merge this way is left to you. A declaration both sides wrote differently (two tables of one name with different columns, one of them with one more column included, a table both changed whose lines do not merge, a table one side changed and the other removed) is one hunk that holds each version whole, the rest of the region being merged, and the report names it when both sides hold it: ``the two sides do not agree on `invoices` in the region `tables`: for each, write the one declaration that keeps the intent of both, whole, or remove it.`` In the cases that follow nothing is written in the region, the hunks git wrote stay, those of a region written inside it too, and the report says why and what to write, each declaration of both sides whole, once, in most cases, where it said `both sides only add lines: keep both`: a bracket that does not pair, a regular expression, a region written inside it, two declarations of one name on one side, a side that does not hold the region once; a statement that declares no name (a call written on several lines) which a side changed or removed; lines that end no statement (entries of a list, or statements written without `;`) on which the two sides differ; two statements with no declared name that open alike, one holding every line of the other, which nothing tells from one statement written twice; declarations both sides set in two different orders; a default export on each side, written `export default` or `export { name as default }` on one line, a file having one (another spelling, `export { default } from`, a list on several lines, is not seen, and a line of that shape in a comment or a template literal counts); merged lines that would not read back as the declarations merged.

## 0.113.0

**`ddd-ts-kit check` reports a read model store that the list of the read model tables does not answer for (`persistence/read-model-listed`).** The application checks the tables of its read models when it starts, and `npm run db:read-models` before a deployment, by the stores `src/platform/database/read-model-tables.ts` lists and no other: a store written by hand and never listed was checked by nothing, in silence. The new rule, an error, reads the stores of the tree and reports each one the list neither holds under its context (itself, a class that extends it, or the name a file gives it when it re-exports it, `export { A as B } from` or `export * from`, one level), nor names in `NOT_LISTED`, nor leaves out by a comment between the markers of the file that holds `<context>: <Store>`. Its fix gives the import and the entry to add, the entry alone when the list still imports the class, and for a store the list cannot build, what stands in the way. A store is a class of a context, tests aside, that is not abstract and extends `DrizzleReadModelStore`, `KnexReadModelStore`, `PrismaReadModelStore` or `TypeOrmReadModelStore`, directly or through classes of the project, wherever they are declared. It also reports an entry of the list whose class the file neither imports nor declares, whose import leads to no file, or whose class another context declares; a line of `NOT_LISTED` whose class is gone or whose store `LISTED` answers for; a `LISTED` whose entries it cannot read (spread, or built by a call); and, once, a project on one of the four ORM that holds stores and no list. It does not judge: an abstract class; a store in memory or in a search engine, and a class directly over `TableReadModelStore` of the kernel; a store of the tests; a class declared in a function or in a `namespace` block, and a class expression that has no name of its own (one that has is read under that name); a base that is not the name of the store of the kit or of a class of the project: a namespace (`kit.KnexReadModelStore`), an import alias, a call (`mixin(KnexReadModelStore)`); of two classes of one name in one context, which one an entry names; whether a class that extends a store reads the same table; the reason a comment gives; what a package exports (`ddd-ts-kit explain persistence/read-model-listed`, [docs/concepts/cqrs.md](docs/concepts/cqrs.md#every-table-checked-at-the-start-and-before-a-deployment)).

A comment that leaves a store out counts only between the markers `init` writes in the file, those of `LISTED` being its place: `init --force` keeps what those markers hold and nothing else, a pair of markers added by hand included, and a comment written elsewhere was lost at the next one, the store then listed. `ddd-ts-kit check <files>` now reports a finding when a file it is repaired in is among those given, not only the file it sits on: an entry removed from the list is reported by the pre-commit hook with the list alone staged. The other rules whose finding names such a file report it the same way: `authz/declared` and `authz/policy-asked` when the module file or a policy of the handler is given, `events/consumer-idempotent` when a module file of the context is, `declarations/port-adapter-wired` when a file that wires the context is. That last rule named every file of the platform and `main.ts`; it now names the module files of the context of the adapter and the files of the composition root that import a file of that context, so a check of an unrelated file of the platform stays quiet. The checker reads what a class extends past a type parameter whose constraint or default holds an object type (`class Totals<Row extends { id: string }> extends Store<Row>`), which it read as extending nothing: every rule that reads a base class now sees that one.

`init` finds the stores by the same reading as the rule, on the sources as the checker reads them and no longer by a regular expression over class declarations. It now reads every source of a context, not its `infrastructure/persistence/` alone, follows a base class declared anywhere under the source root, skips the tests, and no longer takes a class written directly over `TableReadModelStore` for a store kept in a table. It lists a store whose constructor takes `Persistence['database']` or carries `private readonly`, which it named in `NOT_LISTED`; a store its file exports as its default, or does not export, is named there instead of getting an import that does not compile; a list that still imports a class gets its entry back without a second import. Its note says why a store cannot be built, and to write the class that builds it beside the store, in a file of its own, where `init` lists it and `init --force` keeps it: the note of 0.112.0 said to write it in the list file, where `init --force` deletes it.

To move: run `npx ddd-ts-kit check --rule persistence/read-model-listed`. For each store it reports, add to `src/platform/database/read-model-tables.ts` the import and the entry its fix gives (`npx ddd-ts-kit init` writes them), or leave the store out with a comment that holds `<context>: <Store>` and the reason, between the markers of `LISTED`; move there a comment of that kind written elsewhere in the file. For a store the list cannot build, the fix names what stands in the way and gives no entry: write beside the store, in a file of its own, `export class Listed<Store> extends <Store>` with a constructor `(database: <Type>)` or `(database: <Type>, scope: ExecutionScope)` that calls `super(..)`, run `npx ddd-ts-kit init`, which lists that class, then remove the line `'<context>: <Store>'` from `NOT_LISTED`. A project on 0.112.0 that declared such a class in the list file itself, as the note of 0.112.0 said: move the class beside its store and import it before any `init --force`, which rewrites the file outside its markers and would delete it. A project generated before 0.112.0, which has no list: commit, then run `npx ddd-ts-kit init --force`.

**A generated project is formatted by Biome 2.6.6, scans its code with `github/codeql-action` 4.39.3 and runs on the OpenTelemetry JS SDK 0.301 (3.1 for its stable packages).** `init` pins `@biomejs/biome` 2.6.6, the version the kit and the example run, and the `$schema` of the `biome.json` it writes names it. The workflow of `--ci-extras codeql` pins `github/codeql-action/init` and `github/codeql-action/analyze` to the commit of 4.39.3. `init` writes `@opentelemetry/sdk-node`, `@opentelemetry/exporter-trace-otlp-http` and `@opentelemetry/exporter-metrics-otlp-http` at `^0.301.0`, `@opentelemetry/auto-instrumentations-node` at `^0.83.0`, and `@opentelemetry/sdk-metrics`, `@opentelemetry/resources`, `@opentelemetry/sdk-trace` and `@opentelemetry/context-async-hooks` at `^3.1.0`, the versions `@ddd-ts-kit/tracing` is tested with: a range of `^0.300.0` never reaches 0.301. The peer ranges of `@ddd-ts-kit/tracing` do not change, so a project that stays on 0.300 keeps working.

To move: nothing is required, a project that stays on these versions keeps working; to follow, `npm i -D -E @biomejs/biome@2.6.6` and set the `$schema` of `biome.json` to `https://biomejs.dev/schemas/2.6.6/schema.json`, then `npm run format`. A project with `.github/workflows/codeql.yml` replaces `9b3254085494b55a0f7c4c2b3d2d52cc712ce370 # v4.39.1` by `33d7b85da1a04171e211befe2c739303b9a4c066 # v4.39.3` on both lines. For OpenTelemetry: `npm i @opentelemetry/sdk-node@^0.301.0 @opentelemetry/exporter-trace-otlp-http@^0.301.0 @opentelemetry/exporter-metrics-otlp-http@^0.301.0 @opentelemetry/auto-instrumentations-node@^0.83.0 @opentelemetry/sdk-metrics@^3.1.0 @opentelemetry/resources@^3.1.0`, and `npm i -D @opentelemetry/sdk-trace@^3.1.0 @opentelemetry/context-async-hooks@^3.1.0` when the project has them.

**On Prisma, two test runs started together in one project no longer break each other's client (`ddd-ts-kit prisma-client`).** `npm run db:client`, which `pretest`, `pretest:e2e`, `pretypecheck` and `prebuild` run, was `prisma generate && prisma migrate diff ... -o generated/schema.sql`: two runs at once (two `npm run test:e2e`, a type check beside the tests) both removed and wrote `generated/prisma`, and one failed on `EEXIST` or `ENOENT`, or read a client the other was rewriting. `init` now writes `"db:client": "ddd-ts-kit prisma-client --schema prisma/schema"`. The command runs the same two steps, one run of the project at a time (the lock `.ddd-ts-kit/prisma-client`, waited for up to ten minutes, taken over once the run that holds it has ended), and writes nothing when the client and `generated/schema.sql` are current: generated from the same files of the schema, the same `prisma.config.ts` and the same `prisma` and `@prisma/client`, and still there. What they were generated from is kept in `generated/prisma-client.sha256`; removing `generated/` generates them again. The limits: the version of a generator of another package (a `generator` block other than the client of Prisma) is not part of what is compared, so upgrading it alone generates nothing: delete `generated/prisma-client.sha256` then; and of what the generators write, only the existence of their `output` folders is checked, not their content. `init` adds `.ddd-ts-kit` to the `.dockerignore` it writes: a lock that an interrupted run left in the folder would make `prebuild` in the image wait ten minutes for it.

To move: in `package.json`, set the `db:client` script to `ddd-ts-kit prisma-client --schema prisma/schema` (`--schema prisma/schema.prisma` for a project that still keeps its schema in one file), and add a line `.ddd-ts-kit` to `.dockerignore`.

**Two contexts may hold a table of the same name on Drizzle and on TypeORM.** `ddd-ts-kit generate read-model billing InvoiceSummaries` then `generate read-model shipping InvoiceSummaries`, or two aggregates of one name stored in two contexts, or the identity preset beside a context that holds `accounts`, wrote a schema index (`src/platform/database/schema.ts`) that named the same constant twice: the project did not compile, and on Drizzle the migration `db:generate` wrote, like the test database, left out the tables of the second context without a word. The two tables never met in the database, each being in the schema of its context, and they still do not; Knex and Prisma were not concerned. The index now settles the name: the context that held it first keeps it, and the second is listed under a name that carries its context, `export { invoiceSummaries as shippingInvoiceSummaries } from` on Drizzle beside `export { invoiceSummaries } from` for the first; on TypeORM `generate` imports the second table it creates as `import { invoiceSummaries as shippingInvoiceSummaries }`, and after a merge that leaves one name imported twice a person writes that alias. The tables file of a context, its stores and its repositories keep the name of the table. The same holds for a table that bears the name of one the index declares itself, `jobs`, `outbox`, `processes`: on Drizzle the aggregate `Job` of a context compiled, and its table was never created, the constant of the index hiding it; it is now listed as `billingJobs`. The name the second table takes is one nothing holds: where `shippingOrders` is the table `shipping_orders` of a context, or `shippingSchema` the schema constant of the context, it is `shippingContextOrders`, then `shippingOrders2`.

What is settled, on Drizzle. A name two tables files of contexts export, each its own table, or one the index declares itself: each command that writes the index (`generate`, `init --force`, `merge-trunk`) writes the lines by name the whole index lacks, not only those of the context it works for, in the `// ddd-ts-kit:schemas` region, one name a line. What is compared is a symbol, the file that declares it and its name, each file by the path it is read at, a context laid out in modules (its tables file in `shared/`) as a flat one: two tables files that re-export one table of the shared kernel hold one symbol, whether one names the file through the alias of the project and the other by a relative path, which `export *` brings as before, and nothing is written nor said. Where the index gives a shared name to nothing yet, the context it re-exports first keeps it; a generator leaves it to the other context only for the name its command brings, and `merge-trunk` gives it to the table the trunk exports under it when the kit settles it, whatever the order of the index and whatever the layout of a context on either side: each side is read as its commit lays its contexts out, flat or in modules, so a table that moved to `shared/` on one side is the same table on the other, and the merge says nothing of it unless a line still names the old place. A name that has a value in a tables file, a table beside the type of its rows (`export const invoices` and `export type invoices`), an enum and the type of its values, a class and an interface, is exported from it with a plain `export { ... }` line, which carries the type too; `export type { ... }` is written only for a name that is a type and no value in that file. `default` is never settled. After the lines are written the kit reads the index again: every value of every file it re-exports whole must be exported as a value under a name, or the lines are taken back. The sentence `lists the name ... as ...` is printed for each line that was written.

What is only said. `generate` and `init --force` compare what the index gave before the command with what it gives after: on Drizzle the names it exports as values and the table each one exports (a name it exports as a type only is not compared), on TypeORM the entities `entities` lists, as far as the kit reads them. A value a file exports by name, which the index exported before under that name or another (`export *`, `export { a } from`, `export { a as b } from`) and would export under it no more, an entity listed no more, or a name that exported one table and would export another, everything the index re-exports read with certainty, leaves the index as it stood before the command: the comparison is made once, when every generator of the command has run, on the state the command ends in. The index is listed under `left` and in `skipped` of the report, never in `updated`, and the command exits 3. One note names every name concerned, with the file that gives it, and says what would have been lost or moved: `` the name `archived`, which 'src/legacy/tables.ts' gives the index, would be exported by no line after it (a table still exported under another name is not seen: the kit compares names) ``, the file being the one the line of the index names, or the package, `` `orders`, which named the `orders` of '<a>', would name the `orders` of '<b>' ``; `generate` gives the lines it wrote, to write by hand, when it wrote some, and ends with what leaving them out costs when the `export *` line of a context is among them (its tables are listed nowhere, no migration will create them); `init --force` gives none: the line that keeps the name, or what keeps several, belongs in the `// ddd-ts-kit:schemas` region, which the rewrite keeps, and until it is moved there every `init --force` leaves the index as it stood. A table `generate --force` drops from a tables file it writes again whole is said in a note, on Drizzle and on TypeORM (where the index, which still imports it, does not compile), and the command exits as it would without it: the index is not left for that. A tables file that is a symbolic link gets no such note: the kit does not read it. A name that did not compile before, two `export *` bringing it, exported nothing: settling it is no such change. `generate` refuses, before it writes anything, a table whose name the tables file of the context already exports from another file. `ddd-ts-kit init --force` writes the index again from its template, which drops what a team wrote outside the `// ddd-ts-kit:` regions; it leaves the index as it stood on disk, with one note, when that would lose a name the index exports, or give it to another table, everything the index re-exports read with certainty, and when the part outside the regions holds something it does not read with certainty (on Drizzle an `export` it does not answer for or a module re-exported whole it does not follow; on TypeORM an entry of `entities` the rewritten list lacks, unless it is a constant the index builds by calling a function imported from a package of the kit: that one is taken for a line of a template and goes with the rewrite, as before) and the rewrite would drop a line written there. Apart from that rewrite, no command removes a line of the Drizzle index: the line of a table that is gone is a compile error to fix by hand. On TypeORM no command removes or renames an import of the index: `generate` only adds the import of the table it creates, under a name of its own when its name is taken.

On Drizzle, `ddd-ts-kit merge-trunk` settles the names the two sides share between tables files of contexts, in lines of the shape the kit writes, and says so under `automatic:`, in a dry run too, which reads the files the merge reads, each file the merge writes as it writes it, a file left to a person as the text it is handed; a configuration both sides changed, conflicted in the tree the dry run reads, is read as a resolution keeping the contexts of both sides would read it, the branch's with the contexts of both sides; a dry run that cannot say what the merge would settle, the configuration still unread or the files of the tree not read, says so only when the two sides give one name to two tables, and exits as it would without it. The dry run writes nothing, not even a temporary copy of the tree. On Drizzle, a line or an import of the merged index that names the place a side held a context's tables file at, which the merged tree no longer holds because the other side moved the file (`context-layout` laying the context out in modules), is not written again: the index is left as the merge wrote it, a compile error as before, and the report says each such line, in the dry run too: `` `export { orders } from '...'` names '<old place>', which the merged tree no longer holds: billing's tables file is now '<new place>'; write that path in the line``. While such a line is there, the kit writes no name nor any other line of that merge, and says it once. A file counts as moved only when the merged tree holds no file at its old place. When it holds both, one side having laid the context out in modules while the other stored a table flat, the context has two tables files, and on Drizzle what follows applies; a file counts as a tables file only when it declares a value of its own, so a flat file that only re-exports the one of `shared/`, or an empty one, is none. When the two files declare no name in common, the merge goes on as any merge. When they declare one (the schema of the context first), the kit writes no name, nor any other line of that merge, and says it once: it names the two files and the names both declare, and says what must hold once a person made them one file, the one of `shared/`: every table of the flat file there, on the schema it declares; for a table name both declare, the one of the two files the trunk's index exports it from, under that name or another, keeps it (the sentence names that file and the name the trunk gives it) and the other takes a new name in every file that imports it; a schema constant both declare is kept once, the tables of the flat file built on the one of `shared/`; the flat file and the `export *` line that names it gone, every other import and line of the index pointed at `shared/`; then a commit and `npx ddd-ts-kit init --force`. The report still names each table hidden and each name moved, as in any merge. When the merge stops on a conflict, the sentences about the names come at `--continue`, once; the dry run gives them in advance. A name the trunk exports keeps naming the table of the trunk when the line that gave it to another table on the branch is one the kit wrote, one name a line; any other shape (a line by hand with several names, a module that is no tables file of a context) is not repaired. Whatever it wrote, the report then says, the dry run as the merge: each table a side had within reach, still in the merged tree, that the merged index exports under no name, with its file and the name that hides it; and each name of the trunk or of the branch that names another table after the merge, when the table it named is still re-exported whole (`export *`) by the merged index. When the kit does not read a side or the merged index with certainty, cannot write the index, or would give a name of the trunk to another table, it writes nothing and says why, with the lines to write by hand only when it cannot write the index: a file it does not read gets what must hold and no line, a name of the trunk no line either. An error while it settles the names is said in the report and never leaves the merge in progress. On TypeORM the merge writes no name of the index: it cannot tell by the code whether two imports of one name are two entities or one. The index is left as the merge wrote it, as before, and each name the region of the imports gives more than once is said once, in the dry run as in the merge: `<index>: imports \`orders\` 2 times (from <file>, <file>); the kit writes no name on TypeORM after a merge: if they are distinct entities, import each but one under its own name and list that name in \`entities\`; if they are one entity, take out the extra import.` `init --force` says it the same way, and writes no name either. Nothing is said when no name is imported twice. On Drizzle, each text the settle of a merge writes in the index that the index did not hold before is recorded in a `Kit-Written:` trailer of the merge commit, and the lost-lines check never counts it as a line of the merge's own, so a line a careless resolution lost elsewhere in the index still stops the merge, as on main; every line the settle takes out is recorded in `Lost-Accepted:` by its file, its side and its text (`<file>@<side>#<hash>`), so it never accepts a loss of the other side at the same place. A `Lost-Accepted:` entry written as `file` or `file:line`, by a person or an earlier version, is read as before.

What the kit reads, on Drizzle. A module the index re-exports whole is the tables file of a context when it resolves to that file, whatever its name looks like; any other file of the project is read for what it is and keeps the names it exports, and a table of a context that bears one of them is listed under the name of its context. In a file it reads a declaration of one name (`export const orders = ...`, a function, a class, an enum, a type), a list (`export { orders }` of a name the file declares at its top level or imports by name), a name taken by name from any module (`export { held as orders } from './tables'`: from a file of the project it reads, what that file exports under it; from a package or a module it does not find, that name, a value unless written as a type), and the files of the project a file re-exports whole. What a file declares or takes by name wins over what a module it re-exports whole brings under the same name, as in the language. When something is not read with certainty and the index lacks a line for a name shared among what was read, the kit writes nothing and a note says what must hold, with no line to copy, `the kit wrote no name in it: ...`; an index without its region gets every line, the `export *` line of the context first. A command prints at most one such note, or the note of an index left as it stood. Nothing is printed when no name is shared among what was read, except when a name a tables file exports is written, as a word of the code, comments and strings left out, in a file of the project that is not read with certainty or in an `export` of the index that is not read: the note gives the line that names it apart.

`ddd-ts-kit init --force` settles a Drizzle index that holds both under one name and says what it settled; on TypeORM it writes no name, and says each name the index imports twice, as the merge does. `drizzle-generate` warns that a migration drops two tables an unsettled index lists under one name, `typeorm-generate` no longer takes the entity of one context for the entity of the same name of another when it warns of dropped tables, an entity imported under an alias through a file of its context or a barrel of it is read as listed, and `verify-slice` stages an index whose only changes are the statements that name the tables file of its context, the entries of what they import, and the line that lets the tables file of another context keep a name it holds and the slice came to share, an import written on several lines included; a line of the platform that only mentions a table of the context leaves the index out.

Limits. The kit resolves a module specifier by the aliases of `ddd-ts-kit.config.json` and relative paths, to a `.ts` file or the `index.ts` of a folder; it does not read `paths` of `tsconfig.json` beyond those aliases, `baseUrl`, nor the `package.json` of a folder, and where the compiler could read something else (a file and a folder of one name, a `.tsx`, a `.d.ts`, a `.js`, an `.mts` or a `.cts` beside or in place of the `.ts`, a folder that holds a `package.json`) the specifier resolves to nothing. On Drizzle a file is not read with certainty when it holds one of these, and while one stands the kit writes no name: two names declared in one statement, a pattern (`export const { orders } = tables`), a value exported (by `export const`, or a constant an export list names) that the file does not build itself, a re-export in disguise the kit cannot equate with what it names: it is the file's own only when it is a literal, an object, an array or a function written in place, or a call or a `new` whose arguments are not one binding alone (unless that binding is a constant of the file given a literal, as `pgSchema(MESSAGING_SCHEMA)`), or a binding or a member of one that the file declares, builds itself and does not export (the event store of the template, `eventStore.head`); any other value is not read: `export const kept = archived`, `const kept = tables.archived; export { kept }`, an alias of a table the file exports itself, a cast (`archived as typeof archived`), parentheses, a `!`, a condition, `same(archived)`, a name exported as a string (`export { kept as 'archived' }`), a `declare` of a value, a default export, a module exported as a name, a name with a character outside letters, digits, `_` and `$`, a regular expression literal or a template that does not close (a division is sometimes read as a regular expression), a `namespace` or `declare module` block, two modules re-exported whole that bring different things under one name, a package re-exported whole, or a module re-exported whole that resolves to nothing. What such a module re-exported whole holds is not looked into: a name it shares with another file through `export *` does not compile, as before, and one a line by name of the index already gives to something else stays hidden without a word. A tables file that is a symbolic link, or that a folder of its path that is a link leads to, is not read: the kit writes no name while one stands and gives it no note of a dropped table either; the note of the file not read says what must hold. That note comes when a name of another tables file is written, as a word, in the text the link points at within the project, as that text stands before the command: a name the same command writes through the link is said at the next command. A link that points outside the project, at another link or at nothing, or through a folder that is a link, is not looked into, as its reader tells it, and the note says it may export every name shared; a target written absolute is inside the project only when its path, as written, lies under the real path of the project, as git tells it. When a file the index re-exports is not read with certainty, the kit gives no line to write: it says which names may be shared and who keeps them. The note names what it does not read and why, the names it may export and the files that hold them, and what must hold: each table of that name needs a line by name in the index, the one that held the name before keeps it (in a merge, the one of the trunk, by its file when the trunk reads it, else as the index of the trunk exports it), each other one takes a name of its own; it is the same note in `generate`, `init --force` and `merge-trunk`, dry or real, and a `--continue` says it again only if it still holds. While a file the index re-exports, or the index itself, is not read with certainty, before the command or after it, the comparison of what the index gave before and after a command never leaves the index: the command exits as before, `0`, and writes what it wrote before. What the index exports after the command is said with that doubt while the index still names something not read after it, and plainly when it names none of it any more. It still says a table of a tables file the command writes again (the note of a table `generate --force` dropped). Each name it would have called lost gets one hedged sentence, `` the name `archived`, which 'src/legacy/tables.ts' gives the index, is exported by no line the kit can read after the command; it may still be exported through 'src/legacy/extra.ts' if it exports it`` (`one of them` for several), naming only what the index still names after the command; when it names none of it any more the loss is said plainly, still in a note, `` the name `archived`, which 'src/legacy/tables.ts' gave the index, is exported by no line after the command ('src/legacy/tables.ts', which the kit does not read with certainty, is no more named by the index)``; and each name moved another, `` `orders`, which named the `orders` of 'src/legacy/tables.ts', may name another table after the command (the kit does not read 'src/legacy/extra.ts')``, or plainly, `` `invoices`, which named the `invoices` of '<a>' by the lines the kit read, names the `invoices` of '<b>' after the command ('<gone>', which the kit does not read with certainty, is no more named by the index)``; a name two files read export different tables under, which the settle does not write while the file not read stands, is said by the note of the settle. A name lost or a name moved leaves the index as it stood, exit `3`, only when everything the index re-exports is read with certainty. Beside the names that file may export, the note says the names shared among what was read in a clause of their own (`orders` is shared by '<a>' and '<b>'; the kit writes no name while '<file>' stands), the keeper of each name on the trunk in a merge, and a name the index declares itself, which hides any table of that name. The kit compares the names the index exports as values, not the tables behind them, and no name it exports as a type only (`export type { ArchivedRow } from`), which `init --force` drops without a word when it stands outside the regions, as before, nor a default export the index re-exports (`export { default as archived } from '@/legacy/tables'`, `export { default } from`), dropped the same way, exit `0`: a table that stays exported under another name, through an alias the kit takes for a table of its own, still counts as a name lost, and the command says so and leaves the index. A table already hidden by a line a team wrote by hand, in favour of a file that is no tables file of a context, is not reported. On TypeORM the kit does not decide by the code whether two imports of one name bind one object, which no reading of the syntax settles (a re-export, an alias, a `new` that returns another object): a merge or `init --force` that leaves a name imported twice gets that name said, and the alias is written by hand, as before. On TypeORM the list of the entities is read as the names between the brackets of `entities`, comments left out: an entry is an entity when a name imported in the index bears it, and a spread or a constant built elsewhere is not followed. `init --force` keeps the lines outside the regions only by leaving the whole index as it stood, in the cases above; any other line written there goes with the rewrite, as before. A settle that `generate` refuses leaves the new tables out of the index until the lines of its note are written. On Drizzle, when the merged tree holds two tables files for a context that declare a name in common, no name of that merge is settled and no line rewritten; `init --force` afterwards gives a shared name to the context the index re-exports first, which may not be the trunk's. A table the index declares itself outside the regions (`export const legacyOrders = pgTable(...)`) is not in what `init --force` compares: it goes with the rewrite without a word, as before, and a name it held may then name the table of a context.

To move: nothing in a project that compiles and whose tables are all created. A project on Drizzle whose index names one table twice runs `ddd-ts-kit init --force` after a commit, which settles each name and says so, unless the note says the index was left as it stood, which says why, then `npm run db:generate <name>` to write the migration of the tables that were left out. A TypeORM project merged with a shared name gets the sentence and writes the alias by hand, as before (`import { orders as shippingOrders } from '...'`, and `shippingOrders,` in `entities`), then `npm run build && npm run db:generate migrations/<name>`. A project on Drizzle that stores an aggregate whose table bears a name the index declares, `Job` (`jobs`) or `Process` (`processes`), compiled on 0.112.0 and never created that table: it runs the same two commands. A script that reads the `Lost-Accepted:` trailers of merge commits now meets entries of the form `<file>@<side>#<hash>` beside `<file:line>` and `<file>`, and a new `Kit-Written:` trailer: it reads them as entries it does not know, or skips them; both come only from the settle of a Drizzle index.

**`ddd-ts-kit verify-slice` stages the list of the read model tables a slice joined.** `generate read-model` adds the store of the read model to `src/platform/database/read-model-tables.ts`, the list the application checks when it starts and `db:read-models` before a deployment. `verify-slice` put that file under "left out, never stage" whatever the ORM, so a worker committed a slice whose read model was absent from the list: its table was never checked, and nothing said so. The file is now staged with the slice when every line changed since `HEAD` belongs to the context, as the schema index is: the import of a store of the context, its entry `['<context>', <Store>]`, read under its alias when another context holds a store of that name, and the name of the context among those an entry may bear. A line is read in the version that holds it, so the list a slice took its own read model away from is staged too, and an import is read by the module it names: the store of the same name of another context, a store of the slice listed under another context, or a package of the kit that bears the name of a context (`@ddd-ts-kit/kernel` beside a context `kernel`) is not of the slice. A list that also holds a change of another context, or of the platform, stays left out: a person decides about it. So does a list that names a context created in the same branch, which `ddd-ts-kit.config.json`, never staged with a slice, does not hold in the last commit: committed alone it would fail `check`, so it waits for the configuration.

To move: nothing. A slice committed without its line in the list gets it back with `ddd-ts-kit init`, which lists the read model stores of the tree.

**A freshly installed project lints again: `dddTsKit()` turns off `@typescript-eslint/no-unsafe-class-instance-assignment`, which typescript-eslint 8.73.0 added to its strict preset.** The rule reports a value used where an instance of a class is expected and that the constructor of that class did not build. A port of the kit is an abstract class its adapters implement, and a payload, an answer or a line of a read model is a class built from a literal: every place an adapter is bound to its port or handed to a handler, every fake and every such literal was reported, in a project `init` had just written and installed from 2026-11-16, the day 8.73.0 was published. The rule has no option, so it is off as a whole: a plain object passed where `instanceof` or the metadata of a decorator is expected is no longer reported by it. The preset names the rule only where the installed typescript-eslint holds it, so a project on an earlier 8.x keeps working, and `standardRules.kitConventions` carries the same line for a configuration composed by hand.

To move: update `@ddd-ts-kit/eslint-plugin` with the kit; nothing to write. A project that cannot update yet and whose `npm install` took typescript-eslint 8.73 adds `'@typescript-eslint/no-unsafe-class-instance-assignment': 'off'` to the rules of its `eslint.config.js` until it does.

## 0.112.0

**`ddd-ts-kit generate file-upload --text <utf-8|single-byte>` writes the upload of a text file, with a spec that sends one that is not UTF-8.** Without the flag the generated controller still declares a document (PDF, PNG, JPEG). With it, the upload is a CSV under the names browsers give one (`text/csv`, `application/csv`, and `application/vnd.ms-excel` stated as `text` in `contentRules`), held to the text rule asked: `single-byte` when the file may be in Windows-1252 or ISO-8859-1 as well as UTF-8, `utf-8` when it must be UTF-8. The spec of the controller, a controller of the kit or a Nest controller, then sends a multipart form through `multipartUploads()` of `@ddd-ts-kit/http/uploads`: under `single-byte` a Windows-1252 file reaches the command byte for byte, under `utf-8` it is answered 415, and under both a workbook under the name of a CSV is answered 415. The spec of the handler stages a CSV. Another value of `--text` is refused with the two it takes. See `docs/concepts/file-storage.md`.

**Breaking: an upload says the text it takes and the content rule of each media type, and a declaration that could receive no file is refused.** Two defects of the content check of `@ddd-ts-kit/kernel` and `@ddd-ts-kit/http`. A text upload passed only as valid UTF-8, so a CSV exported in Windows-1252 or ISO-8859-1 (a bank statement, a spreadsheet) was answered 415: `UploadSpec` and `ContentExpectation` take `text: 'single-byte'`, under which UTF-8 and every single-byte encoding that extends ASCII pass, while a binary file under the name of a CSV is still refused (a signature, a NUL, a control character other than tab, line feed, form feed and carriage return) and so are UTF-16 and UTF-32. The default stays `utf-8`: the bytes cannot say their encoding, and a route that reads UTF-8 must not receive, without a refusal, a file it decodes wrong. The kit never decodes: the handler and the storage get the bytes as sent, and the new `isUtf8(bytes)` of the kernel tells a reader which decoder to take. And `mediaTypes` accepted types the content check then always refused (`application/vnd.ms-excel`, which a browser on Windows sends for a CSV, `application/csv`, `application/octet-stream`): every accepted type now has a content rule, the one of the kit (`contentRuleOf`: a signature for `SIGNED_MEDIA_TYPES`, text for `TEXT_MEDIA_TYPES`, which gain `application/csv` and `text/tab-separated-values`) or the one the upload states in `contentRules`, `text` (text under another name) or `unchecked` (the bytes are taken as they are). A rule stated for a family (`{ 'image/*': 'unchecked' }`) never reaches a type a browser runs when it opens it (`NAMED_ONLY_MEDIA_TYPES`: `image/svg+xml`, `text/html`, `application/xhtml+xml`, `text/javascript`, `application/javascript`): an upload takes one only by naming it. A type with no rule, a family none of whose types has one (`video/*`), an entry that is no media type (`*/*`) and a stated rule that does nothing are refused when the route is declared, by `@Controller`, `defineRoute` and the routes of a Nest controller, with the type and the rules it may state; `FileStaging.uploadUrl` takes `text` and `contentRules`, keeps them in the `PendingUpload` that `confirm` applies, and throws on the same defects (`contentRuleDefects`). The new rule `files/upload-content-rule` of `ddd-ts-kit check` reports them on the line of the type, in a `*.route.ts` or a `*.controller.ts` whose `mediaTypes` and `contentRules` are written as literals. The OpenAPI document says both (`x-text`, `x-content-rules`, and the description of the file). See `docs/concepts/file-storage.md`, "What a route accepts: a content rule for each media type".

To move: run `ddd-ts-kit check --rule files/upload-content-rule` to list the uploads that accept a media type with no content rule; they never received a file of it, and now refuse to start. For each, state the rule: `contentRules: { 'application/vnd.ms-excel': 'text' }` for the CSV of a browser on Windows, `{ 'application/octet-stream': 'unchecked' }` for bytes the route takes as they are, or remove the type. A list built in a constant is not read by the rule: the application says it at start. Add `text: 'single-byte'` to an upload that receives text files which are not UTF-8, and decode them where they are read (`new TextDecoder(isUtf8(bytes) ? 'utf-8' : 'windows-1252')`). A part declared `application/csv` or `text/tab-separated-values` on a route that accepts it, or `text/*`, is now held to the text rule and passes, where it was refused.

**Breaking: `ddd-ts-kit check` reports an adapter the default policy cuts before the slower adapter it calls, rule `aspects/timeout-covers-delegate`.** A new rule, an error at once. It reports one case, the one nobody chose: an `external` or `gateway` adapter left to the default policy of the platform (no `ownPolicy(...)`, no `timeout(...)` of its own; an `@Adapter` that names no kind is `external`) that is given a port, a constructor parameter typed by it, whose adapter states a longer `timeout(<ms>)` around all its methods. Every call the inner adapter would still answer then fails in the outer one first, at the default limit, as a timeout of the outer one. The default limit is the fallback of `OUTBOUND_TIMEOUT_MS` in the configuration of the platform, else `timeoutMs` of `resilience/default-resilience-settings.ts`. The rule reads `@Adapter`, `@Gateway` and the bindings of the container of the kit (`bind(Port).toClass(Adapter).as(kind).with(...)`). An adapter that states its own limit, even a shorter one, chose it and is never reported. The fix is `ownPolicy(timeout(<ms>))` on the outer adapter, or `ownPolicy()` alone when it only hands the call over. Not judged, because the text does not show it: a platform wired by hand (`platform.adapter(...)`); a duration or a kind that is not a literal; an aspect that is a variable, a spread, a call of another name or under `when(...)`; a `timeout(` nested in the options of another aspect; a `@Timeout` on a method; a port or an adapter bound more than once, bound again by `rebind(`, or bound under a condition; a parameter typed by a name the adapter does not import from a file of the project (a type of a package, a declaration of its own file); two ports of one name unless each file imports its own from the file that declares it; an adapter reached through a middle adapter; a default limit that is not one number, or an environment that sets `OUTBOUND_TIMEOUT_MS`; the retries. See "A delegating adapter" of `docs/concepts/resilience.md`.

To move: `npx ddd-ts-kit check --rule aspects/timeout-covers-delegate` lists the adapters to take up; each gets the policy the fix names.

**Breaking: `verify-merge` fails on a migration of a branch that sorts before the last migration of the trunk, on the four ORM, and `merge-trunk --to-land` reorders it on a branch that already holds the trunk.** A push that passed the pre-push hook now stops on such a migration. A branch that lives more than a day holds a migration generated before the last one the trunk gained meanwhile. The migrator of Drizzle then skips it without a word on a database that already applied the later one, and a merge that keeps the journal of the trunk loses its entry; knex, Prisma and TypeORM run it late, so a database that follows the trunk and a new one run one history in two orders. Without a `<commit>`, `ddd-ts-kit verify-merge` now reads the migrations of the working tree against the trunk (the base of the worker, else `origin/HEAD`, else `origin/main`) and exits 1, naming the migration, the last one of the trunk and the command that brings the order right: under drizzle-kit an entry of the journal generated before the last entry of the trunk, or a `.sql` file the journal does not list and the trunk does not hold (`ddd-ts-kit merge-trunk`, or the `meta/` of the trunk then `ddd-ts-kit drizzle-generate --replay` once the trunk is merged otherwise); under knex, Prisma and TypeORM a name that sorts before the trunk's last (`ddd-ts-kit merge-trunk --to-land`). `--warn`, which the pre-push hook of a generated project passes, still softens what a merge lost and never this: the push stops. A working migration (`working-<what-it-does>`) is left out, its place being decided when the branch lands, and what is ordered is what the tool itself takes for a migration, by what it orders it by: every script of the folder of knex and the folders of Prisma that hold a `migration.sql`, by their name, and the classes of TypeORM whose name ends with 13 digits, by that number. `merge-trunk --to-land` on a branch that already holds the trunk used to answer that there was nothing to merge: it now lands the migrations all the same and leaves them to commit. Under drizzle-kit they are replayed; elsewhere those that do not follow the trunk's already are renamed after its last, in their order, the others keeping their name, and a TypeORM class and its `name` follow. It stops, the folder left as it was found so that the same command runs again, when the replay fails or when a later migration of the trunk changes the same table (the stop then says to delete the migration and to generate it again), or when the last file of the trunk carries no number a migration can follow. A rename never takes a number a file of the folder carries already. `--dry-run` says which migrations would move. A database of development, of a preview or shared that already applied a migration under its old name no longer matches (knex refuses every migrate, the migrator of Drizzle and TypeORM run the migration again): the command and the fix of `verify-merge` say to reset it or what to correct, for each tool. `verify-slice` says such a migration apart from what a merge lost: the slice does not fail on it, the push is refused on it. `npm run db:generate <name>` refuses a name a migration of the folder already carries on knex, Prisma and TypeORM too, as it did on Drizzle. The JSON of `verify-merge` gains `migrations`, counted in `errorCount`. The order is read from the files and from git, not measured against a database: see "Migrations: names, merges and order" of `docs/tools/persistence.md`.

To move: run `git fetch`, then `npx ddd-ts-kit verify-merge` on each open branch; a branch it reports follows the command it names before its next push (`npx ddd-ts-kit merge-trunk` under Drizzle, `npx ddd-ts-kit merge-trunk --to-land` under knex, Prisma and TypeORM, then commit the renamed migrations when the branch already held the trunk). A script that reads the exit code of `verify-merge --warn` as always 0 now gets 1 on such a migration. A migration to generate under a name already taken gets a name of its own.

**A call cut by the default time limit of the platform says so: `timeout(ms, { statedBy })`.** The platform of a generated project puts a default policy around every `external` or `gateway` adapter that states none: 2 seconds per attempt. An adapter that only hands its call to another adapter, slow by nature and bound with a longer limit of its own (a remote reader with 120 seconds), failed every call at 2 seconds, and the error named the outer adapter and nothing else. `timeout(ms, { statedBy })` of `@ddd-ts-kit/aspects`, and `@Timeout(ms, { statedBy })` of its decorators, now take who states the limit: the `TimeoutError` keeps it in `statedBy` and ends its message with it, its code `TIMEOUT` and its `timeoutMs` unchanged, and a `timeout` without `statedBy` writes the message it always wrote. The `default-policy.ts` that `init` writes names itself there, so the message reads `RemoteQuoteReader.read did not answer within 2000 ms (the default policy of the external and gateway adapters, OUTBOUND_TIMEOUT_MS: ownPolicy(timeout(<ms>)) on the declaration or the binding of this adapter states another, at least as long as the adapter it calls)`. See "A delegating adapter" of `docs/concepts/resilience.md`.

To move: a project generated earlier takes the message by adding `{ statedBy: '<who states it>' }` to the `timeout(settings.timeoutMs)` of its `src/platform/resilience/default-policy.ts`, as the template of this version does; nothing else changes, and a test that compares the whole message of a `TimeoutError` of the default policy reads the new ending.

**`ddd-ts-kit move-to-module` writes nothing when the move would close a cycle between modules, and says which.** The command moved the files and rewrote their imports, and `module/no-cycle` reported the cycle afterwards. It now reads the imports between the modules of the context as the rule does, before the move and with the move planned, and refuses a move that makes a module import another that imports it back, directly or through a third: the refusal names the cycle, each step of it with its imports (file and line, the steps the move adds told apart from the ones there now), and the file at the other end of the imports the move adds, to move along in the same command. `--dry-run` refuses with the same words. The new `--allow-cycle` moves all the same and says the cycle with the move, in the text and under `cycles` of `--json`. A cycle that is there before the move is not counted, and the command judges what the rule will: a project that turns `module/no-cycle` off is not judged, nor a cycle whose every import is in a file the config turns the rule off for, and only the files `ddd-ts-kit check` reads are read. Under `--json`, the refusal carries `cycles` and `along` (the files or folders to move along) in its `error`. `context-layout` is unchanged: it already leaves where it is a file that would make a module depend on another.

To move: a script that runs `ddd-ts-kit move-to-module` and must keep moving a cluster one file at a time passes `--allow-cycle`; otherwise name in one command the files the refusal lists.

**Breaking: on a PostgreSQL server (`DATABASE_URL`), an end-to-end run of a generated project copies the migrated database once, in a global setup, and each spec file copies the tables of that copy, emptied but for those the project lists.** Each spec file used to copy the migrated database itself, in the hook that starts the application. Three things followed on a migrated database that holds rows (measured at 474 MB on PostgreSQL 18): a copy takes 6 seconds alone and 46 to 56 seconds when four files copy at once, more than the 30 seconds of a hook; nothing held the pools of the applications under the connections of the server, so workers times 10 connections ended in `too many clients`; and the copies of a run that was killed, or of a file that failed while it started, stayed on the server for an hour, or for good. Now `test/support/test-database-setup.ts`, a global setup of the end-to-end run, opens the run once, where no timeout of a hook applies (`test/support/test-database-run.ts` and the files it is made of, `test-database-session.ts`, `-leftovers.ts`, `-budget.ts`, `-copy.ts`, `-emptying.ts`, `-server.ts`): it copies the migrated database, one run at a time on the server, and empties the copy. `cloneDatabase(url)` of `test/support/test-database-clone.ts` copies that template for its file, one copy at a time in a run, in a fraction of a second whatever the migrated database holds. **What a file finds.** The run empties every table of its copy but those `KEPT_TABLES` lists in `test/support/test-database-kept.ts`, a file of the project: as generated, what the migration tool writes and, with an audit trail, the `audit` schema, which is left as the migrated database holds it. A name is `<schema>.<table>`, or `<schema>.*`, written as the server stores it and without quotes, so in lower case unless the table was created between quotes (`"Countries"` is listed as `public.Countries`); `<schema>.*` keeps every table of the schema whatever its name holds, and a table whose name holds a dot or a quote is kept through it only; any other shape (`*`, `public`, a quoted name, `public.plans.v2`) refuses the run with the shapes a name takes, and a name that is no table of the database (a misspelling, another case, a view) is said in one line, except the names the generated list holds for a table its tool has not created yet. The tables are emptied in one `truncate` without `cascade`, each one alone (`only`): a kept table that references an emptied one refuses the run with both names, a kept table that inherits from an emptied one keeps its rows, and a kept partition of an emptied table, or a kept table that references such a partition, refuses the run with both names. A table another role owns, or one in a schema the role of the run may not use, is left with its rows and named, a table of an extension is left, the materialized views are refreshed, a sequence no column owns keeps its value. The run names on its error output the tables it emptied that held rows, up to 20 of them, and above 64 MB what the copy took; a run with nothing to say writes nothing. **The connections.** The global setup counts the files that run at once, the workers of the run and no more than the files of this run: under Vitest the list of the runner once the filters of the command line are applied, and the share of a shard; under Jest, which hands no list to a global setup, the spec files under `test/` that the patterns of the command line match as Jest matches them, less those `testPathIgnorePatterns` ignores, and the share of a shard. Where the count cannot be made or finds nothing (a run that watches, an empty list, under Jest no spec file under `test/` among those of the run, a pattern that is no expression, no `test/` directory) the workers alone count, so a run is never given more files than it counted. The setup reads what the server has left (`max_connections`, less what it reserves and what is open, and no more than the connection limit of the role), and gives each application under test a pool of its share less one connection to spare, 10 at most (`DatabaseClone.poolSize`, handed to the connection of the four ORM; `connectToDatabase` of a project on Drizzle takes a `poolSize` like the three others). A run that does not fit is refused before any file starts, with its numbers, the number of files at once that fits and what raises the bound that holds it, for one `8 spec files at once need 24 connections (2 for each application at least and 1 to spare), and the role app has 12 left (connection limit 13, 1 open): run at most 4 at once (npm run test:e2e -- --maxWorkers=4), or raise the limit of the role (alter role app connection limit <more>).` `TEST_DATABASE_CONNECTIONS` states fewer connections than the server leaves; a value that is not a whole number, or above what the server leaves, is refused. **What a killed run leaves.** A database of a run is named `<database>_test_<run>_template` or `<database>_test_<run>_<random>`. The run holds an advisory lock keyed by its name, on a session to the `postgres` database of the server, and writes every 15 seconds the time of the server in the comment of its template; its teardown never throws. The global setup of a run drops a database named after a run only when the lock of that run is free, it has not written for a minute and nobody is connected to the database: a run that lives, in another checkout or on another machine, keeps its databases, and a database with any other name is never dropped. **When the server ends a session.** The run takes another session and its lock again at once, and says so when it could not. With its lock again it looks for its template: when that one is gone (the run had no session for more than a minute and another run dropped what it held dead, or an administrator did), it says that it lost its databases, and each file that then cannot copy the template fails with that sentence instead of the `template database ... does not exist` of the server. The copy of the migrated database has a session of its own: when the server ends it, what is left of the copy is dropped and the copy made once more, and a second end is said as such. A statement of the run that somebody cancels (`pg_cancel_backend`) is no ended session: the run says that its copy was cancelled and does not take it again. **The timeouts of the role.** The sessions of the run itself, the one of its lock and those that copy, empty and drop its databases, set `statement_timeout`, `lock_timeout` and, from PostgreSQL 17, `transaction_timeout` to 0 for themselves: a role is given such a timeout (`alter role <role> set statement_timeout = '30s'`) for the requests of an application, and what the run does lasts as long as the database is large. The pool of the application under test keeps the timeouts of its role. The address is the server itself, not a pooler in transaction mode, and `DATABASE_URL` cannot name the `postgres` database: the run says so. **Outside an end-to-end run** (`openTestDatabase(url)` in a spec of the unit run, a project without an HTTP stack), the call opens a run of its own, which copies and empties the migrated database itself. Nothing counts the files that do so at the same time: each opens a small pool, 4 connections at most, and is refused when the server has no room for it at that moment. **Any way of starting the runner.** The files directly under `test/support/` import one another by a relative path (`./test-database-run`), since a runner loads its global setup before any alias exists: the setup loads however the runner is started, and the scripts are the ones a project on Jest had. The spec files of a project on Jest are ES modules, as before: a bare `npx jest -c jest.e2e.config.js` fails with `Must use import to load ES Module`, and `NODE_OPTIONS=--experimental-vm-modules npx jest -c jest.e2e.config.js`, or the runner of an editor given that variable, starts the run as the scripts do. Under `"importExtension": "js"` that path ends with the `.ts` of the source, which the transform of the runner finds, and `init` writes `"allowImportingTsExtensions": true` and `"noEmit": true` in `tsconfig.json`, which let the type check read it, and both as `false` in `tsconfig.build.json`: the build emits what it emitted before. See [the testing strategy](docs/concepts/testing-strategy.md).

To move: these files are written once by `init`, so a project already generated keeps what it has until it takes them. Commit everything first, then run `npx ddd-ts-kit init --force` and read `git diff` before you commit again: it rewrites from the templates of this version every file `init` owns, not the test support alone, and an edit made by hand in one of them is lost. That is all of `src/platform/**`, `test/e2e/support/*`, `test/support/*`, `scripts/*`, the configurations of the runner, of Stryker, of ESLint, of the ORM and of lefthook, `tsconfig.json`, `.github/actions/setup`, the Dependabot configuration, `test/architecture/extractable.spec.ts`, the declarations file of each context, `docs/behaviour/*.md`, and the scripts of `package.json` that `init` generates, whose names are written again: a script you changed under one of those names is replaced, one you added under another name stays. It keeps the workflows, `README.md`, `AGENTS.md`, `CLAUDE.md`, `src/main.ts`, the migrations, the spec files, the API documents, the published language, and a `test/support/test-database-kept.ts` that exists: once written, that file is the project's ([Migrate after a kit upgrade](docs/guides/commands.md)). To take the files one by one instead, generate a project with the same flags in a temporary directory and copy `test/support/test-database-*.ts`, the function `openServer` of `src/platform/database/open-test-database.ts`, `src/platform/database/connect-to-database.ts` on Drizzle, the `globalSetup` line of `vitest.e2e.config.ts` or of `jest.e2e.config.js`, and under `"importExtension": "js"` the `allowImportingTsExtensions` and `noEmit` lines of `tsconfig.json` and of `tsconfig.build.json`; the rule `imports/alias-only` of this version lets those files import one another by a relative path. Then read `test/support/test-database-kept.ts`: add each table whose rows a migration inserts and the application reads at boot or in a request (a spec that read such a row found it until now); write the table of the migration tool under its name when the project gives it one (`tableName`, `migrationsTableName`, `migrations.table`); on Drizzle and TypeORM, a table the ORM does not declare was never emptied by `reset()` and is emptied now, unless listed. The audit trail is not emptied: a migrated database that holds audit rows hands them to every file, as before. Point `DATABASE_URL` at the server itself and at a database other than `postgres`. The copies an earlier version left carry another name (`<database>_test_<ten digits>_<random>`) and are no longer dropped: list them once with `select datname from pg_database where datname ~ '_test_[0-9]{10}_[0-9a-f]{8}$'` and drop each (`drop database "<name>" with (force)`).

**`imports/alias-only` lets a file directly under `test/support/` import its neighbour by `./<name>`.** A test runner loads its global setup, and every file that one imports, before any alias of the project exists: Jest applies no `moduleNameMapper` there. A global setup made of several files could therefore import them by alias only when the runner was started under a loader that resolves aliases, and failed with `Cannot find module '$test/support/...'` from `NODE_OPTIONS=--experimental-vm-modules npx jest` or from the runner of an editor. The rule, in `ddd-ts-kit check` and in `@ddd-ts-kit/eslint-plugin`, now leaves that one relative path alone: from a file directly under `test/support/`, a specifier `./<name>` that names a neighbour file. Nothing else changes: from `test/support/`, `../e2e/support/start-application`, `./parts/part`, `./.`, `./..` and a `./parts` that is a directory are reported as before, and a file of any other directory still imports its neighbour by alias. The rule judges the name of that neighbour against the files on disk, and `eslint --fix` rewrites it: a `.ts` source without its extension under `"importExtension": "none"`, the name of the source under `"js"` (`./test-database-run.ts` for `./test-database-run.js`, `./esm.mts` for `./esm.mjs`), since the runner loads the sources and a `./test-database-run.js` there passes the type check, then stops the run on `Cannot find module`. A file that exists as it is named (a JSON file, a JavaScript file) is left alone, and a directory named as a neighbour is fixed to the alias of its index file. `init` writes what lets the type check of such a project read that ending, and `imports/alias-declared` holds it. See [Import aliases](docs/tools/import-aliases.md).

**Events of one key applied at once to a read model are no longer refused for another unique value of its table.** A read model table that holds a second value unique (a unique index on a slug, a number) could refuse one of two writes of the same row made at once, on PostgreSQL, with the unique violation of that other index: the insert named the key alone as its conflict target, and two inserts that cross meet on the other index first. No write was lost, since the handler of the event failed and the event is delivered again, but the error named a value no other row held. The stores of `@ddd-ts-kit/drizzle`, `@ddd-ts-kit/knex` and `@ddd-ts-kit/typeorm`, and on `@ddd-ts-kit/prisma` the copy of a rebuild (its model already skipped on any unique value), now insert with a statement that skips on any unique value, and only when it wrote nothing with a second one that names the key: a key that is held is compared with the event and written if the event is newer, and a value another row holds is still refused by the database. `readModelStoreContract` and `readModelRowsContract` of `@ddd-ts-kit/testing` gain the cases, for a storage that says `uniqueTitle`: writers that insert one row at once, in the table and in the copy of a rebuild, and several rows that take one unique value at once, of which one holds it and the others are refused. See [CQRS](docs/concepts/cqrs.md).

To move: nothing for a table of the four ORM. A `ReadModelTable` of your own that runs the contract with `uniqueTitle` and holds the value in memory takes it before its write, as an index does, and gives it back when nothing was written: checked after the write, two rows inserted at once both pass.

**Two first saves of one aggregate made at once are a lost update on a table with a unique column too, never a unique violation for the value they both write.** On PostgreSQL, the first save of an aggregate inserted with the key alone as its conflict target (`ON CONFLICT (id) DO NOTHING`). Two inserts of the same id made at once (a request delivered twice, a command run again while its first run commits) both pass the check of the key, then meet on the other unique index of the table (an email, a number), and the one that lost was answered `UniqueViolationError` (code `CONFLICT`, 409) for a value no other row held, where `optimisticUpdate` promises `ConcurrencyError` (code `CONCURRENCY_CONFLICT`). `insertIgnoringConflict` of `@ddd-ts-kit/knex` and of `@ddd-ts-kit/typeorm` now inserts with a statement that skips on any unique value, and only when it wrote nothing with a second one that names the key: a key that is held writes no row, and a value another row holds is still refused by the database, with the error of the driver as the cause of the `UniqueViolationError`. `@ddd-ts-kit/drizzle` gains the same helper, `insertIgnoringConflict(() => executor.insert(table).values(row), table)`, which says whether it inserted, and `generate repository` and the identity preset write it on Drizzle in place of `onConflictDoNothing({ target: primaryKeyOf(table) })`. A repository on `@ddd-ts-kit/prisma` was not concerned: `skipDuplicates` names no target and `rowsCreated` tells a taken id from a taken value. `repositoryContract` of `@ddd-ts-kit/testing` gains the case, with the new option `createAggregateAgain`: the same new aggregate saved several times at once, one save that writes it and the others refused with `CONCURRENCY_CONFLICT`. The stores of the kit were not concerned: their tables hold no second unique value two writers of one key could both write. See [Persistence](docs/tools/persistence.md).

To move: nothing on Knex and TypeORM, whose repositories call the helper. On Drizzle, `grep -rn "primaryKeyOf(" src` lists the first saves to take up: `insertion.onConflictDoNothing({ target: primaryKeyOf(table) }).returning(...)` becomes `insertIgnoringConflict(() => this.database.executor().insert(table).values(row), table)`, which answers a boolean where the statement answered its rows (`? 1 : 0` under `optimisticUpdate`). Give `createAggregateAgain` to the `repositoryContract` of a repository over a table with a unique column, and run it on a real PostgreSQL: one connection, as PGlite has, never crosses two inserts.

**Breaking: under `"importExtension": "js"`, `imports/alias-declared` reports a `tsconfig.json` that does not let the type check read the `.ts` by which a file of `test/support/` names its neighbour; it reports a build configuration that would write nothing, and `ddd-ts-kit build-aliases` refuses one.** The files a test runner loads as its global setup import one another by `./<name>.ts` in such a project. The compiler refuses that ending (`TS5097`) unless `tsconfig.json` sets `"allowImportingTsExtensions": true`, which it accepts only in a configuration that emits nothing (`"noEmit": true`), and a `tsconfig.build.json` that extends it without setting both back to `false` compiles without an error and writes no file: `build-aliases` then finds no output, or rewrites an earlier one. `init --import-extension js` writes those four lines, and `ddd-ts-kit check` now holds them: it reports `tsconfig.json` when a file directly under `test/support/` names a neighbour by its `.ts` and neither `allowImportingTsExtensions` nor `rewriteRelativeImportExtensions` is set there, and, whatever `importExtension` is, `tsconfig.build.json` and each tsconfig a script of `package.json` compiles what ships with (`tsc -p tsconfig.prod.json`, `tsc` alone for `tsconfig.json`) when it resolves `noEmit` as `true`, or `allowImportingTsExtensions` as `true` without `rewriteRelativeImportExtensions` or `emitDeclarationOnly`. Each finding names the lines to write. An `extends` is followed as the compiler follows it: a relative path with or without its `.json`, and a package installed in the `node_modules` of the project root; a package found through its `exports`, or in a `node_modules` above the root, is not. `ddd-ts-kit build-aliases` refuses, exit 2, a tsconfig that resolves `noEmit` as `true`: the compiler wrote nothing with it, and the command used to answer `rewritten 0 alias specifier(s)` over an earlier output, which then shipped. The compiled output is what it was: no option rewrites an import of the sources, so no helper is added to it. A project that writes its imports without an extension (`"importExtension": "none"`, the default) is given none of these options by `init`, and is reported only for a `noEmit` it wrote itself in a configuration its build inherits. See [Import aliases](docs/tools/import-aliases.md).

To move: `npx ddd-ts-kit check --rule imports/alias-declared` lists the two files when they are concerned. Write `"allowImportingTsExtensions": true` and `"noEmit": true` under `compilerOptions` in `tsconfig.json`, and `"compilerOptions": { "allowImportingTsExtensions": false, "noEmit": false }` in `tsconfig.build.json`, or let `npx ddd-ts-kit init --force` write both files after a commit. A script of your own that emits with `tsc -p tsconfig.json` now writes nothing: point it at `tsconfig.build.json`.

**Breaking: `ReadModelTableNotReadyError` says what is missing and writes the migration in two steps, for the columns its store maps and no other, and is built from a `ReadModelTableState`.** Its message named the table and the columns that refuse NULL, then gave the statement to write with a `<column>` to fill in. It now names the table, each thing that keeps it from holding a trace, and the whole migration as PostgreSQL statements, in its `steps` field (`definition`, then `validation`) and, both in order, in `statements`. The state it reports is the reading of the store (`PostgresTraceColumns` of `@ddd-ts-kit/kernel`, behind the tables of `@ddd-ts-kit/knex`, `@ddd-ts-kit/drizzle`, `@ddd-ts-kit/prisma` and `@ddd-ts-kit/typeorm`), which looks at the columns the store maps as fields of its row and at nothing else: the key, the tenant column whatever its name, the stamp and a column the store does not map are never read, never altered and never emptied. Among the mapped columns it tells those that refuse NULL (`refusing`) from those no migration opens (`unfit`: a part of the primary key, an identity column, a generated column, a column of a domain that refuses NULL, a column that is not there), and says when the table itself is not in the database; a store whose mapped column is unfit refuses, with no statement for that column, where it failed later on the database. The stamp columns carry the names the definition of the store gives them, so a renamed `deleted` column is the one the migration names; on TypeORM, the names the naming strategy of the data source gives the table and its columns.

The first step is the change of definition, one statement: NOT NULL dropped on each refusing column and, in the same `alter table`, the constraint `<table>_live_rows_whole` written again, `not valid`. Nothing commits between the two, on any migration tool. Before it changes anything, the statement reads the constraint the database holds under that name and fails on one that is not written as the kit writes it, naming the constraint and its table: a constraint of the project that happens to carry the name is never dropped, on the database that was read or on another. The second step validates the constraint and empties the rows deleted before, with an update that touches only the rows still holding a value. Every identifier is quoted, the dollar quote of the first step is one no name of the statement holds, the statements hold no backslash and no question mark (a string of JavaScript and `knex.raw` carry them as they are; a column whose own name holds a question mark is said under the statements, to write `\?` in `knex.raw`), and the migration can be run twice. The name of the constraint is cut at 63 bytes, as PostgreSQL cuts it, not at 63 characters.

The first step takes the lock that stops the readers and the writers of the table, and holds it to the end of its transaction. On a small table both steps go in one migration. On a large one the second step goes in a migration that runs outside the transaction of the first, where the validation and the update stop neither readers nor writers, and each tool needs something for that: knex runs every pending migration in one transaction unless the second ends with `export const config = { transaction: false };`; TypeORM does unless the data source says `migrationsTransactionMode: 'each'`; Drizzle always does, so the second migration is added and applied after the first; Prisma commits each statement of a file except a file with a `do` block, which the first step is, so two migrations. `docs/tools/persistence.md`, "A large read model table: the second step apart", gives each case as it was run, with the locks read in `pg_locks`.

The constraint is read exactly: only the form the kit writes, as PostgreSQL prints it back, counts as holding columns; `(deleted or title is not null) and ..` or `deleted or not (..)` under that name is another check. A constraint that is not validated, another check under that name, and any other check constraint that names a column of the row, unless it is written for the live rows only (`deleted or ..`), are read and reported as warnings by `ReadModelTables`, not as refusals: nothing in the columns refuses a trace, and the kit does not decide what an arbitrary check does. A refusal read from a definition alone (Drizzle, TypeORM, a column declared not null there) carries no statement and says to declare the column nullable.

To move: code that builds the error itself (a `ReadModelRows` of your own) passes a state, `new ReadModelTableNotReadyError({ table, exists: true, refusing, unfit: [], row, deleted: 'deleted' })` (`schema` and `constraint` when known), where it passed `(table, columns)`; a test that compared the whole message compares `table`, `columns`, `steps` or `statements`. A read model whose store maps a part of its primary key, an identity column, a generated column or a column of a domain that refuses NULL as a field of its row is now refused before its first trace: take that column out of the fields the store maps, or make it an ordinary nullable column. A TypeORM entity without `tableName` is named in a refusal by the table the naming strategy gives it (`strict_row`), not by its entity name.

**The read model tables an application lists are checked when it starts and, from the command line, before a deployment, each by its own store and each root for the contexts it hosts.** A table that cannot hold the trace of a deleted row was refused when its store was built (Drizzle, TypeORM) or before its first trace (the four ORM). In an application whose container builds a store at its first use, both came with the first request or the first event that reached the read model, in production, one table at a time, and nothing listed the tables an upgrade left to migrate. A `TableReadModelStore` of `@ddd-ts-kit/kernel` now answers `tableState()`, the reading its table makes before its first trace (`tableState()` of the `ReadModelTable` port, implemented by the table of `@ddd-ts-kit/knex`, `@ddd-ts-kit/drizzle`, `@ddd-ts-kit/prisma` and `@ddd-ts-kit/typeorm`), as a `ReadModelTableState`. `ReadModelTables` of the kernel takes a list of entries, each a name and what builds a store, and asks it of each: `states()`, `notReady()`, `require()` (which refuses with `ReadModelTablesNotReadyError`, one error that names every table with its migration), `atStart(logger, 'required' | 'reported')` for a start and `report()` for a command. The verdict is the one of the store by construction: the same table, schema, columns and stamp names, read by the same code, and a table nobody lists is never read, whatever else the database holds. Every entry is tried: one whose store cannot be built, or whose table the database refuses to read (a role without the right to use the schema), is told under its name with its cause, in `unread` of the same error, the others are still read, and `'reported'` logs it and lets the start go on. The cause is said in a few words, the message of the driver and never the statement an ORM wraps it in. A database that cannot be reached at all (a refused connection, a host that is not found, a timeout, read through the wrapping of each ORM) is not a refusal: the start goes on, `'required'` or `'reported'`, with one warning that gives the short cause, since an application never depended on its database being up to start, and `db:read-models` exits 3. What the check cannot decide is a warning at the start and a line of the command: a check constraint that is not validated or is not written as the kit writes it, another check constraint that names a column of the row, a view, a store the application names as not listed. A store without a table (memory, OpenSearch) has nothing to say. `readModelTablesContract` of `@ddd-ts-kit/testing` holds the four ORM to it on PostgreSQL.

A project generated by `ddd-ts-kit init` on one of the four ORM has the list in `src/platform/database/read-model-tables.ts`, between markers: an entry is the context of a read model and the class of its store, `['billing', KnexInvoiceSummaries]`, and the context is one of those the file holds in `Contexts`, which `generate context` fills, so an entry under a misspelt name does not compile. `ddd-ts-kit generate read-model` adds the store it writes, under an alias that carries its context when another context holds a store of that class name. `init`, with or without `--force`, adds the read model stores the tree holds and the list does not, so a project generated before the list existed gets it filled; it reads every class of the persistence of each context, several in one file and a store over a base class of the project included; a store it cannot list with certainty (its own constructor is not `(database)` nor `(database, scope)`, or is inherited; a generic class) is named in a note and in `NOT_LISTED` of the file, and the check says at each start that nothing checks its table. A store left out on purpose is a comment of the list that holds `<context>: <Store>` and the reason: `init` leaves it out and nothing warns of it, where an entry merely deleted comes back at the next `init --force`. An application checks, when it starts and before a consumer is subscribed or a request served, the entries of the contexts it hosts: the whole application and the worker every context but those run as services, a service (`generate service`) its context alone, so each root starts on a database that holds its own tables. A listed table that is not ready stops the start, which in a rolling deployment keeps the old instances serving until the migration ran; a pipeline that starts the application before its migrations passes `readModelTables: 'reported'` to `composeApplication`, and the same message is logged as one error. `npm run db:read-models` (`scripts/read-model-tables.ts`) runs the same check on the database `DATABASE_URL` names, for every context or for those `-- --context <name>` names, and needs no other variable of the application: it prints the database it reads (name and host, never credentials, since a `.env` file may give the address), how many tables it read and their names, then each one that is not ready with its migration, and exits 0 when all are ready, 1 when one is not, 2 when `DATABASE_URL` names no database, 3 when no table could be read, 4 when `--context` names a context no listed read model belongs to, with the contexts the list holds. Since the list is a file every context shares, `generate read-model` on an ORM is a step of the conductor under `--local-only` (`docs/guides/parallel-work.md`). The persistence skill of the plugin says when to run the command and how to write the migration of its refusal, and the parallel-work skill names the new conductor step. On TypeORM, the table and the columns of a refusal, the mark of a deleted row included, are named as the database holds them under the naming strategy of the data source. See `docs/concepts/cqrs.md`, "Every table checked at the start, and before a deployment", which also says what the check does not read (a trigger, a rule, a check of a domain, the table under a view).

To move: commit, then `ddd-ts-kit init --force`. It writes `src/platform/database/read-model-tables.ts` with the read model stores of the tree listed under their contexts (and keeps the list of a file that has the markers), `scripts/read-model-tables.ts`, the call of the start and the `db:read-models` script of `package.json`; read its notes for a store it could not list. By hand instead:

1. `src/platform/database/read-model-tables.ts`:

```ts
import {
  AsyncLocalStorageExecutionScope,
  ReadModelTables,
  type ExecutionScope,
  type ReadModelInATable,
} from '@ddd-ts-kit/kernel';
import type { Persistence } from '@/platform/database/persistence';
// ddd-ts-kit:imports
import { KnexAgenda } from '@/contexts/scheduling/infrastructure/persistence/knex-agenda.repository';
// /ddd-ts-kit:imports

type Store = new (database: Persistence['database'], scope: ExecutionScope) => ReadModelInATable;

type Contexts = [
  // ddd-ts-kit:contexts
  'scheduling',
  // /ddd-ts-kit:contexts
];

const LISTED: readonly (readonly [context: Contexts[number], store: Store])[] = [
  // ddd-ts-kit:read-model-tables
  ['scheduling', KnexAgenda],
  // /ddd-ts-kit:read-model-tables
];

const NOT_LISTED: readonly string[] = [
  // ddd-ts-kit:read-models-not-listed
  // /ddd-ts-kit:read-models-not-listed
];

export function readModelTables(persistence: Persistence, contexts?: readonly string[]): ReadModelTables {
  const scope = new AsyncLocalStorageExecutionScope();

  const listed = LISTED.map(([context, Store]) => ({
    context,
    name: Store.name,
    build: () => new Store(persistence.database, scope),
  }));

  return new ReadModelTables(listed, NOT_LISTED).hosting(contexts);
}
```

One line per read model kept in a table: the name of its context, as `ddd-ts-kit.config.json` declares it, and the class of its store. The scope is given to a store of tenant data and never read by the check.

2. The start. On a container, `platformModule` takes the hosted contexts as a third parameter, `hosted?: readonly ContextModule[]`, reads their names (`const contexts = hosted?.map(({ name }) => name);`), its module holds `onStart: ({ resolve }) => readModelTables(persistence, contexts).atStart(resolve(Logger), options.readModelTables),`, and `compose-application.ts` calls `platformModule(persistence, options, contexts.modules)`. On a platform wired by hand, `readModelTables(contexts: readonly string[]): ReadModelTables;` in the `Platform` interface, `readModelTables: (contexts) => readModelTables(persistence, contexts),` where the platform is created, `start: () => start(platform, options, contexts),` in `composeApplication`, a third parameter `hosted: readonly ContextWiring[]` of `start`, and `await platform.readModelTables(hosted.map(({ name }) => name)).atStart(platform.logger, options.readModelTables);` there, before `options.events.start()`. In both, `readonly readModelTables?: ReadModelTablesAtStart;` in `PlatformOptions`.

3. In `package.json`, `"db:read-models": "tsx --env-file-if-exists=.env scripts/read-model-tables.ts"`, and `scripts/read-model-tables.ts`, which opens the persistence on `process.env['DATABASE_URL']` alone (`openPersistence({ databaseUrl })`), refuses with exit code 4 a `--context` that is not among `readModelTables(persistence).contexts`, prints `(await readModelTables(persistence).hosting(contexts).report()).text`, sets `process.exitCode` from `outcome` (`ready` 0, `not-ready` 1, `unread` 3), and closes the persistence.

Before the next deployment, `DATABASE_URL=<its database> npm run db:read-models` lists what is left of the 0.111.0 migration.

## 0.111.0

**The briefing of a worker says upfront that a branch keeps one working migration.** A worker whose second slice changed the schema generated a second working migration, and learned only from the refusal of `drizzle-generate --replay` at the merge that a branch keeps one and generates it again. `worker-scope` and the context builder agent now say it before the first slice.

**`ddd-ts-kit context-layout` no longer puts a file kept at the level of a context in the module it imports when the code of another module imports it.** The command told the module of such a file by its imports alone: a reader that imports one module and is used by another went into the first, and the second then depended on it, which `module/no-cycle` reported when the first already depended on the second. The file now stays where it is and the command lists it with both modules, as it does a file whose imports name two modules: `move-to-module` takes it to the one it belongs to. The specs, fakes and builders are told as before.

The command also names the rules of the tests `init` wrote for the coding agents (`.claude/rules/tests.md`, `.github/instructions/tests.instructions.md`) when they still name the test folder of each context alone, once a spec moved into a module: add `<contexts>/*/*/test/**` beside it, as it already says of a config of a test runner.

**On a PostgreSQL server (`DATABASE_URL`), each end-to-end spec file of a generated project runs on a database of its own, copied from the migrated one, so the files run at the same time and two runs at once no longer block each other.** Until now every file shared the database the URL names and emptied its tables in `reset()`: the files had to run one after the other (`fileParallelism` off under Vitest, one worker under Jest), two runs started together could end in a deadlock on `truncate` (40P01), and the audit trail, which nothing empties, carried the rows of the other files. `openTestDatabase(url)` of the four ORM now creates a database from the migrated one (`create database ... template`), connects the persistence to it and drops it at `close()` (`drop database ... with (force)`); the new `test/support/test-database-clone.ts` does it for all four. The copy gives its address (`TestDatabase.url`), which `startApplication` hands to the configuration of the application as `DATABASE_URL`: an adapter that opens a connection of its own from `config.databaseUrl` reaches the copy too. `reset()` still empties the tables of the copy between two tests, the audit trail starts empty in each file, and the migrated database is never written by a test. `vitest.e2e.config.ts` and `jest.e2e.config.js` no longer read `DATABASE_URL`: they keep the files one after the other only where a server is still one for every file, a broker (`AMQP_URL`, `KAFKA_BROKERS`, `NATS_URL`) or a Redis protocol server (`REDIS_URL`). A server that was never migrated is refused with `npm run db:migrate` in the message instead of `relation does not exist`, and so are a role that may not copy the database and a migrated database somebody else is connected to. A copy is named `<database>_test_<seconds of its date>_<random>`; the ones a killed run left are dropped by the next file that starts, an hour later, and no database with another name ever is. See [the testing strategy](docs/concepts/testing-strategy.md).

What changes on the server: the role of `DATABASE_URL` needs `CREATEDB` and owns the migrated database, or is a superuser (the role of the generated `docker-compose.yml` and of the generated pipelines is one), the server is PostgreSQL 13 or later, and nobody else may be connected to the migrated database while a file starts (an application left running on it, a console): PostgreSQL copies a database only then.

To move: these files are written once by `init`, so a project already generated takes them by hand. Generate a project with the same flags in a temporary directory (`npx ddd-ts-kit init` with the `stack` of your `ddd-ts-kit.config.json`) and copy from it: `test/support/test-database-clone.ts` (new); in `src/platform/database/open-test-database.ts`, the import of `cloneDatabase` and the function `openServer`, which connects to `clone.url`, returns `url: clone.url` and ends its `close` with `await clone.drop()`, and the `url` member of `TestDatabase`; in `test/e2e/support/start-application.ts`, `DATABASE_URL: database.url ?? 'postgres://in-process/tests'` in the call of `loadConfig`; in `vitest.e2e.config.ts`, the `fileParallelism` line, removed, or kept on the broker and Redis variables alone; in `jest.e2e.config.js`, `sharedServer` and `maxWorkers`, the same way. Then, where the role is not a superuser, let it create databases and own the migrated one (`alter role <role> createdb`, `alter database <database> owner to <role>`). A spec of your own that connects to `DATABASE_URL` itself now holds a session on the migrated database and makes the other files fail: connect it to the `postgres` database, or read through the application.

**`ddd-ts-kit generate personal-fields <context> <table> --personal <column>,... --subject <column>` declares the personal data of a table no aggregate owns.** A read model, a table of received messages or a table written by hand in the schema of a context had no generator: `generate repository --personal` asks for an aggregate, so their `*.personal-fields.ts` and their lines in the erasure and the export adapters were written by hand. The new generator takes the SQL name of a table the schema file of the context declares (Drizzle, Knex, Prisma, TypeORM), writes `infrastructure/persistence/<table>.personal-fields.ts` spelled as the erasure of the ORM reads it, and joins it to the erasure and the export of the context, or writes them when the table is the first (ports, adapters, fakes, binding, the copies and the exports of the platform, and a spec that proves the fakes and names each case to prove on the test database as `it.todo`, no repository nor builder writing the rows of such a table). `--subject` is required there: the row is rarely the person, and a default of `id` would have `privacy:erase` miss it. The table is never changed: a table the schema does not declare, a table that has a declaration, a column the table does not hold and, where the erasure is confined to a tenant, a table without `tenant_id` are refused; a column that could not be read (the definition spreads shared columns) is said in the output. `--erasure`, `--retention`, `--tenant-scoped` and `--module` as on a repository. The refusal of `generate repository <context> <Aggregate> --personal ...` on a table that exists now names this command, and so does the fix of `privacy/declared-field`. See docs/concepts/personal-data.md.

**`ddd-ts-kit describe` and the "Ports" section of `CONTEXT.md` show as bound a port whose adapter extends a parent with several type arguments.** An adapter declared `class DrizzleAppointmentList extends DrizzleReadModelStore<AppointmentRow, PgQueryResultHKT> implements AppointmentList`, as a Drizzle or a Prisma read model store is, was not read as an adapter, so its port was listed `not bound` while the application ran with it. The parent is now whatever stands before `implements`, on one line or on the lines the formatter gives a long heritage. A port file that declares an interface before its abstract class is named after the abstract class, which is the injection token.

To move: run `ddd-ts-kit docs` once, so that the reference of each `CONTEXT.md` lists the adapters it missed.

**`ddd-ts-kit generate read-model <context> <Name>` writes the read model a projection keeps.** `generate projection` wrote the projector alone, and the port of its read model, its table, its store adapter and its fake were written by hand from the declarations of the packages. The new kind writes them: the port in `application/ports/<name>.port.ts` (the type `<Name>Row`, the criteria `<name>Criteria` and the abstract class `<Name>` over `ReadModelStore<<Name>Row>`), the table in the schema of the context, the store adapter `infrastructure/persistence/<orm>-<name>.repository.ts` over the read model store of the ORM package (Drizzle, Knex, Prisma, TypeORM; `InMemoryReadModelStore` in a project without an ORM), declared with `@Repository(<Name>)` or bound in the module file in the explicit style, the fake, and `test/integration/<name>.contract.spec.ts`, which runs `readModelContract` on the fake and on the adapter. `--field <name>:<string|number|boolean|instant|decimal>[:nullable]` adds a field to the row, to the criteria, to the table and to the columns of the adapter at once; `--tenant-scoped`, or a multi-tenant project, gives the table its tenant column and the store the scope of the work. The column of a field accepts null whatever the row requires, a removed row being a trace that keeps its key and its stamp alone, and a check constraint `<table>_live_rows_whole` keeps every other row whole: `check(...)` on Drizzle, `table.check(...)` on Knex, `checks` of the entity schema on TypeORM; the schema language of Prisma has none, so its model carries a `TODO(domain)` line with the `ALTER TABLE` to add to the migration. `generate projection` names the command in its file and in a note, `generate adapter` refuses the port of a read model with it, and the `persistence`, `scaffold` and `wiring` skills of the plugin say it. A repository generated after a read model in the same context finds the imports of its own table (`integer`, `auditColumns`), and a table may bear the name of a column of another.

**`readModelContract` of `@ddd-ts-kit/testing/contracts` holds the read model port of a context, on rows of its own.** `readModelStoreContract` runs on the fixed row of the kit and holds the table of an ORM package; nothing held the port a context declares over it, so its fake and its adapter were compared by hand. `readModelContract<Row>(runner, { name, createStore, createRow, change })` runs the same cases on any `ReadModelStore<Row>`: a row read back as written, nothing for an unknown key or for a change that answers nothing, an event delivered twice or older than the row ignored, a deletion an older event does not undo, a search that lists the rows held and none removed, and with `change` the current row handed to a later event (pending without it). `ddd-ts-kit generate read-model` writes the spec that runs it on the fake and on the adapter.

**A read model on `@ddd-ts-kit/typeorm` leaves a column declared `select: false` out of the rows it answers.** The rows held every column of the entity but the stamps, so a read model of tenant data answered `tenantId` even when the row of its port did not carry it, where the stores of the three other ORM answer the mapped fields only. Declare the tenant column `tenantId: { ...tenantColumn().tenantId, select: false }` in an entity typed `Row & TenantScoped & ReadModelStamps`: the store still writes it and confines every statement to it. An entity that declares the column without `select: false` answers it as before.

**Breaking: a deletion in a read model leaves its trace under a key the table does not hold, and a deleted row keeps no data.** `ReadModelStore.delete(key, stamp)` of `@ddd-ts-kit/kernel` on a key the read model did not hold wrote nothing and answered `ignored`, so a deletion delivered before the older creation it follows let that creation make a row that should not exist, and a rebuild lost a deletion made while it exported a row it had not copied yet. It now inserts the trace (the key, the stamp, `deleted`, the tenant of a read model of tenant data) and answers `traced`, a fourth value of `ReadModelWrite`: a deletion that removed no row and recorded its trace, under a key not held or over the trace of an earlier deletion (which answered `applied`). `applied` keeps one meaning, a row written or a held row removed; the older creation delivered after the trace is `stale`, and `projection_events_total` counts the result `traced`. `ignored` is left to an `upsertIfNewer` whose `next` answers `undefined`. On `@ddd-ts-kit/knex`, `@ddd-ts-kit/drizzle`, `@ddd-ts-kit/prisma` and `@ddd-ts-kit/typeorm`, a deleted row now holds NULL in every column of the row, as it already kept nothing in memory and on `@ddd-ts-kit/opensearch`: its personal data is gone and a unique value it held is free again. So every column of the row is nullable, and a table that is not ready is refused by name, `ReadModelTableNotReadyError`, which lists the columns and gives the check constraint: when the store is built on Drizzle and TypeORM, from the definition, and on the four before the first trace is written, from one read of the columns the database holds, never by a statement that would abort the transaction of the event. On TypeORM and Prisma, an insert that takes a unique value another row holds is no longer skipped in silence: only a conflict on the key is, and the other is refused, by the database on TypeORM, with `UniqueViolationError` on Prisma. `readModelStoreContract` and `readModelRowsContract` of `@ddd-ts-kit/testing` hold it, with two capabilities to give them: `stored(key)`, which reads the table beside the store, and `uniqueTitle`. A read model of tenant data keeps its keys unique across tenants: under a key another tenant holds, a deletion stays `ignored`, and an upsert is now refused at once with `ReadModelKeyHeldElsewhereError`, a `ConcurrencyError` that says the key should carry the tenant, where it spent five attempts first. See `docs/concepts/cqrs.md`, "The table of a read model, and what a deleted row leaves".

To move: for each read model table, write a migration that drops NOT NULL on every column of the row (not on the key, the tenant column, `last_event_id`, `last_event_at`, `deleted`) and keeps the live rows whole: `alter table <table> alter column <column> drop not null` for each, then `alter table <table> add constraint <table>_live_rows_whole check (deleted or (<column> is not null and ...))` over the columns that were NOT NULL; `update <table> set <column> = null, ... where deleted` empties the rows deleted before. Declare the same in the definition the store reads: no `.notNull()` on Drizzle, `nullable: true` on TypeORM, optional fields (`String?`) on Prisma. A unique index `WHERE NOT deleted` may become a plain one. A statement of your own on the table keeps filtering `deleted = false`. A `switch` over `ReadModelWrite` gains the case `traced`; code that counts the rows a deletion removed keeps counting `applied` alone, and a dashboard that sums the results of `projection_events_total` meets the new one. A `ReadModelRows` of your own now inserts an entry without a `row` (the trace) where it answered `false`, and writes no data on a replace without one. Run `readModelStoreContract` again on your stores: the table of its dataset needs the same migration.

**`ddd-ts-kit generate e2e` writes the end-to-end spec of a use case a background job starts, and the end-to-end support runs what is due on the queues.** `generate e2e <context> <UseCase>` found a route, then an integration event handler, then a scheduled job, and refused a use case only a background job sends the command of. It now finds the background jobs of the context too (`application/background/*.background-job.ts`) and writes a spec in three steps: the request whose use case enqueues the job, to send through the API (a `TODO(domain)`), `const ran = await application.runDueJobs()`, then `application.settled()` and what a client observes. The spec asserts that the job is among `ran`, so it fails until the request that enqueues is written. A use case a scheduled job and a background job both send gets one test per job. `--job <JobName>` names one job, scheduled or background, by its class (`VoidInvoice`, `VoidInvoiceBackgroundJob`) or by the name it runs under (`billing.void-invoice`), also for a use case a route reaches: that spec is written in `test/e2e/<use-case>-<job>.e2e.spec.ts`, beside the one of the route; `--event` and `--job` together are refused.

`runDueJobs()` is new in `test/e2e/support/start-application.ts`, next to `runJob(name)`, which runs a scheduled job at once: it stops the worker of the process (a queue kept in memory starts one, and a job it claimed would end behind the spec), runs every job due until none is left on the worker of the application, answers the name of each job run, and rejects when a run did not succeed, naming the job, its outcome and the code of its error, never the message. On a container it resolves the `QueueWorker` of the kernel module; where the platform is wired by hand, or under Nest, it calls `platform.backgroundJobs`, which gains `runDue()` (`src/platform/jobs/background-jobs.ts`, `create-background-work.ts`). It is the same on the three queue stores (`memory`, `database`, `redis`). A project on a container lists `@ddd-ts-kit/scheduling` in its development dependencies when its queue does not already list it at run time: the support imports the token of the worker from it. The `testing`, `scaffold` and `integration-event` skills of the plugin say it, with the pages [testing strategy](docs/concepts/testing-strategy.md) and [background jobs](docs/concepts/background-jobs.md).

To move: nothing has to change. `init` keeps the support of an existing project as it is, and `generate e2e` notes what it lacks when a spec needs it. To add `runDueJobs` by hand: declare `runDueJobs(): Promise<string[]>;` on `RunningApplication`, and implement it on the worker, `application.container.resolve(QueueWorker)` on a container (`QueueWorker` of `@ddd-ts-kit/scheduling`, to add to the development dependencies if the project does not list it), or `application.platform.backgroundJobs` by hand once `runDue: () => worker.runDue()` is among what `backgroundJobsOn` of `src/platform/jobs/create-background-work.ts` answers and `runDue(): Promise<BackgroundJobRun[]>;` is on the `BackgroundJobs` interface: `await worker.stop()`, then `const runs = await worker.runDue()`, throw when the `outcome` of a run is not `succeeded`, and answer `runs.map((run) => run.job)`.

**`advisoryLock` and `tryAdvisoryLock` serialise the units of work that decide on the same business key, on the four ORM.** A decision taken on rows that do not exist yet (count then insert, the next number of a sequence per tenant) has no version for optimistic concurrency to compare, and took a raw `pg_advisory_xact_lock` that `tenancy/scoped-statement` refuses. `@ddd-ts-kit/knex`, `@ddd-ts-kit/drizzle`, `@ddd-ts-kit/prisma` and `@ddd-ts-kit/typeorm` now export the same two functions: `advisoryLock(context, key, { tenant: scope })` waits until no other transaction holds the lock on `key` and holds it until the unit of work commits or rolls back, and `tryAdvisoryLock` answers `false` instead of waiting. The key is a text that PostgreSQL hashes into 64 bits (`hashtextextended(text, 0)`); with `tenant` it is `tenant:<id>:<key>` (`tenantKey`), so two tenants never wait for each other and work that names no tenant is refused; two keys of the same hash wait for each other, and nothing else happens. Outside a unit of work the lock would be released at once: `AdvisoryLockOutsideUnitOfWorkError` of `@ddd-ts-kit/kernel`. `tenancy/scoped-statement` accepts the helper, which is given the context and never the executor, and a raw advisory lock is still reported, with a message that now names the helper. `advisoryLockContract` of `@ddd-ts-kit/testing` holds the four packages to the same behaviour; the wait of a second unit of work runs on a real PostgreSQL (`concurrent: true`), PGlite being one session. PostgreSQL only. The page is "A decision no version protects" in `docs/tools/persistence.md`.

To move: nothing has to. A raw `pg_advisory_xact_lock` kept under a `ddd-ts-kit-disable-next-line tenancy/scoped-statement` becomes `await advisoryLock(context, key, { tenant: scope })`, and its suppression goes: `ddd-ts-kit check --rule tenancy/scoped-statement` lists what is left. The number locked on changes with the helper (the hash of the text, with the tenant in it): deploy the change to every instance at once, or two versions of the application would not wait for each other.

**A criteria searches a text whatever its case: `containsIgnoringCase` and `startsWithIgnoringCase`, on every store.** A field of type `string` declares them beside `contains` and `startsWith` (`filter: ['containsIgnoringCase']`), and `where('name', 'containsIgnoringCase', 'dupont')` then finds `Dupont` and `DUPONT`. The text is taken as literally as `contains` takes it (`%`, `_` and `\` are characters, an empty text is refused), each letter of both sides is put in lower case and nothing else is folded: an accent is kept, so `e` does not find `é`. In memory it is `foldCase` of `@ddd-ts-kit/kernel` (`toLowerCase` of JavaScript); `@ddd-ts-kit/knex`, `@ddd-ts-kit/drizzle` and `@ddd-ts-kit/typeorm` write an `ILIKE`, `@ddd-ts-kit/prisma` the `insensitive` mode, `@ddd-ts-kit/opensearch` a `regexp` query that names both forms of each letter. `criteriaContract` of `@ddd-ts-kit/testing` holds them to the same rows for the ASCII letters and for a letter with one upper-case and one lower-case form (`É` and `é`); outside them (the two `I` of Turkish, `ß`, the final sigma) each store follows its own table, and a PostgreSQL database created with the `C` locale folds the ASCII letters alone. A route that reads its criteria with `criteriaQuerySchema` of `@ddd-ts-kit/http` takes `filter[name]=containsIgnoringCase:dupont` once the definition declares the operator. No b-tree index serves an `ILIKE`: on PostgreSQL a GIN index of `pg_trgm` on the column does, in a migration of the project. The rule and its limits are in "What a criteria means" of `packages/kernel/README.md`.

To move: nothing for a project that does not declare the operators. An adapter of a read port written by hand over `Predicate` (a `switch` on `operator`) now meets two more operators, on the fields that declare them only.

**The conditional replace of a read model row compares the whole stamp on the four ORM, and Knex and TypeORM read the instant of a stamp back to the millisecond.** A write of a read model replaces the row only if it still holds the stamp that was read. The in-memory table and `@ddd-ts-kit/opensearch` compared the event id, the instant and the version; `@ddd-ts-kit/knex`, `@ddd-ts-kit/drizzle`, `@ddd-ts-kit/prisma` and `@ddd-ts-kit/typeorm` left the version out, so a row whose version alone had moved (two domain events of one name and one aggregate in the same millisecond share the two others) was replaced by a write computed from the row before it. The four now compare the version too, NULL matching NULL, and `sameStamp(left, right)` of `@ddd-ts-kit/kernel` is exported for a `ReadModelRows` of your own. On `@ddd-ts-kit/knex` and `@ddd-ts-kit/typeorm`, the instant of a stamp was read back through the text of the `Date` the driver gave, which has no milliseconds: the stamp read never matched the row, and the second event of a key ended in `ConcurrencyError` whenever the first carried milliseconds. It is read as the date it is. The order of stamps is unchanged, and now said where it is read (`isNewer`, `docs/concepts/cqrs.md`, "Which write for which event"): total among stamps that all carry a version and among stamps that carry none, decided by the instants between one of each, which is not an order, so a key should see one kind, the one mix that is meant being a deletion made outside the history of the key, such as an erasure. `readModelStoreContract` and `readModelRowsContract` of `@ddd-ts-kit/testing` hold the replace on the whole stamp, the stamp at the millisecond, the same row whatever the order of three deliveries of one kind, and such a deletion.

To move: a `ReadModelRows` of your own compares the version in `replace`, with `sameStamp`, and gives back the instant it was given, to the millisecond; run `readModelStoreContract` again on your stores. A workaround that rounded the instant of a stamp to the second for Knex or TypeORM can go.

**Breaking: `ReadModelStore.updateIfNewer` writes the change of a row another event created, and answers `missing` when that row is not there.** A projection wrote such an event (an appointment moved, a payment captured) as an `upsertIfNewer` whose `next` answered `undefined` when the key held no row, which read as `ignored`: nothing told a change that found no row from an event the read model filters. `updateIfNewer(key, stamp, change)` of `@ddd-ts-kit/kernel`, where `change` takes the row and answers the row, is the write of a partial change: `applied` on a row the key holds, `stale` when the row, or the trace of its deletion, holds this event or a later one, and `missing`, a fifth value of `ReadModelWrite`, when the key holds no row, the trace of a deletion older than the event, or a row of another tenant. Nothing is written then and the store never throws for it: the projection decides what a missing row means. It is not a cure for disorder: the store refuses to go back in time and cannot put back a change that arrived before its creation, or the older of two changes delivered out of order, which is `stale`. A partial change is right only on a feed that keeps the order of a key; an event that carries the whole row is right in any order. `docs/concepts/cqrs.md`, "Which write for which event", says which feeds keep that order (the save, a catch-up subscription, the in-process bus, the relay per key, Kafka per partition) and what to do with `missing` on each. `projection_events_total` of `@ddd-ts-kit/di` counts the result `missing`. `TableReadModelStore`, so the stores of `@ddd-ts-kit/knex`, `@ddd-ts-kit/drizzle`, `@ddd-ts-kit/prisma`, `@ddd-ts-kit/typeorm` and `@ddd-ts-kit/opensearch` and `InMemoryReadModelStore`, and `ShadowReadModelStore` have it; `readModelStoreContract`, `readModelRowsContract` and `readModelContract` of `@ddd-ts-kit/testing` hold the cases; `generate projection` of `ddd-ts-kit` names the two writes in the method it leaves to fill. `upsertIfNewer` keeps its meaning.

To move: a class of your own that extends `ReadModelStore` without extending `TableReadModelStore` implements `updateIfNewer`. A `switch` over `ReadModelWrite` gains the case `missing`, and a dashboard that sums the results of `projection_events_total` meets it. In a projection, `upsertIfNewer(key, stamp, (row) => (row === undefined ? undefined : { ...row, ... }))` may become `updateIfNewer(key, stamp, (row) => ({ ...row, ... }))`: its answer is then `missing` where it was `ignored`. Never throw on `missing` in a projection fed by the domain events of its context or by the event store; prefer events that carry the whole row where the transport keeps no order.

## 0.110.1

**The guard lets a worker take a lock with `flock` under `$XDG_RUNTIME_DIR`.** Since 0.110.0 the guard reads the lock file of `flock` as a file the command writes, and refused `flock "$XDG_RUNTIME_DIR/heavy.lock" npm run verify` to a context worker: a variable it did not read, in a directory outside the worktree. A worker then ran its heavy command without the lock the checkouts of the machine share. The guard now reads `$XDG_RUNTIME_DIR` by its value when the session started, and a lock of `flock` there is free, as output to the system temp directory is: `flock` creates the file when it is missing and writes nothing in it. Everything else a worker writes there is still refused (a redirection, the report of `time -o`), so is a lock that is a link into a project, and a worker that sets `XDG_RUNTIME_DIR` itself is refused as one that sets `TMPDIR`.

## 0.110.0

**A project generated on Fastify compiles again with Fastify 5.12.8.** That version types `app.addresses()` as addresses or pipe paths, and `src/platform/http/start-http-server.ts` read `.port` of the first one, so `tsc` refused a new project (`Property 'port' does not exist on type 'string | AddressInfo'`). The file now reads the port through a function that answers 0 for a server bound to a pipe.

To move: in a project already generated on Fastify, replace the last lines of `startHttpServer` in `src/platform/http/start-http-server.ts` with `return { port: boundPort(app.addresses()), close: () => app.close() };` and add below it

```ts
function boundPort(addresses: readonly unknown[]): number {
  const [address] = addresses;
  const port: unknown = typeof address === 'object' && address !== null && 'port' in address ? address.port : 0;

  return typeof port === 'number' ? port : 0;
}
```

**Under Nest 12.3 over Express, a body too large is still answered with its limit.** Since 12.3 the Express adapter of Nest hands the error of its parser as the `cause` of an `HttpException`, so the 413 of `@ddd-ts-kit/http` said `The body is larger than what the server reads.` where it said `The body is larger than 102400 bytes.` The limit and the type of the error are now read on that cause too: the log line of a body that is not JSON carries `errorType: 'entity.parse.failed'` under Nest over Express, as under Express alone, where it carried `BadRequestException`.

To move: a dashboard or an alert that filters the refusals of the edge on `errorType: 'BadRequestException'` filters on `entity.parse.failed`.

**`ddd-ts-kit lint` takes the `--ignore-pattern` that `affected` writes, and three defects of the generators are fixed.**

- `affected --format github` and `--format gitlab` give the lint of a partial run as `--ignore-pattern <context>/`, one per context left out, and the generated pipeline hands that line to `npm run ci:lint`. `ddd-ts-kit lint` refused it (`Unknown option '--ignore-pattern'`), so the lint step of a partial run failed. `lint` now takes the option, as many times as given, and leaves those folders out on top of what the ESLint config of the project ignores.
- `generate projection` and the other kinds that name an integration event refused one whose type the formatter had folded, `export type InvoiceIssuedV2 =` on one line and `IntegrationEvent<...>` on the next. The declaration is read whatever its layout.
- The table of an aggregate whose last word is plural already keeps its name: `ReaderSettings` gives `reader_settings` where it gave `reader_settingses`. The words are `settings`, `preferences`, `news`, `series`, `species`, `data`, `metadata`, `analytics`, `statistics`, `logistics` and `economics`.
- `npm run db:generate <name>` on Drizzle refuses a name the journal already holds, and names the migration that carries it, before drizzle-kit runs: two migrations of one name read as one in a review.

To move: a table already generated as `..._settingses` keeps its name, nothing reads it again. Rename it by a migration if the name matters.

**`verify-slice` lists what the end-to-end specs of the context share, and `plan-waves` no longer describes the whole project after each replayed command.**

- A slice whose end-to-end spec imports a new file of `test/e2e/support/<context>/` was told to commit the spec and not that file: the spec landed without what it imports, or the file was committed against the list. The folder of the context is now part of its slice, in the paths `verify-slice` prints and in the worktree `merge-trunk --to-land` asks to be clean. `test/e2e/support/` itself, shared by every context, stays the conductor's.
- `plan-waves` replays every command of every open row in a copy of the project, and each one wrote every generated document again: the lists of each `CONTEXT.md`, the contracts, the pages of what the tests state, read from every spec. On a plan of several hundred rows the command answered after minutes. A replayed command now writes the declarations a later command builds on, and nothing else.

**`generate gateway` no longer binds a contract a second time.** A gateway binds the read contract of its upstream to an empty value, which a person replaces by the implementation. A second context asking for a gateway on the same contract wrote that empty binding again below the first: at run time the last one won, and the first context called an empty object. The binding is now left alone where the contract is bound already.

**`generate repository` no longer declares a table a second time under the same name.** Run again on an aggregate that has its repository, with other options than the first time (`--personal`, `--tenant-scoped`), the command kept every file it had written and added a second declaration of the table to the schema of the context: every spec that loads that file then failed on a name declared twice. It is now refused, on the four ORM, and the file is left as it was; run again with the same options, it still adds nothing.

To move: nothing. To add a personal field to a table that exists, change the table by hand, with its line in the `*.personal-fields.ts` of the aggregate.

**Coverage no longer counts what the compiler writes to apply standard decorators, and the e2e client sends bytes as they are.**

- `decoratorCoverage()` of `@ddd-ts-kit/testing/vitest` handled the legacy decorator mode alone. Under the standard mode the compiler writes, for every decorated member, two `access` closures that only a decorator reading them calls, mapped to the line of the decorator: a projection with several `@On` lost statements or functions no spec could win back, and a layer fell under its floor with every line covered. The plugin now marks those statements too, and a project generated in the standard mode lists it after `decorators()` in `vitest.config.ts`.
- `FetchClient` of `@ddd-ts-kit/testing/e2e` turned every body that was not a text into JSON, a `Uint8Array` included, so an upload in another encoding than UTF-8 could not be tested end to end. Bytes, a `Blob` and a `FormData` are now sent as they are, under the content type the call names or the one of the form.

To move: in a project on standard decorators, write `plugins: [decorators({ compiler: '@typescript/native' }), decoratorCoverage()]` in `vitest.config.ts`, with `decoratorCoverage` imported from `@ddd-ts-kit/testing/vitest`. A coverage floor lowered for this reason, or a local plugin doing the same, can go.

**`status` names the rows in progress before the next one, and `plan-waves` names the command that opens the worktree of the conductor.**

- During the build, `Next:` of `ddd-ts-kit status` proposed the first `todo` row ready on the trunk even while rows were in progress, as if they were not there. It now reads `#US1.01 in progress; once landed, the next row ready on the trunk, #US1.02 ...`.
- A batch of the conductor in `plan-waves` said `on the trunk, by the conductor`, and the guard then refused the code of a context in the main checkout. The line now ends with where that work is done: `in the worktree of the plan (npx ddd-ts-kit worktree <plan>)`.

**`ddd-ts-kit merge-trunk` finds where a branch landed when the branch had merged the trunk before its squash.** Between two commits of the branch that carry the same patch, the newer one was taken only when the trunk held every file that differs between them. Across a merge of the trunk those are the files the merge brought: one more change of the trunk to any of them and the base fell back before that merge, so the lines of the trunk read as the branch's own and came back as conflicts. Only the files where that merge differs from the trunk commit it brought in are compared now.

**`ddd-ts-kit merge-trunk` without `--trunk` brings in the base of the worker of the worktree.** It read `origin/HEAD`, then `origin/main`, whatever `.ddd-ts-kit/worker.json` named as `base`, the ref `worker-scope` cut the branch from, where `verify-merge` already reads it: a worker cut from another branch than the default one was given the default one. `--trunk` still names any other ref. When the branch is up to date with that base while the default trunk holds commits it lacks, the answer says so and gives the command that brings it in, so that a worker cut from the branch of another one, or scoped again on its own branch, does not read "up to date" as "holds the trunk".

To move: a worker stacked on the branch of another worker has that branch as its base. Once that branch landed, name the trunk: `npx ddd-ts-kit merge-trunk --trunk origin/main`.

**`ddd-ts-kit merge-trunk` no longer drops the work of a branch when `--since` names a commit the trunk does not hold.** The merge is computed from `--since`: named too new, every file the branch added before it read as deleted by the trunk, the merge removed it without a conflict, and the report said `lost lines: none lost`. `--since` at the head of the branch is now refused (exit 2), since the result would be the trunk alone. `verify-merge`, which `merge-trunk` runs before its commit, reads the files a side added since the two sides parted (`git merge-base`), whatever base the merge was computed from: one the result lacks, while no commit of the other side touched its path, is reported under `files deleted by the merge` and stops the merge. A file the result holds under another path is not reported.

**`ddd-ts-kit worker-scope --resume` and `status --workers` no longer show a new row as committed, `(by order)`, by the commit of a row that already landed.** The rows of a worker were read from its base by name. On a branch kept for its next rows, the commits of the rows the trunk took as one squash commit are still ahead of that name, and a commit without a `Slice:` trailer among them took the first new row. The rows are now read from the commit `worker-scope` recorded with the base (`baseCommit`) while the branch holds it, and only from the commits made on top of it.

**`ddd-ts-kit merge-trunk` keeps a row of `docs/architecture/slices.md` the branch added before its squash when the trunk took the code without it, and `verify-merge` reports one that is lost.** The base of a branch that landed is found without the slices file, so it may hold a row, or a `done`, the trunk never took: merged from that base, the row read as deleted by the trunk and went, with `lost lines: none lost`. `verify-merge` now reads the row where the two sides parted before it calls a removal or a reopening the decision of the side brought in: a row the trunk never held is reported under `rows gone`, a status it never had under `rows no longer done`. When the base of `merge-trunk` is not that fork and holds another slices file, the rows are merged from the fork, shown under `automatic:`.

**`ddd-ts-kit verify-merge` no longer reports as lost the same line, or the same test title, that each side removed from a different file.** Lines and titles are counted over all the files of a merge as one set, so that a line moved to another file is not lost; counted that way, two removals of one text by the two sides counted once. The same generated marker (`// TODO(domain): ...`, an `it.todo`) filled in one file by the branch and in another by the trunk was reported as a loss tagged `(both)`. A line is now expected no more often than its files expect one by one.

**A worker that merges an integration branch is no longer stopped by the guard of the plugin.** The guard took what a merge brought in for the trunk's only when the other side was on the branch `origin/HEAD` names, `main` or `master`: with workers cut from an integration branch (`worker-scope --base work/<plan>`), every file of that branch outside the scope of the worker was held as its own change after `merge-trunk`, each command and write was refused, and the refusal named `git checkout <commit> -- <path>` and `git rm`, which would have undone the trunk in the branch. The `base` that `.ddd-ts-kit/worker.json` records is now a trunk too, ahead of the three others, during the work and at the stop of the worker. It is read once, when the worker is pinned, with the base commit and the branch the file records, and a scope file whose base, base commit or branch changes afterwards stops the worker as one whose context changes does, until the conductor restores it. A base is a branch of the repository, local or of a remote, other than the worker's own; and what a merge brings in is the trunk's when the branch holds it as the trunk does, as far as the branch merged the trunk that stood before the command, so a trunk fetched and merged by one command (`git fetch origin && git merge origin/main`) is held: `npx ddd-ts-kit merge-trunk` merges it, or the fetch goes in a command of its own. `merge-trunk --trunk <ref>` asked for another ref than that base is compared as any merge is. A branch that merged its trunk hundreds of times is read by a fixed number of runs of git, and a comparison git cannot make (a commit gone from the repository) holds the call instead of passing it. A merge of a branch that is no trunk is still held, and the refusal then names no command: the worker undoes nothing and reports the merge to the conductor. The refusal of a file changed outside the scope reads "Your commands, or another session, changed files outside your scope", since the guard sees the change, not who made it.

**The pin of a worker's scope follows the worker.** The guard of the plugin kept the pin of a `context-builder` (its context and its worktree, recorded at its first call) and the count of its run in the checkout the call started in; they are now kept under the git directory the worktrees of the repository share (`ddd-ts-kit/guard/` there), so a call is judged against the worktree pinned whichever checkout it starts in, and the refusal in the worktree of another worker now says how to go on: `cd <worktree> && ...`. Where several workers have a worktree, a first command that names none no longer pins the worker to the worktree its session happens to stand in: it reads, and what it writes is refused with "Run it as `cd <worktree> && ...`" until a command names its worktree, or an editor tool a file under it; a read under another `HOME`, `PATH`, `GIT_DIR`, `TMPDIR` or `CDPATH` is refused there as it is to a pinned worker, and git that versions is told the same thing as the other commands: the call names no worktree. With one worker, or outside a git repository, nothing changes. The note taken before a command is compared with the checkout of the session it was taken for, wherever the next call starts: a session whose working directory moved is no longer told that packages or files changed in a checkout the note never read.

A pin that stands and cannot be read, of this version or of an earlier one, holds every call of its worker, which is told to ask the conductor for a new launch: a worker is never pinned twice.

To move: nothing in a project. A worker running while the plugin is updated keeps its pin: the guard finds the one the earlier version took under `.ddd-ts-kit/guard/` and keeps it with the others, for the worktree it names; the old `scope-*.json` and `turns-*.json` files there are removed by the guard a week later.

**A file the conductor changes in its own checkout no longer stops its workers.** When a file of the checkout of the session was left changed while the last command of a worker ran, the guard of the plugin refused the next call of that worker once and told it to stop, though the file was written already and the worker may put nothing back there: each edit of the plan by the conductor stopped the workers running. The call now passes, and the worker is told once, as context of the call, to put nothing back there and to name the files in its report for the conductor; the stop of the worker still carries it to the conductor. A change of the packages the guard runs (`node_modules/ddd-ts-kit`, Biome) still refuses the next call once, except after `npx ddd-ts-kit merge-trunk`, which installs them itself when the lockfile changed, and so does a change of what the guard stands on in that checkout: `ddd-ts-kit.config.json`, the settings, hooks and plugins of a coding agent (`.claude/`, `.codex/`, `.agents/`, `.github/hooks/`, `.github/copilot/`) and a scope file under `.ddd-ts-kit/`. A guard switched off in the checkout of the session no longer lifts a pinned worker there: its guard keeps the mode of its first call in every checkout of the repository.

**The guard of the plugin no longer refuses three commands a worker may run inside its scope.** A folder of its context is moved, removed and copied into (`git mv <folder>`, `mv`, `rmdir`, `rm -r`, `cp file <folder>/`): the guard took a folder for a file with another name (a hard link), since a folder counts more than one link. The folder of the context itself is inside the scope for a tool given it whole (`eslint src/contexts/<context> --fix`). The schema of a query string, `presentation/http/<resource>/<use-case>/*.query.ts`, is written by hand as `docs/ARCHITECTURE.md` says, in the presentation layer of a context alone (`<context>/presentation/`, `<context>/<module>/presentation/`, `<context>/shared/presentation/`): everywhere else a new `*.query.ts` is still sent to `generate query`. A command given a folder (`cp`, `mv`, `ln`, `install`, `rsync`) is judged by what it brings into it and by the files it lands on there: a link or a whole tree comes from the scope alone, a file named lands where its name leads, and a whole tree, or files whose names the shell computes, land in no folder that holds a file with another name elsewhere, nor in one past 5000 files. `chmod`, `chown`, `chgrp`, `chattr`, `chcon`, `chflags`, `setfacl`, `setfattr`, `git add --chmod` and `git update-index --chmod` are held to the scope as a command that writes the file is. And the words of the command behind a package runner (`npx`, `pnpx`, `bunx`, `npm exec`, `pnpm exec`, `pnpm dlx`, `bun x`) are read as the shell split them, so `npx ddd-ts-kit generate value-object invoicing SupplierName --term "SupplierName=le nom d'un fournisseur"` is no longer refused as a quote that never closes, nor a `>` or a `;` inside a quoted word read as a redirection or a second command. That holds for the one shape the guard reads in full: the runner, its subcommand, the options it knows (`-y`, `-p`, `-w`, `--filter`, `--dir` and their like), then a program named plainly and its arguments. Any other invocation may hand text to a shell (`-c`, `--call`, `--shell-mode`, an option the guard does not know, short options written together, `true` or `false` after an option that takes no value, `npm exe`, a setting such as `npm_config_call` on the line, `yarn`, `bun run`) and every word of it is read as shell text, as before. A runner told where to run (`pnpm -C <dir> exec`, `npm --prefix <dir> exec`, `bun --cwd <dir> x`) has its command judged in that directory, `pnpm <program>` is read as `pnpm exec <program>`, and a worker runs no command in another checkout, where it only reads. A wrapper (`time`, `nice`, `timeout`, `env`, `sudo` and their like) is read through to the command it runs when the guard knows each option it is given; behind any other first word that is no program the guard knows, each later word that may name a program is read as a command too. A wrapper that writes a file of its own (the report of `time -o`, the log of `strace -o` or `script`, the lock of `flock`, `nohup.out` when nothing takes the output) is held to the scope for it as a redirection is, one given an option the guard does not know may write anywhere and is refused, and a wrapper or a program told where to run (`env -C <dir>`, `sudo -D <dir>`, `make -C <dir>`, `npm --prefix <dir> run`, `pnpm -C <dir> install`) is judged there, as a command after `cd <dir>;` is.

**The rules, the readers and the tool configuration of the CLI read a module that holds its tests (`<module>/test/`) and `shared/`, wherever they named a path of the context.** Nothing writes that layout yet, and the layout of today is read as before.

- `test/spec-required` and `test/builder-required` find a spec in `<module>/test/` and a builder in `<module>/test/builders/` or `shared/test/builders/`, and name the test folder of the module once it holds one; `test/acceptance-black-box` lets an acceptance spec import those builders; `module/complete` names `shared/<layer>/<role>` for a file of a module left in `shared/`.
- `ddd-ts-kit docs` writes the rules of the specs of `<module>/test/` on the behaviour page of their context, under the same headings as the specs of `test/unit/<module>/`, each named where it is; `describe` reads the route groups of `shared/presentation/http/` and of a module.
- `generate test-world` reads the fakes of every module and of `shared/`, and the world of `shared/test/worlds/`; `controllers` writes the route groups in `shared/presentation/http/` once the context holds it and moves a spec within `<module>/test/unit/`; `error-factories --apply` finds the spec of an error of a module in `<module>/test/unit/` or `test/unit/<module>/`, where it found it in `test/unit/` alone; `init --force` lists again a tables file of `shared/infrastructure/persistence/` and an erasure adapter of a module; `drizzle-generate` and `typeorm-generate` warn of the tables of `shared/` and of the modules a migration would drop.
- `ddd-ts-kit affected` reads a change of `<module>/test/` or `shared/test/` as a change of tests alone.
- The generated `.dependency-cruiser.cjs` holds `<context>/<folder>/test/` as test code, and the fakes and worlds there as files that may have no importer. The templates of a new project follow: `vitest.config.ts` (the integration specs), `vitest.mutation.config.ts`, `jest.mutation.config.js`, `knip.json` and `.claude/rules/tests.md` (with the Copilot instruction written from it) name `src/contexts/*/*/test/` beside `src/contexts/*/test/`.

To move: run `npx ddd-ts-kit depcruise-config --write` and commit `.dependency-cruiser.cjs`, which `depcruise-config --check` reports as stale until then. The other files change nothing until a module holds its tests; to follow them now, by hand: in `vitest.config.ts`, `const INTEGRATION_SPECS = ['src/contexts/*/test/integration/**/*.spec.ts', 'src/contexts/*/*/test/integration/**/*.spec.ts'];`, spread in the `exclude` of the unit project (`[...INTEGRATION_SPECS, ...NOT_AFFECTED]`) and given as the `include` of the integration one; in `vitest.mutation.config.ts`, add `'src/contexts/*/*/test/integration/**'` to `exclude`; in `jest.mutation.config.js`, the pattern `'/src/contexts/[^/]+/(?:test|[^/]+/test)/integration/'`; in `knip.json`, the entries `"src/contexts/*/*/test/fakes/*.ts"` and `"src/contexts/*/*/test/worlds/*.ts"`; in `.claude/rules/tests.md`, the path `"src/contexts/*/*/test/**"`.

**`ddd-ts-kit check` reads the layout to come of a context divided into modules: each module holding its tests, and `shared/` for what belongs to no module.** In a context that declares modules of its model, `<module>/test/` (`unit/`, `integration/`, `builders/`, `fakes/`) is read as the test folder of that module, and `shared/` as the place of what the context keeps at its own level: `shared/infrastructure/persistence/` (its schema and tables), `shared/presentation/http/` (its route groups, `guards/` and `shared/`) and `shared/test/` (`worlds/`, `fakes/`, `builders/`). A file there has the role it has today at the level of the context, and no module: `tree/closed` holds both, closed (`shared/` has no `domain/` and no `application/`), and the rules that read a location (`naming/suffix`, `test/helper-placed`, `module/complete`, `module/no-cycle`) judge it as the same file at its place of today. Nothing writes this layout yet and the layout of today is read as before: the generators, `move-to-module`, `context-layout`, `test/spec-required` and `test/builder-required` follow in the next versions, with the documentation. `shared` is now the name of that folder and can no longer name a module: `config/valid` and `ddd-ts-kit generate module` refuse it and say why, where `module/declared` refused it as a technical word.

**`ddd-ts-kit context-layout` lays a context divided into modules out with its tests in its modules and `shared/` for what belongs to none, and `move-to-module` moves within that layout.** Nothing else writes that layout yet, and the layout of today is read and accepted as before: running the command is a choice.

- In a context that declares modules, `context-layout` moves, in one run: the specs of `test/unit/<module>/` and `test/integration/<module>/` to `<module>/test/`; a spec, a fake or a builder left in the test folders of the context to the module of the file it is named after (a builder after an aggregate, a fake after a port or a repository), else of the one module its imports name; what the context keeps at its own level to `shared/`: its schema and tables (`shared/infrastructure/persistence/`), its route groups, guards and shared shapes (`shared/presentation/http/`), its worlds, and the specs, fakes and builders no module is told for (`shared/test/`). A file of a layer whose imports name no module, or two, stays and is listed with the `move-to-module` command to run. A file already at its target is never overwritten, the pair is listed; run again, nothing moves.
- Every import follows, as before, and now also the compiled path a migration names a moved file by (`../dist/src/contexts/<context>/infrastructure/persistence/<name>.schema.js` in a Knex migration), for `move-to-module` too. The schema index of the platform follows as any import.
- The entries of `knip.json` that name the fakes and worlds of a context name those of its modules beside them; a `vitest.config.ts`, `vitest.mutation.config.ts` or `jest.mutation.config.js` that still names the integration specs of `<contexts>/*/test/integration/` alone is said, not rewritten.
- `move-to-module`, in a context laid out that way, writes a spec to `<module>/test/<unit|integration>/`, takes a fake or a builder to `<module>/test/`, moves a file out of `shared/` and from one module to another, and finds the specs named after a moved file where that file came from.
- `tree/closed` accepts `shared/test/unit/` and `shared/test/integration/`: the spec of a guard of `shared/presentation/http/guards/`, or of several modules, lives there.

**`@ddd-ts-kit/eslint-plugin` reads `shared/` and the test folder of a module as the CLI does.** In a context divided into modules, a file of `<module>/test/` is a test of that module, and a file of `shared/infrastructure/`, `shared/presentation/` or `shared/test/` is read in its layer, with no module. The preset counts `<contexts>/*/*/test/**` among the test files. Nothing changes for a project as it is laid out today: this is the layout to come, which the CLI reads since the previous step.

**Breaking: a context divided into modules keeps no layer folder and no `test/` folder at its root; each module holds its tests, and `shared/` holds what belongs to none.** A part of the model is one folder, its tests with it; what several modules share has one place. A context without modules is unchanged.

- The layout: `<module>/domain/` to `<module>/presentation/` and `<module>/test/` (`unit/`, `integration/`, `builders/`, `fakes/`); `shared/infrastructure/persistence/` (the schema and tables of the context), `shared/presentation/http/` (its route groups, `guards/`, `shared/`) and `shared/test/` (its worlds, and the fakes, builders and specs of no module). A builder follows the aggregate it is named after and a fake the port or the repository it is named after, into their module. `shared/` holds no `domain/` and no `application/`, is never declared in the config, and no module may be named `shared`.
- `ddd-ts-kit generate` writes that layout and nothing else: a spec, a fake and a builder in `<module>/test/` (`generate builder` now takes `--module`), a schema, a route group, a guard, a shared shape and a world in `shared/`. It refuses a context that still holds `test/` at its own level, and names `context-layout`.
- `module/complete` reports `test/` at the level of a context that declares modules, and a layer folder there that holds nothing but what `shared/` holds now, as an error whatever its severity, one finding per folder. A file of a layer still at the level of the context, or a file of a module left in `shared/`, stays a warning: a context that gains its first module moves one cluster per commit with `move-to-module`, read as it is meanwhile.
- `move-to-module` takes a spec, a fake or a builder to `<module>/test/`, from the level of the context, from `shared/` or from another module.
- `controllers` refuses to turn a function route that sits in `shared/presentation/http/`: a route belongs to a module, and the command names the `move-to-module` to run first.
- The layout of 0.86 and 0.87, a module under `domain/<module>/` and `application/<module>/`, is no longer read, by the CLI nor by `@ddd-ts-kit/eslint-plugin`: a project still laid out that way runs `context-layout` of 0.109 first.

To move: `npx ddd-ts-kit context-layout`, then `npx ddd-ts-kit depcruise-config --write`, the formatter, the checks and the tests. The command moves, in each context that declares modules, the specs of `test/<unit|integration>/<module>/` to `<module>/test/`, each spec, fake and builder left in the test folders of the context to the module of the file it is named after, else of the one module its imports name, else to `shared/test/`, and the schema, the route groups, guards and shared shapes and the worlds to `shared/`, with every import of them and the compiled path a migration names them by. It leaves to a person, and lists: a file of a layer whose imports name two modules, or none (`ddd-ts-kit move-to-module <context> <module> <path>`); a file already at its target, which it never overwrites; and each `vitest.config.ts`, `vitest.mutation.config.ts` or `jest.mutation.config.js` that still names the integration specs of `src/contexts/*/test/integration/` alone, where `src/contexts/*/*/test/integration/` goes beside it. `ddd-ts-kit check --rule module/complete` lists the folders still to move.

**The skills and agents of the plugin name the places of a context divided into modules of the model.** A module holds its four layers and its tests (`<module>/test/unit/`, `integration/`, `builders/`, `fakes/`), what belongs to no module sits in one `shared/` folder (`shared/infrastructure/persistence/`, `shared/presentation/http/`, `shared/test/`), `generate builder` takes `--module`, and `move-to-module` and `context-layout` are named where a project moves. The `plan-slices` skill also says that a read taking criteria, a scope or a page is named `Search...`, never `List...`.

**The actor of an end-to-end test holds roles of the role vocabulary of the platform, and a misspelled role no longer compiles.** Under `--authz rbac` and `--authz abac`, where `init` writes `Role` in `src/platform/auth/authorization/role.ts`, `test/e2e/support/create-credentials.ts` types the roles of a test actor with it (`readonly roles?: readonly Role[]`), whatever the authenticator (`none`, `jwt`, `keycloak`, `passport`): `application.as({ id: 'ada', roles: ['admn'] })` is refused by the compiler (`Type '"admn"' is not assignable to type 'Role'`) and the editor completes the role. `generate e2e` writes the role by its key, `roles: [Role.Admin]`, with its import: the administrator of the vocabulary, or its first role when it names none. Under relationships and a custom authorizer, which start without that vocabulary, the roles stay strings, as before.

`Actor.roles` of `@ddd-ts-kit/kernel` stays `readonly string[]`, and `RoleBasedAuthorizer` of `@ddd-ts-kit/auth` is not typed by the role names: a role may be declared by `inherits` alone, which a single type of the keys of `roles` refuses.

To move: in a project already generated under RBAC or ABAC, in `test/e2e/support/create-credentials.ts`, add `import type { Role } from '@/platform/auth/authorization/role';` and replace `readonly roles?: readonly string[];` of `TestActor` by `readonly roles?: readonly Role[];`. The compiler then lists each spec that names a role the vocabulary does not hold: write it `Role.<Key>`, or add the role to `role.ts`.

**Generated code names an error code by a constant, which the editor completes and the compiler checks, where it wrote a string.** `@ddd-ts-kit/kernel` exports `KitCodes`, the codes the packages of the kit raise (`KitCodes.Forbidden` is `'FORBIDDEN'`, `KitCodes.ValidationFailed` is `'VALIDATION_FAILED'`, and so on for the twenty-two of them), with the type `KitCode`. The generators write it wherever they named such a code: the `errors` of a function route (`errors: [KitCodes.Unauthorized, KitCodes.Forbidden]`), of a route group (`errors: [KitCodes.Forbidden]`), of a guard and of the audit routes of the platform, the spec of a route or of a controller (`code: KitCodes.ValidationFailed`), the specs of the handlers (`rejects.toMatchObject({ code: KitCodes.Forbidden })`), of a search reader and of a value object, and the route groups and the handler specs of the identity preset. Under `"stack.refusals": "named"`, the spec `generate error` writes for a refusal expects its code by its entry of the code list of the context (`expect(error.code).toBe(BillingCodes.InvoiceAlreadyIssued)`), and a spec written before is given the import of the list when a case is added to it.

What reads an `errors` list reads both forms. `errors/known-code` follows a member of a code list to its code: the list of the context of the route (`<context>.codes.ts`), that of the shared kernel, or `KitCodes`; it reports a key the list does not hold, a code of another context named through the list of that context, and a member of anything else, which it cannot read. `ddd-ts-kit describe`, the reference of `CONTEXT.md` and the digest give the code a member names. `ddd-ts-kit controllers` leaves out of a controller the codes of the kit its guard and its group already say, written either way, and writes the group with `KitCodes.Forbidden`.

`expectProblem` and `expectRefusal` of `@ddd-ts-kit/testing` take the codes a caller names as a type argument: `expectProblem<SchedulingCode | KitCode>(response, { status: 409, code: 'SLOT_TAKEN' })` and `expectRefusal<SchedulingCode>(() => appointment.cancel(at), 'APPOINTMENT_ENDED')` refuse a code outside them at compile time. Without the type argument they take any string, as before.

Left as it was: under `"stack.refusals": "factories"` and `"classes"` a context has no code list, so its own codes stay strings; the identity preset still writes the codes of its context as strings in its controllers and its specs.

To move: nothing has to change, a string still names its code. To take the constants in a project already generated, import `KitCodes` from `@ddd-ts-kit/kernel` and replace each code of the kit written as a string in `errors: [...]` and in the specs (`'FORBIDDEN'` becomes `KitCodes.Forbidden`, `'VALIDATION_FAILED'` becomes `KitCodes.ValidationFailed`); under named refusals, replace a code of the context by its member of `<Context>Codes`. A route that already named a code through an object of its own (`errors: [MyCodes.Something]`) is now reported: `ddd-ts-kit check --rule errors/known-code` lists them, and each is written as a member of the code list of its context, of `KitCodes`, or as a string.

**The `use-case` skill has a route declare its error codes by the members of the code lists.** It tells the agent to write `errors` of a route with `<Context>Codes.<Refusal>` for a refusal of the context and `KitCodes.<Code>` of `@ddd-ts-kit/kernel` for a code of the kit, never as a string, so that the editor completes the code and a typo does not compile; under `"stack.refusals": "factories"`, where no list holds the codes of the context, they stay strings and only the codes of the kit are named by `KitCodes`.

**In the process, the projections of an integration event apply before the handlers that react to it.** `@ddd-ts-kit/di` subscribed the consumers of an event in the order of the modules, so a handler declared in a context listed before the one of a projection ran first and read a read model the event had not reached yet. The projections now subscribe first, whatever the order of the modules: on the in-memory bus, and on what the outbox relay publishes to it, a handler reads the row the same event wrote. On a broker each consumer has its own queue and nothing orders them, as before.

To move: nothing. A handler that relied on running before a projection of the same event, which nothing promised, now runs after it.

**The handlers of a domain event run in the execution context of the save that recorded it, so an integration event published for a command run inside another one carries the tenant of the inner command.** A command dispatched inside another joins its unit of work, and its domain events are dispatched at the end of the outer one: their handlers ran in the execution context of the outer command, and what they published took its tenant, or none when the outer work had none, so the consumers answered `FORBIDDEN` or worked in the wrong tenant. `dispatchingOnSave` and `announceDomainEvents` of `@ddd-ts-kit/kernel` take the execution scope as an optional last argument and keep, with each event, the context in progress at the save; both phases (`before-commit`, `after-commit`) run in it. `kernelModule` of `@ddd-ts-kit/di` passes the scope it binds, and the platform `init` writes without a container passes its own.

To move: under a container, nothing. In a project assembled by hand (`"stack.di": "manual"`), in `src/platform/composition/create-platform.ts`, pass the scope to `adapterOf` and write `dispatchingOnSave(resilient, () => domainEvents, () => scope)`. A handler that relied on running in the context of the outer command reads the execution context of the save instead.

## 0.109.0

**`ddd-ts-kit init --search opensearch` wires the read models of OpenSearch in the platform.** The choice is recorded as `stack.search` (`none` by default, and for a config that does not say). `@ddd-ts-kit/opensearch` joins the dependencies; `src/platform/search/` hands every context `SearchIndexes`, whose `options(name, definition)` gives an `OpenSearchReadModelStore` the transport of `OPENSEARCH_URL` and the tenancy of the project (a filtered alias per tenant under `--tenancy shared-table`), and provisions the index of each store before a request: once without tenancy, and under shared tables for the tenant of the work, once the tenant directory of the platform lists it (`TENANTS`, or the organisations of the identity preset), so a tenant created later needs no restart and an unknown one creates no index. The start provisions best effort and never fails on search; a project with no store calls nothing, and the privacy scripts reach the copies kept in OpenSearch. A store name built twice with another definition throws `SearchNameTakenError`. `loadConfig` reads `OPENSEARCH_URL`, and `OPENSEARCH_USERNAME` with `OPENSEARCH_PASSWORD` both or neither, and refuses a `TENANTS` entry that is not lower case; the compose stack runs one node, `.env.example` and the README name the variables. No generator writes a store yet: an adapter extends `OpenSearchReadModelStore` and calls `super(search.options('billing_invoices', criteria))`. The new rule `search/store-from-platform`, an error, refuses a context that names anything of the package but the store and its refusals, names the store outside `extends`, builds it with anything but `super(<search>.options(..))`, or spreads the answer of `.options(` in any of its files. What fits a search read model and what does not, its tests, its tenants and its rights in production: `docs/tools/search-read-models.md`; each choice: `docs/adr/0009-init-wires-opensearch.md`.

**`@ddd-ts-kit/opensearch/testing` exports an OpenSearch in memory and a local node for tests.** `InMemoryOpenSearch` is an `OpenSearchTransport` that serves the subset of the REST API `OpenSearchReadModelStore` calls (strict mappings, aliases with a filter and a routing, conditional writes, the query DSL the store writes), the fake the package runs its own specs on: handed to the store, it holds an adapter to `readModelRowsContract` and `criteriaContract` in a unit spec with no server. `OpenSearchServer` serves the same node on a local port, behind the credentials of the security plugin, for a spec that goes through `fetchTransport`. A spec on a real node still proves what the fake answers differently. See the README of the package, "In the specs of a project", and `docs/tools/search-read-models.md`.

## 0.108.1

**`@ddd-ts-kit/opensearch` is on npm.** The read model store on OpenSearch, with each tenant in an index or behind a filtered alias, ships with the other packages under the version of the kit: `npm i @ddd-ts-kit/opensearch`. `init` does not wire it yet; its README shows the composition by hand, and `docs/adr/0008-a-read-model-store-on-opensearch.md` records each choice.

## 0.108.0

**The registry of permissions of a fresh project is laid out as the formatter keeps it, with no context and no audit set.** `src/platform/auth/authorization/permissions.ts` wrote `PermissionRegistry.of(` holding only the comments of its region, which Biome lays out otherwise, so `format:check` and `verify` failed on the first run of `init --authz rebac --authn none --orm none`. The sets now sit in a `permissionSets` array declared above the call, which `generate context` and `generate command --permission` fill as before, and `PermissionRegistry.of(...permissionSets)` takes them. The end-to-end check of a fresh project formats the stack with no ORM and no context.

To move: run `ddd-ts-kit init --force` to receive the new form; a registry already formatted by hand keeps working as it is.

**Under VS Code the guard reads a tool that only reads as no write.** The hooks of VS Code have no matcher, so the write hooks also run on its readers: `read_file`, `view_image`, `list_dir`, `file_search`, `grep_search`, `semantic_search`, `search_workspace_symbols`, `get_errors`, `get_changed_files`, `read_project_structure`, `copilot_getNotebookSummary`, `read_notebook_cell_output`, `test_search`, `fetch_webpage`, `github_repo`, `github_text_search`, `get_vscode_api`, `search_subagent`, `explore_subagent`, `resolve_memory_file_uri` and `memory` when it views now write nothing, whatever field names a file, so a worker that lists a folder outside its context is no longer refused. A tool the guard does not name is judged as before, a `path` as a write. Why a list of readers and not of writers: [ADR-0007](docs/adr/0007-the-guard-names-the-readers-of-vs-code.md).

**Under the regulated profile the guard of the plugin runs git only in the repository of the session root.** The session root is the folder Claude Code started the session in (`CLAUDE_PROJECT_DIR`), or else the working directory the host sends, and its repository is the one `git rev-parse --show-toplevel` finds from there, its worktrees under `.worktrees/` included. A nested repository, a submodule and a worktree of another repository are not read, at any hook: the session start and the stop say so of a project there, and the guard counts no uncommitted change nor reads a branch in it. In the repository of the root, `git status` and `git diff` leave the submodules out. Every git the guard runs, those of the runs of a context-builder included, keeps `core.fsmonitor` and `core.hooksPath` off. Under the default profile nothing changes. Why, and what git cannot switch off: [ADR-0006](docs/adr/0006-the-regulated-guard-runs-git-in-its-root-only.md).

**`@ddd-ts-kit/opensearch` keeps the read model of a projection in OpenSearch, with each tenant apart.** `OpenSearchReadModelStore` implements the `ReadModelStore` port of the kernel: the criteria of a read become the query DSL (every operator, group, sort, offset and cursor page), a write is applied only if its event is newer and only on the document it read (`if_seq_no`), and a deleted row keeps its stamp. Under `tenancy: { strategy: 'index' }` each tenant has an index of its own; under `{ strategy: 'attribute' }` one index is shared and each tenant is read and written through an alias filtered on its tenant field and routed by it, so that OpenSearch itself keeps a tenant to its documents. A search under `acrossTenants` reads every tenant or the tenants it names; a get and a write reach the tenant of the work only. The platform creates the indices with `provision(tenant)` or `ensureMapping()`: a write never creates one. The package speaks the REST API through `fetchTransport`, or any `OpenSearchTransport`, with no client library. It is not on npm yet, and `init` does not wire it: its README shows the composition by hand, and [the decision record](docs/adr/0008-a-read-model-store-on-opensearch.md) says what each choice is and what reverses it. `@ddd-ts-kit/testing` gains `readModelRowsContract`, the rows half of `readModelStoreContract`, for a store that has no rebuild yet.

**A project on ReBAC refuses to start without `NODE_ENV` while its relation tuples live in memory.** `createTupleStore` refuses production, but an unset `NODE_ENV` read as development, so `node dist/main.js` started with no `NODE_ENV` ran on the in-memory store, where a revocation reaches one instance and a restart forgets every grant. Under `--authz rebac`, `loadConfig` now reports `NODE_ENV must be set`, as it does for the development header under `--authn none`. `.env` holds `NODE_ENV=development`, the Dockerfile sets `production` and the test runners set `test`, so only a start with no `NODE_ENV` changes. Once `createTupleStore` binds a store that persists, the comment of the check says to drop it. The choice is in `docs/adr/0003-the-in-memory-tuple-store-refuses-production.md`.

To move: run `ddd-ts-kit init --force` to receive the check, and set `NODE_ENV` wherever the application starts.

## 0.107.0

**The table of `generate` kinds in the README of the CLI lists every kind and its flags.** The rows of `module`, `property` and `acceptance` were missing, and so were the flags `--module` (on the 33 kinds that write into a module of the model), `--name` of `integration-handler` and `event-handler`, `--version` of `integration-handler`, `--global` of `job`, `--number` of `adr` and `--reason` of `context`. A spec holds the table, in English and in French, against `generate --help --json`.

**The mutation reading of a change runs on GitLab and reads the runs on GitHub.** `mutation_changed` of the generated `.gitlab-ci.yml` runs on `node:24-bookworm`, the image of `install` that has git (it failed on `git fetch` in the slim image and turned every merge request pipeline red), and is allowed to fail, since it is a reading and not a gate. `mutation-changed` of the generated GitHub workflow asks `actions: read` beside `contents: read`, which `gh run list` needs on a private repository. A spec holds that every generated GitLab job whose script calls git names an image with git.

To move: a project generated before keeps its pipeline definitions on `init --force`. In `.gitlab-ci.yml`, give `mutation_changed` `image: node:24-bookworm` and `allow_failure: true`; in `.github/workflows/ci.yml`, give `mutation-changed` `permissions: { contents: read, actions: read }`.

**`init` and `doctor` say when the project is not at the top of its git repository.** In a monorepo, a project in `apps/api` has its `.github/`, `.gitlab-ci.yml` and `lefthook.yml` where GitHub, GitLab and lefthook never read them, and its `allowBuilds` where pnpm does not look from the workspace root. `init` now prints a note that names those files, and `doctor` reports a `hook project folder` finding with the same sentence as its fix; nothing is moved. The guide on teamwork has a section on running the kit in a subfolder.

**The sandbox guide says what the allow-list of domains stops and what it does not.** `sandbox.network.allowedDomains` stops a request to a host that is not listed. It judges the host and the port, never what is sent, so it does not stop data sent to an allowed host (a `git push` with a token of another account), nor the code that a command already allowed runs, such as a spec. The guide no longer claims "no exfiltration by `curl`", and says what a team adds: `permissions.deny` on the commands that send, and tokens kept out of the sandbox.

**The generated TypeORM schema says how to type a jsonb column.** A jsonb field typed `Record<string, unknown>` in the `Columns` type does not compile in the generated repository (`QueryDeepPartialEntity` of TypeORM refuses it in `insertIgnoringConflict` and `update`). The `TODO(domain)` of the generated schema and the persistence page now say to type it `JsonDocument` of `@ddd-ts-kit/typeorm` or a named interface, which compile.

**`generate` refuses a name Windows reserves for a device.** `CON`, `PRN`, `AUX`, `NUL`, `COM1` to `COM9` and `LPT1` to `LPT9`, whatever the case, are refused as the name of a context and of a concept (`con.aggregate.ts` cannot be checked out on NTFS), with one list shared by both. `--allow-name` lets a concept through where the project is not worked on from Windows.

**The `cached` aspect and the `Cached` decorator keep their entries per tenant.** In work that names a tenant, an entry is filed under that tenant as `tenantCacheKey` does, and concurrent identical calls are shared within one tenant. `AspectRuntime` gains `scope`, the `ExecutionScope` `cached` reads the tenant from, and a generated composition root gives it to `installAspectRuntime`. `cached` needs that scope, or `shared: true` for an answer that depends on no tenant: without either, a call throws an `AspectRuntimeError` that names `scope` of `installAspectRuntime` and `shared: true`, with a cache of the options as with one of the runtime. `shared: true` keeps one entry for every tenant; work under a scope that names no tenant keeps the key as written; work under an elevation (`acrossTenants`) neither reads nor writes the cache and runs the call. The testing helpers of `@ddd-ts-kit/aspects` give a scope that names no tenant. See [Cache and coordination](docs/tools/cache-and-coordination.md).

To move: in `src/platform/composition/compose-application.ts`, or a composition root written by hand, add `scope` to `installAspectRuntime` (`scope: container.resolve(ExecutionScope)` with a container, `scope` of the platform without one), or `cached` refuses at the call. A cached read meant for every tenant says `shared: true`. The cache of tenants already in place is read cold once.

**`eraseDataSubject` runs every rebuild, whatever one of them does.** A rebuild that fails no longer stops those after it, so each healthy projection drops its clear copy in the same run. As for a copy, the first failure is thrown once everything ran, and running the erasure again completes it. See [Personal data](docs/concepts/personal-data.md).

**`withFieldAccess` holds on an answer of a status the route does not declare, and the documentation says what it reaches.** Such an answer falls under the rules of every response the route declares. The rules apply to the properties of the schema they are declared on: a nested object is restricted by the property that holds it, which leaves it out whole, since a schema nested in a validation library does not go through the wrapper of the kit. See [`@ddd-ts-kit/http`](packages/http/README.md).

To move: a project that wrapped the schema of a nested object apart restricts the property that holds it instead.

**A generated client keeps a path parameter to its own segment: an empty value, `.` and `..` throw a `TypeError` before anything is sent.** Every other value is percent-encoded as before. See [Client SDK](docs/tools/client-sdk.md).

To move: regenerate the clients (`ddd-ts-kit sdk`). A caller that passes such a value now gets the `TypeError`.

**`keycloakAuthenticator` takes the access tokens of the realm and no other: a token whose `typ` claim is not `Bearer` is refused with `NOT_AN_ACCESS_TOKEN`.** An ID token is refused whatever its audience. `JwtAuthenticator` on another issuer does not change. See [Identity](docs/tools/identity.md).

To move: a spec that signs its own tokens for a Keycloak authenticator adds `typ: 'Bearer'` to the claims, as `test/e2e/support/create-credentials.ts` of a generated project now does.

**The audit pages say when an erasure reaches the masks of `subjectMasker`.** Without event sourcing `init` writes no key store and `privacy:erase` destroys no key: a project that masks this way brings the store and its table, and gives the store as `keys` to `eraseDataSubject`. See [The audit trail](docs/concepts/audit-trail.md).

**`privacy/snapshot-sealed`: a value of a snapshot named like personal data is sealed with `personalData`, as in the events.** An erasure destroys the key of the person, which reaches what a snapshot sealed and nothing else. The rule reads `<aggregate>-snapshots.mapper.ts` by name, on both sides of the mapper, and warns as the other `privacy/*` rules do; `privacy/declared-field` no longer reads such a file as a table. [Event sourcing](docs/concepts/event-sourcing.md) and the `TODO(domain)` of a generated event-sourced repository say how to seal.

To move: seal what the rule reports, with `personalData(subject, value)` in `encode` and `data.personalText(...)` or `data.personalInstant(...)` in `decode`, and change `version`. A snapshot already written stays as it is until the next one replaces it.

**The documentation of an erasure says what a cache keeps of a person.** An erasure does not reach the `Cache` port: a value a `cached` read keeps of a person stays until its time to live. [Personal data](docs/concepts/personal-data.md), the README of `@ddd-ts-kit/aspects` and the register a new project is given (`docs/privacy/register.md`) now say so; a register already written keeps its text, which the team may complete.

**The guard reads at most 16 MiB of a file it compares, and copies no more to hold it.** Past that size, the note
before a command of a worker hashes the size and time of a changed file instead of its content, and keeps no copy
of it. A file past the bound that was already changed before the command, and that changes during it, has nothing
to be put back to: it is said to the worker, who leaves it out of its commits and names it in its report, and it is
not held. The same goes for a file the guard cannot read.

**The guard reads a patch that a host gives as the text of its tool input, the `apply_patch` of Copilot CLI.** A
`tool_input` that is a string goes to the patch reader the patches of Codex go through, before the write and after
it: each file of the patch is judged by the rules of the editor tools, the scope of a worker included.

**The guard reads a patch whose file headers are indented or whose lines end in CRLF.** `*** Add File:`,
`*** Update File:` and `*** Delete File:` are read with an indent, and every line of a patch with either line ending,
as the patch tool of the host parses them. What that parser refuses stays unread: a lower case header, a wider
marker, an indented `+` or `-` line.

**The guard reads the editor tools of VS Code.** `create_file`, `replace_string_in_file`,
`multi_replace_string_in_file`, `insert_edit_into_file` and `edit_notebook_file` are judged before the write and
checked after it, the scope of a worker included: `filePath`, `oldString`, `newString`, `code`, and `replacements`,
one write per file they name. A change of the `scripts` of `package.json` is read from the text these calls leave,
and `code`, which the host merges, is asked. VS Code keeps no matcher, so the write hooks also run on its readers:
`filePath` is read for the tools that write, and a `read_file` stays a read.

**A project generated with `--authz rebac` refuses to start in production on the in-memory relation tuple store.** `createTupleStore` of `src/platform/auth/relationships/` now runs the in-memory store in development and test only, as `DevelopmentHeaderAuthenticator` does, and its error names what to bind instead: `OpenFgaRelationTupleStore` of `@ddd-ts-kit/openfga`, or a table of the database held to `relationTupleStoreContract`. `InMemoryRelationTupleStore` itself is unchanged and stays free for tests. See [Authorization engines](docs/tools/authorization-engines.md).

To move: a project on ReBAC that runs in production binds a real store in `createTupleStore`, or its start refuses. Run `ddd-ts-kit init --force` to receive the refusal and the spec that proves it.

**Under the regulated profile the guard of the plugin runs no program the project holds.** At no hook does it start the `ddd-ts-kit` or the Biome of `node_modules`. The profile is read from `agents.profile`, at the root of the project and in every folder above it, and from `.claude/settings.json` at the same levels, where `sandbox.enabled: true` with `sandbox.allowUnsandboxedCommands: false` counts as the profile: the sandbox of Claude Code denies that file to its commands. The rules the guard reads itself keep running. What the CLI answered does not: no check at the write nor at the stop, no `formatOnWrite`, no `dependenciesBeforeWrite`, no gate nor next step of a story, no map of the contexts. The session start says so in one line, a stop neither blocks on a check that did not run nor says it ran, the pipeline and the commit gate hold those checks, and `doctor` reports what it did. The message of the `Stop` hook now reads `ddd-ts-kit: guard`. See [Sandboxing coding agents](docs/guides/agent-sandbox.md).

To move: a regulated project runs `ddd-ts-kit doctor --strict`: a `sandbox.enabled` or a `sandbox.allowUnsandboxedCommands` it reports is set by hand when the project set it otherwise, or written by `init --agent-profile regulated` when it is missing. No `denyWrite` line is needed. A project that relied on `formatOnWrite` formats at the commit, and one that wants the check before the pipeline runs `ddd-ts-kit check` in the session.

## 0.106.0

**Every published package says the Node it needs: `engines.node` is `>=22.12.0` in each manifest.** `ddd-ts-kit` and the runtime packages carried no `engines` field; only `@ddd-ts-kit/eslint-plugin` did. `npm install` under an older Node now warns (`EBADENGINE`) instead of failing later on a syntax the runtime lacks, and the Node badge of the README reads the range from the published `ddd-ts-kit` instead of `unknown`.

**A guard the kit generates refuses everybody until it is written, and a project is green right after `generate guard`.** The stub of `generate guard` read `if (actor.id !== '')` before its refusal: a branch no caller takes, since the anonymous actor has the id `anonymous`, and one the generated spec did not run, so `test:coverage` failed on the 70 percent branch floor of the presentation layer with every test green. The stub now holds one line, `throw new ForbiddenError(...)`, closed by default as the fail-safe default asks, and its spec holds the one test that is true of it, a caller refused with 403, with the `it.todo` for the caller the guard is written for. The TODO of the stub says what to read from the request (`actor`, `params`) and the TODO of the spec says to hold one test per decision of the guard.

A guard already generated keeps its stub and its spec.

**A generated project and the CI of the kit install pnpm by npm, at the release `package.json` pins; nothing asks corepack any more, since Node 25 ships none.** The `Dockerfile` (both stages), the setup action of GitHub and the `before_script` of GitLab run `npm install --global "$(node -p "require('./package.json').packageManager")"`, one source for the release. The template variable `pm.corepack` is now `pm.pinned`. pnpm 12 reads the `packageManager` field and, when the running release differs, downloads and runs the pinned one (`pmOnFail: download`), so a pnpm installed once follows what each project pins. The workflows and the GitLab pipeline of the kit install `pnpm@12.11.2`, the release `init` writes, and a spec holds the three equal to it.

To move: in a project already generated (`init --force` leaves the files it wrote once), replace `corepack enable` by `npm install --global "$(node -p "require('./package.json').packageManager")"` in the `Dockerfile` (two stages), `.github/actions/setup/action.yml` and `.gitlab-ci.yml`. On a developer machine, run `npm install --global pnpm` once.

**The dependency injection page compares InversifyJS and Awilix with the three ways the kit wires, measured.** [Dependency injection](docs/tools/dependency-injection.md) now says why these two, sets them against tsyringe with `@ddd-ts-kit/di`, NestJS and manual wiring on one grid, gives when each of six wiring mistakes is found per container and what each costs in start time, memory, bundle and resolve, and recommends by need of the project and by affinity of the team. The kit generates nothing for either: a project that insists on one runs on `--di manual`, and the page gives the wiring, tried on a generated project, with its trap: `generate` keeps writing `new` beside the container, and nothing reports it. The `wiring` skill says so too.

**`@ddd-ts-kit/di` runs on tsyringe, InversifyJS or Awilix: `createApplication` and `createTestApplication` move to an entry point per container.** `@ddd-ts-kit/di/tsyringe`, `@ddd-ts-kit/di/inversify` and `@ddd-ts-kit/di/awilix` each export both functions, and `application.container` is typed as the container underneath. Every check of the graph, the buses and the lifecycle stay the kit's own, the same on the three: the whole suite of the package runs on each. tsyringe, `reflect-metadata`, `inversify` and `awilix` are optional peers, so a project installs the one it uses; the main entry point imports none of them. `createApplicationOn(container, options)` and `createTestApplicationOn(container, options)`, with the `Container` interface, wire the kit on another container. A promise bound to a port is refused by InversifyJS at its first resolution, since its `get` is synchronous; tsyringe and Awilix hand it over.

To move: import `createApplication` and `createTestApplication` from `@ddd-ts-kit/di/tsyringe` instead of `@ddd-ts-kit/di`.

**`ddd-ts-kit doctor` outside a git repository no longer claims the git hooks are in place.** It reports `hook git repository` as missing ("no git repository here: the hooks could not be read; `git init` comes first"), with the fix `git init` then `hooks:install`, and `--strict` exits 1; the summary line that names the hooks is printed only when they could be read.

To move: run `git init` before `hooks:install` in a project that has no repository yet.

**`@ddd-ts-kit/knex` exports `jsonColumn(value)`, so a list or a string in a `jsonb` column round-trips on Knex as on Drizzle, Prisma and TypeORM.** `pg` wrote a JavaScript array as a PostgreSQL array literal and a string as it is, so the mapper line that worked with an object failed with `22P02` at the first list. `jsonColumn` answers the JSON text of any value (`null` for an absent one). The generated Knex mapper names it in its TODO, and the repository contract of `@ddd-ts-kit/testing` gains an optional `createAggregateKeepingJson` that runs a case writing an object, a list and a string in a JSON column; the four ORM packages run it.

To move: a Knex mapper that writes `JSON.stringify(value)` by hand keeps working; use `jsonColumn(value)` instead. A project that runs the repository contract may give it `createAggregateKeepingJson`.

**`--di inversify` and `--di awilix`: a project runs on InversifyJS or Awilix with everything the kit gives on tsyringe.** The declared and explicit styles, the generators, the presets and the checks of `createApplication` are the same on the three, and the code of the project too: only the import of `createApplication` and `createTestApplication` and the dependencies change, so `bind()` and `register()` appear nowhere. A team that wants to write their API runs on `--di manual`: [Dependency injection](docs/tools/dependency-injection.md) gives both paths, what each costs and which to take.

**`init --force` with the flags of the first init leaves a preset's context as the team has it.** Running `init` again with `--force` and the same `--preset identity` wrote the preset a second time over its own files: the publishers of the identity context came back as the bare stubs of `generate` (the mapping of their payload and the tenant of the fact gone), and `CONTEXT.md` and `docs/behaviour/*` followed. A preset is now applied once: when its context is already written, `--preset` writes nothing of it and a note says "the identity preset is already applied: its context is yours, `--force` rewrote the platform only", so the command line of the first init plus `--force` leaves the same project as `--force` alone.

**A generated project measures on OpenTelemetry: `use_case_*`, `dependency_call_*` and the depth of the outbox and of the job queues leave by OTLP with the spans.** `@ddd-ts-kit/tracing` adds `openTelemetryMetrics({ meterName?, meterVersion? })`, the kernel `Metrics` port on the OpenTelemetry metrics API (a counter, a histogram and a synchronous gauge per name, the labels as attributes, an undefined label left out). `initTracing` registers a periodic OTLP/HTTP metric reader when `OTEL_EXPORTER_OTLP_METRICS_ENDPOINT` or `OTEL_EXPORTER_OTLP_ENDPOINT` is set, every `metricsExportIntervalMillis` (else `OTEL_METRIC_EXPORT_INTERVAL`, else 60 seconds), and none without them, where the SDK used to export metrics to `localhost:4318` by default; `OTEL_METRICS_EXPORTER=none` keeps the metrics in the process while the spans still leave, and a value other than `otlp` is read as `none`; `@opentelemetry/sdk-metrics` and `@opentelemetry/exporter-metrics-otlp-http` join its optional peers. `OutboxRelay` of `@ddd-ts-kit/events` takes `metrics` and sets `outbox_pending`, `outbox_failed` and `outbox_dead` from `store.stats()` after each tick; `QueueWorker` of `@ddd-ts-kit/scheduling`, given `metrics`, sets `jobs_waiting`, `jobs_running` and `jobs_dead` per `queue` from `store.stats(queue)`, at most once per poll interval. A generated `create-metrics.ts` answers `openTelemetryMetrics()` under the name of the project instead of `NoopMetrics` and its `TODO(platform)`, the composed application exposes `metrics`, and `main.ts` and a context run alone hand them to `startOutboxRelay`. See `packages/tracing/README.md` and `docs/guides/deploy-and-rollback.md`.

To move: in `src/platform/observability/create-metrics.ts`, return `openTelemetryMetrics({ meterName: '<project>' })` imported from `@ddd-ts-kit/tracing`; add `readonly metrics: Metrics` to `Application` in `src/platform/composition/compose-application.ts` (`metrics,` from the platform when wired by hand, `metrics: container.resolve(Metrics),` on tsyringe); give `src/platform/events/start-outbox-relay.ts` a `metrics?: Metrics` option passed to `new OutboxRelay({ ..., metrics })`, and pass `metrics: application.metrics` where `main.ts` (and each `src/apps/<context>/main.ts`) starts the relay; add `@opentelemetry/sdk-metrics` `^3.0.0` and `@opentelemetry/exporter-metrics-otlp-http` `^0.300.0` to the dependencies. A project whose `OTEL_EXPORTER_OTLP_ENDPOINT` is Jaeger alone sends the metrics where nothing keeps them: `OTEL_EXPORTER_OTLP_METRICS_ENDPOINT` points them at a store that takes OTLP metrics.

**The hooks of the plugin hold their branch floor whatever the load of the runner.** A defensive branch of the guard was reached only when a command without a word (a redirection alone) was judged after a worker left changes outside its scope, and only when `git status` had answered within the time the guard gives it: on a loaded runner the floor read 99.91 percent of the branches of `guard.mjs` with every test green (#723, three times). `isProgramPath` now reads the first word of a command as text, an absent word being no path: the same decision, one branch fewer, and the floor no longer depends on the clock. The job names the branches a run did not take since #729.

**The ABAC rule `generate job` writes permits the system actor of the job, not any actor whose id reads like it.** Under `--authz abac` the rule of the `system-grants` region was `({ actor }) => actor.id === 'system:<job>'`, so a user whose token carried the subject `system:<job>` held the permission of the command of the job through any route on that command. The rule is now `({ actor }) => isSystem(actor) && actor.id === 'system:<job>'`, and `generate job` adds `import { isSystem } from '@ddd-ts-kit/kernel';` to `platform/auth/attributes/attribute-policies.ts` once, however many jobs it grants. The grants under `--authz rbac` and `--authz rebac` already read a system actor.

To move: in `src/platform/auth/attributes/attribute-policies.ts` of a project on `--authz abac`, write `isSystem(actor) && ` before `actor.id === 'system:` in each rule of the `system-grants` region, and import `isSystem` from `@ddd-ts-kit/kernel`.

**Every git that `ddd-ts-kit` runs ignores a `core.fsmonitor` planted in the repository, and a read runs no hook of the project.** One helper of the CLI builds the arguments of each git it starts: always `-c core.fsmonitor=false --no-optional-locks`, so that a command written in `.git/config` never runs and a read does not refresh the index (which starts the `post-index-change` hook); and, for a run that changes nothing (`status`, `diff`, `ls-files`, `cat-file`, `rev-parse`, `log`, `show`, `merge-base` and the other reads), `-c core.hooksPath=/dev/null`. `commit`, `merge` and the other writes keep the hooks of the project, which are its gates. A spec of the CLI holds that no git is started any other way. The guard of the plugin already ran its own git this way.

**`@ddd-ts-kit/sentry` never sends the values a failed statement quotes: the statement reaches the tracker, its values read `[redacted]`.** Drizzle, the default ORM, writes the parameters of a failed statement after `params:` in its message, so an email or a password hash reached the tracker on any database failure. Whatever `scrubMessages` says, `scrubEvent` now redacts, in every exception of the event, its message and what an integration copied of the error (`extra`, contexts): the parameters of a `DrizzleQueryError` (`\nparams: [redacted]`), the key of a violated unique or foreign key constraint (`Key (email)=([redacted]) already exists.`, in a message or the `detail` of pg and TypeORM), the row a not-null or a check constraint refused (`Failing row contains ([redacted]).`), a value PostgreSQL could not read (`invalid input syntax for type integer: "[redacted]"`), the arguments Prisma renders of a call it refused, and a field named `parameters`, `params` or `bindings`. The statement stays, placeholders included. `scrubMessages` keeps its default `false`; `SENTRY_SCRUB_MESSAGES=true` still drops the whole message of an error that is not a `DomainError`, for a tracker hosted by a third party.

**The guard of the plugin asks before an edit that changes the `scripts` of `package.json`, and only then.** The scripts are what the gates and the pipeline run (`ci:lint`, `ci:audit`, `ci:arch:check`), and nothing stopped an edit of one. Before a write of the `package.json` of the project, the guard now rebuilds the text the call leaves in the file (the content of a Write or of a Copilot create; an Edit, a `replace_all`, the `edits` of a MultiEdit or the `old_str`/`new_str` of Copilot applied to the current file), compares its `scripts` block with the current one, and asks, naming each script added, removed or changed. A change of the dependencies, the version or any other field passes as before. A text that is not a JSON object, or a patch of Codex, whose result the guard does not rebuild, is asked too. The permissions `init` writes keep no rule on `package.json`, which a rule could not scope to its scripts.

**With the identity preset, tenants and an audit trail, a command that succeeded on an organisation is audited in the chain of that organisation.** `auditMiddleware` of `@ddd-ts-kit/audit` takes `tenantOf(message)`: the entry of a message that succeeded is written with the tenant it names, in its chain, its `actor.tenantId` still the one of the token; a failure, and the decision of `auditDecisions`, stay in the tenant of the work, so a caller who names a tenant it cannot act in never writes to its chain nor opens one. The preset writes `platform/audit/organisation-of-command.ts`, which names the organisation of `OpenOrganisationCommand` (its slug) and of the six commands that carry `organisationId`, and gives it to the audit middleware of the commands in `platform/audit/create-audit.ts`, which `init --force` wires again after rewriting that file, keeping `organisation-of-command.ts` as the team left it: the owner of an organisation reads who opened it, invited, removed, changed a role or lent a right in it, whatever organisation the token of that person named. Accepting or declining an invitation names its token only and stays in the tenant of the token; the organisation joined reads `identity.member.joined` in its own chain, as before.

To move: in a project generated with the identity preset and tenants, write `src/platform/audit/organisation-of-command.ts` as `init --preset identity` now writes it, import it in `src/platform/audit/create-audit.ts` and add `tenantOf: organisationOfCommand` to the options of `auditMiddleware` of `commands`.

**The identity preset says what a deactivated account can still do, and for how long.** The comment of `DeactivateAccountHandler`, the design of the identity context (its `CONTEXT.md`) and the guide [Bootstrap with well-designed contexts](docs/guides/bootstrap-with-well-designed-contexts.md) said that a deactivated account holds no right anywhere. The identity context refuses it at once; the other contexts read the token, so they refuse it at its next token, and a token already issued lives until it expires (300 s in the Keycloak realm the kit writes). They now say so, and that a project that wants no window checks the account at the edge.

A project already generated keeps the old comment and design text.

**The three loggers of the kit redact the same credential keys, whatever their case: `StdoutLogger`, the default of a generated project, now redacts too.** `CREDENTIAL_KEYS` of `@ddd-ts-kit/kernel` gains `clientSecret`, `client-secret`, `x-api-key`, `id_token`, `idToken`, `private_key`, `privateKey` and `passwd`, and the kernel exports `isCredentialKey(name)`, which compares a name with them without case. `StdoutLogger` of `@ddd-ts-kit/aspects`, `@ddd-ts-kit/pino` and `@ddd-ts-kit/winston` write `[redacted]` for the value of such a key at the top of an entry and one level below, so `Authorization`, `headers.X-Api-Key` or `ID_TOKEN` no longer reach the lines. A key a project adds through `redact` is compared without case by winston and one level below by pino; at the top of a pino line it is matched as written, since pino names a key there by its path. Nothing deeper than one level, nor inside a list, is looked at, as before.

**The regulated profile writes `sandbox.autoAllowBashIfSandboxed: false`, and `doctor` reports a sandbox without it.** Claude Code defaults the key to `true`, under which a bare `Bash` ask rule is skipped for every command the sandbox runs: under the profile every command that fits the sandbox ran without a prompt, and the allow-list it reviews was not a gate. Deny rules and ask rules scoped to a content held either way. The line and its reason are in the table of [the agent sandbox guide](docs/guides/agent-sandbox.md).

To move: in a project on the regulated profile, run `npx ddd-ts-kit init` again: it adds the key to the `sandbox` block of `.claude/settings.json` when the block lacks it, and keeps the keys the project set. A project that set the key to `true` keeps it, and `ddd-ts-kit doctor` reports it until it reads `false`.

## 0.105.0

**The `quality-gate` and `testing` skills load lighter: what only one situation of the work needs is read from a file beside them.** Bringing the trunk in, review remarks, coverage, the end-to-end specs and the acceptance of a story move to `quality-gate/merge-trunk.md`, `review-remarks.md`, `coverage.md` and `testing/end-to-end.md`, `acceptance.md`; the body names each in one line. "A fix" points to the `fix` skill, which holds it. The bodies shrink by about a quarter (4,800 words to 3,600), and a test holds them under a ceiling.

**The skills and agents of the plugin read the list of markers left with `todo <context> --brief`.** Where an agent only checks that no marker is left, or picks the next one, the pages now name `ddd-ts-kit todo <context> --brief` (`file:line` and the first words, the file holding the rest), which prints about half as much as the full form on a fresh context. The full form stays where an agent fills the markers.

**The test and the guide of the plugin state the budget of the skill listing in characters.** Claude Code reserves 1% of the context window, counted in characters: 8,000 on a 200k window, shared with every other skill of the session. The 20 skills the model may invoke take about 5,600 characters with their names, 70 percent of it, and a new test holds them under the 8,000 on their own. The kit accepts that in a crowded session its least invoked skills lose their description (they are still run by name). The limits of 320 per skill and 6,500 in total stay.

**The bootstrap and `ddd-ts-kit init` say `git init` before the step that needs a repository.** The `bootstrap` skill now says in step 3, before `init`, that `init` creates no repository and that `git init` is the owner's, instead of saying it after `hooks:install` had failed; the README says it above the commands of "What the agent runs"; and `init` ends its notes with one line when its directory is no git repository.

**The examples `ddd-ts-kit explain` gives for `errors/code-unique` and `governance/recorded-deviation` are accepted by a project `init` wrote.** The first shows the code list of a context under `"stack.refusals": "named"`, the form `init` writes, instead of a factory class the checker reports; the second turns `test/spec-required` off for a glob of files with its decision record, instead of for the whole project.

**`docs/ARCHITECTURE.md` says what five rules hold, and a spec holds the page to the checker.** `layer/domain-purity` refuses every Node built-in, not only the ones doing I/O; `test/spec-required` also asks a spec for a state machine, a process manager and a background job; the canonical tree lists `<context>.controllers.ts`, which `"stack.routes": "nest"` generates; the table "Who checks what" gives a row to `presentation/*`, `language/declared-vocabulary`, `persistence/no-file-content` and `files/port-not-connector`, and no longer says that `naming/*` and `language/*` are held by `ddd-ts-kit check` alone; the stepdown rule judges each helper below its first caller, not the order of two helpers. A spec of the CLI now compares these rows with the checker, the ESLint plugin and the canonical tree.

**A file of `changes/` links to pages that exist and names the packages as they are published.** The check of a pull request refuses a file of `changes/` whose link leaves the repository or leads to no file, read from the root where `CHANGELOG.md` reads it, and one that names an `@ddd-ts-kit/` package no `package.json` of `packages/` is published as. The entries of 0.100.0 and earlier that link to `../docs/...` and the To move of 0.100.0 that names a scoped package of the CLI are corrected by the release pull request, the one change that may edit `CHANGELOG.md`.

**The English and French pages of the CLI README give the same JSON answers.** `status --json` is documented as `{ next, planNext, slices, remaining }` in English too, and `merge-trunk --json` holds `client?` and `trunkMoved?` in French too, as the commands answer. The check of the French documentation now compares the JSON shapes of a page and its French page, the inline ones of the prose and the fenced JSON blocks, comments left out, which a stamp does not read.

**`ddd-ts-kit docs --help` names `--dry-run`.** The flag already listed the generated files `docs` would create, update or delete without writing them; the usage of the command, its note, the commands guide and the CLI README now say so. A spec holds the usage of each command to the flags its parser accepts.

**A rule of the kit is never in transition: `ddd-ts-kit lint` fails on every warning, and the layouts of 0.84 to 0.87 are errors.** Before 1.0 a rule that prevents a problem lands as an error, with no warning first and no version that makes it an error later (`CONTRIBUTING.md`). The `transition` of the ESLint rules is gone with what read it: `ddd-ts-kit lint` no longer lists the warnings of a rule in transition apart, and `lint --json` answers `{ errors, warnings, report }` without `inTransition`. What the kit read for one minor version is now reported as an error, whatever the severity of its rule, and read only so that the command that moves it can: the code list and the permission set where 0.86 and 0.87 kept them (`tree/closed`), a module where 0.86 and 0.87 put it (`module/complete`), the declarations of 0.84 to 0.86 (`declarations/barrel-current`). `docs --check` fails on those declarations, naming the files `docs` would write, and its JSON answer has no `warnings` field any more.

To move: run `npx ddd-ts-kit context-layout` and `npx ddd-ts-kit docs`, commit what they move, then `npx ddd-ts-kit check`; a script that reads `inTransition` of `lint --json` or `warnings` of `docs --check --json` drops it.

**The commit hooks print only what fails.** The `lefthook.yml` that `init` writes sets `output: [failure]`: a commit that passes prints one line of lefthook instead of the frame, the output and the summary of every job (3,800 characters for a commit of eleven files), and a job that fails still prints its findings with their fix. The warnings of `check` and the note that `gitleaks` is not installed no longer show on a passing commit; `ddd-ts-kit check` and `verify` still print them.

To move: a project already generated keeps the `lefthook.yml` it has (`init --force` leaves the pipeline definitions it wrote once); add `output:` with `  - failure` under `min_version` to get the quiet commit.

**`plan-waves --ready` and `status --ready` print only what a conductor can launch now.** `plan-waves --ready` keeps the first wave, whose rows have every dependency done, with its merge order, and says the later waves in one line (`Later: 4 waves, 16 batches, 32 rows`); `status --ready` lists the rows not started whose dependencies are done and counts the others in one line. `--json` carries the same reduction (`later` in the plan, `notShown` in the slices of `status`). Without the flag nothing changes: a conductor of a plan of forty rows reads the next step instead of the whole plan, and runs the command again once the wave has merged. The skill `parallel-work` names both in one line.

**`status`, `doctor` and the start of a session say first that a merge is half done.** A `merge-trunk` stopped on conflicts used to leave no trace in them, and a session resumed or compacted could commit or generate on top of it. The first line is now `Merge in progress: <branch> <- <trunk>, N paths left for you when it stopped: merge-trunk --continue or --abort`; a merge that `merge-trunk` did not start names `merge-trunk --abort` (or git) alone. With `--json`, `status` and `doctor` carry the line as `mergeInProgress`.

**`until` joins `eventually` in `@ddd-ts-kit/testing/e2e`.** `until(condition, { timeoutMs, intervalMs })` waits for a condition that returns a boolean (a counter, a list) with the same polling as `eventually`, and fails with the same message when the time is up. The test support of the brokers and of the HTTP adapters now reads it instead of keeping a loop of its own.

**The specs of a background job and of the timeout of a process arrange through the world of their context once `generate test-world` wrote it, as the specs of a command, a query and a job do.** They take the test application (or the test buses, on a context wired by hand) from `a<Context>World()`, where they built the module, the application and an authorizer themselves. A background job is enqueued by the holder of the permission of its command (`holdersOf`), or by `anActor().build()` when the command is public, where it was a literal `clerk-1`; the guard spec builds its caller with `anActor()` too. A spec generated before the world says that `generate test-world` would shorten it. A spec already generated keeps its arrangement.

**The specs of a guard, an adapter and a search reader are titled in words, and the behaviour page heads every spec in words.** A generated guard spec reads `Who may pass the not banned guard`, a remote or simulated adapter spec `The remote tax calculator`, a search reader spec `The reader of search invoices`, where they read a class name. In `docs/behaviour/<context>.md`, a spec that fits no use case, model nor reaction (a policy no use case requires yet, a guard, a contract, an end-to-end journey) is headed as the model is, `Not banned (guard)`, where it was headed by its file name, `not-banned (guard), in unit`; the directory its section names is no longer repeated, a module folder below it still is.

To move: run `npm run docs:generate` and commit the pages it rewrites; `docs --check` fails until then. A spec already generated keeps its title.

**A spec the kit generates for an adapter, a translator, a domain service, an aggregate or a guard asserts something about the project, or leaves the rule planned.** The remote adapter spec no longer checks that its class is an instance of itself, the guard spec no longer checks a property of the kernel, and the aggregate spec no longer asserts that reading its state records no fact: the first business intention stays an `it.todo`. The translator spec holds the empty record it answers until its mapping is written, and the domain service spec holds that the service takes nothing when it is built (`toHaveLength(0)`), a port or a store being no part of it. A project already generated keeps its specs as they are.

**`--json` of `generate`, `init`, `docs` and `sdk` leaves out the lists that hold nothing, and says once the directory every path shares.** `dryRun` appears under `--dry-run` only, `created`, `updated`, `deleted`, `skipped`, `kept`, `unwritable`, `todos` and `notes` only when they hold something, and when every path of the run starts with the same directory it is printed once as `root` (`"root":"src/contexts/ordering/"`) and each path, of the lists and of `todos`, is written from it. A `generate port` run prints `{"root":"src/contexts/ordering/","created":["application/ports/payment-gateway.port.ts",...]}`; a run that also rewrites `docs/behaviour/` prints its paths whole, as before. The text output does not change.

To move: a script that reads `--json` joins `root` (when present) to each path before it opens a file, and reads an absent list as an empty one: `const { root = '', created = [], todos = [] } = JSON.parse(stdout)`.

**The rule files of the domain, application and infrastructure layers tell of event sourcing only in a project that turned it on.** With `eventSourcing: "off"`, the default, `.claude/rules/domain.md`, `application.md` and `infrastructure.md` and their Copilot copies under `.github/instructions/` leave out the paragraphs on event-sourced aggregates, the event store and `EventSourcedRepository`, which an agent read in every session for an option the project refuses. `init --force --event-sourcing on` writes them.

To move: nothing to do; a project already generated keeps the paragraphs until it runs `init --force`.

**Under `--value-objects result`, the generated spec of a value object asserts the code of the refusal, as it does with throwing factories.** `refuses an empty value with a coded error` reads `expectRefusal(InvoiceNumber.create('  '), 'INVARIANT_VIOLATION')` on the `Result`, where it asserted only that `ok` was false. A spec already generated keeps its assertion.

**The unit project of a generated Vitest config runs without isolation (`isolate: false`), four to eight times faster.** Every handler spec imports the declarations of its context, which Vitest evaluated again for each spec file; each worker now evaluates them once. On a generated project of 33 unit spec files (126 tests), two workers under `nice -n 10` and foreign load, `vitest run --project unit` took 10.1 to 21.1 s before and 2.3 to 5.1 s after, the same tests passing; the example passes its 251 unit spec files either way (39 s isolated, 9 s without). The integration project and Jest keep their isolation, and the budget of a spec file, which leaves the loading of its modules out, keeps its meaning. A module of the project that keeps state from one spec file to the next needs `isolate: true` in the unit project again.

To move: in `vitest.config.ts`, add `isolate: false` to the `test` of `UNIT_PROJECT`, or run `init --force`.

## 0.104.0

**A role folder holds its role files and nothing else: a barrel, a JavaScript file and a port with no abstract class are reported.** `naming/suffix` no longer lets an `index.ts` through in a role folder that has a suffix, alias or not; `tree/closed` reports a `.js`, `.mjs`, `.cjs`, `.jsx`, `.tsx`, `.mts` or `.cts` file anywhere in a context, which no rule read; `ports/abstract-class`, in `ddd-ts-kit check` and in ESLint, reports a port file that declares no class at all, such as `export type InvoiceRepository = { ... }` or a token alone.

To move: import each file of a role folder by its own path and delete its `index.ts`; write a `.js` file of a context in TypeScript, or delete it if a build wrote it; declare each port as `export abstract class` with abstract members.

**`layer/application-inward` and `layer/domain-purity` read the entry imported, not only its package.** An allow-list that names `@ddd-ts-kit/auth` or `@ddd-ts-kit/kernel` let every entry of the package through, so a handler could import `@ddd-ts-kit/auth/passport` or `/jwt` and an aggregate the test doubles of `@ddd-ts-kit/kernel/testing` with no report from `ddd-ts-kit check` or ESLint. The entries of the kit that hold an adapter, the wiring of a container or test doubles (`@ddd-ts-kit/auth/jwt`, `/passport`, `/rebac`, `/di`, `/testing`, `@ddd-ts-kit/kernel/testing`) are now reported in `domain/` and `application/`, unless the allow-list names that entry itself.

To move: move the import to `infrastructure/` or `src/platform` (an adapter, the wiring) or to a test (a test double); or name the entry in `domainAllowedPackages` or `applicationAllowedPackages`, with its deviation recorded.

**ESLint reads `<module>/<module>.module.ts` as a module file, as `ddd-ts-kit check` does.** The module file of a module of the model was read as a file at the root of its context: `clean/function-size` reported its `register` past 30 lines, which a generated project with a large module failed on in its own lint, and `events/consumer-idempotent` did not see a bare `subscribe` there. Every rule of the plugin now reads it as the module file of the context.

**`ddd-ts-kit explain` gives a reason and both examples for every rule, the ones ESLint or the formatter decides included.** The 19 rules of `@ddd-ts-kit/eslint-plugin` that `ddd-ts-kit check` does not judge, `domain/no-generic-error` among them, and `clean/formatted`, which Biome decides, printed their description and the tool that checks them, and nothing else. They now print why the rule exists, a bad and a good example, then the tool that checks them; under `--json` they carry `why`, `bad` and `good` beside `checkedBy`.

**`domain/no-generic-error` names the step of the form of the project, and `generate error` refuses a refusal named after another class of the context.** Under `"stack.refusals": "named"`, which `init` writes, the message sent to `generate error <context> <Concept> <refusal>`, the step of `factories`, which the named form refuses; it now says `generate error <context> <Refusal> for<Subject>`. `generate error billing Invoice forOverdue` wrote a refusal class `Invoice` beside the aggregate `Invoice`; it now stops and asks for a name of what is refused.

**`domain/no-generic-error`, the `purity/*` rules, `test/no-mocks` and `test/no-only-no-skip` read the obvious variants of what they forbid.** `throw new TypeError(..)` and the other errors of the language, and an error thrown through a `const` (`const failure = new Error(..); throw failure;`), are reported by `domain/no-generic-error`; `const { env } = process`, `const { now } = Date` and `const { random } = Math` by the `purity/*` rules, in ESLint and in `ddd-ts-kit check`, and a `const` alias of the global (`const clock = Date; clock.now()`) in ESLint; `vi`, `jest` and `it` under an import alias (`import { vi as mocks, it as scenario } from 'vitest'`) by `test/no-mocks` and `test/no-only-no-skip`, and by every rule of the plugin that reads a test.

To move: throw a refusal of the context where a `TypeError` or a `RangeError` was thrown in `domain/` or `application/`; take what a destructuring read from `process`, `Date`, `Math` or `crypto` from a port (`Clock`, `IdGenerator`, a configuration value); replace the mocks and the `.only` or `.skip` an alias hid, as for the runner under its own name.

**`describe` names the lines of `CONTEXT.md` that people write, and a worker reads no more.** Its `language:` line reads `src/contexts/<context>/CONTEXT.md:1-76 (4 terms)`, and `describe --json` carries `docHead`, the last of those lines. The briefing of `worker-scope`, the `context-builder` agent and the `use-case` skill read `CONTEXT.md` above its generated `## Reference`, then `describe` once, instead of reading the same facts twice.

**`plan-waves` orders a row whose Context is `platform` (the work of `src/platform/`) or `all` (a slice across every context).** Both names are accepted without a declared context and refused as the name of a context by `generate context` and `init --context`, the `plan-slices` skill documents them, and no worker brief is written for such a row: the conductor owns it. The slices of the scheduling example (M1.10, M1.38, M1.39) are planned again.

**The session preamble names `pnpm exec ddd-ts-kit` on a pnpm project, not `npx ddd-ts-kit`.** The commands it suggests are the ones `AGENTS.md` documents and the allow list of `.claude/settings.json` permits, so none asks for a permission. An npm project keeps `npx`.

**`story` no longer prints `met` beside an open box for a story with no specification, and `measures` no longer says "Measures of none".** The acceptance phases say `not evaluated: no specification`, and a repository with no branch to read is titled `Measures of the repository (no branch)`.

**`story` no longer ticks "origin recorded" and "report" on the untouched template.** A `From:` or `Built with:` line, or the `npm run verify` line of `### Verification`, that still holds a `<placeholder>` is not written, and the close gate stays shut until the story skill fills it.

**`story-scope --from` refuses an intent whose status is `draft` even when the comment of the template says `Status: accepted`.** The gate reads the status line of the intent, no longer the comment copied from `intent-template.md`.

**The `use-case` skill names the command that prints the spec titles of a slice.** Before the pull request it reads `npx ddd-ts-kit digest --base <trunk>`, which lists the titles under `New spec titles`, instead of asking for a section of the behaviour page with no way to read one.

**The briefing of `worker-scope` asks a worker for `describe <context>` as text and for the `todos` each generator prints.** It named `describe --json`, which says the same in more size, and a `next` place that no generator prints. It now says what the `parallel-work` briefing template says.

**`check` and `check-file` refuse a path that exists nowhere, and `check` a folder that holds no TypeScript file to read.** A mistyped or moved path used to read as "0 errors" with exit 0, which the skills take as the proof that a file is clean; it is now an error naming the path, with exit 2. `check-file --content-from` still accepts a path that is not written yet. `lint` of a pattern that matches no file already answered with one sentence and no stack.

To move: a hook or a script that called `check-file` on a path that may not exist yet passes the text with `--content-from`.

**A checkout with CRLF line ends passes `check` and `docs --check` on code nobody edited.** Under `core.autocrlf=true` (Git for Windows, WSL 2 clones) `clean/braces` reported every multi-line body and `docs --check` listed every generated page as stale, with nothing to commit after `ddd-ts-kit docs`. Files are now read with any line end, and a file the kit writes again is written with LF, as before. `init` writes no `.gitattributes` and `doctor` does not ask for one: reading with any line end covers the gates.

**`--json` now holds on `lint`, `drizzle-generate`, `knex-generate`, `prisma-generate`, `typeorm-generate` and `depcruise-config`, as `--help` says of every command.** `lint --json` answers `{ errors, warnings, inTransition, report }` on one line, `report` being the JSON report of ESLint; the four `*-generate` commands answer `{ code, written, messages }` and send the output of the ORM tool to stderr; `depcruise-config --json` answers `{ file, config }` (and `{ file, written }` with `--write`). A spec holds every command of the table to one line of JSON.

**`cited`, `digest`, `verify-slice`, `mutation`, `affected` and `story-scope` give `origin/main` as the example of a ref only where it resolves.** In a repository with no remote their refusals now say `<branch, tag or commit>`, as `plan-waves` and `worker-scope` do, instead of a ref the next command would refuse.

**`plan-waves` prints `--base origin/main` only when that ref resolves.** In a repository with no remote (before its first push) the briefs it prints left out a base that `worker-scope` refused, and the refusal repeated it as its example. The briefs now carry no `--base` there (`worker-scope` cuts from the current branch), and the refusals of `worker-scope` say `--base <branch, tag or commit>`.

## 0.103.0

**A `merge-trunk` stopped half way can be continued with `merge-trunk --continue`.** The state of the merge is written as soon as the merge starts and after each step, not only at the first stop for a person, so a merge killed on the automatic path no longer needs a plain `git commit`, which skips the steps merge-trunk runs (regenerate, the migrations replay). A merge in progress that holds no state is now refused with `npx ddd-ts-kit merge-trunk --abort` named first.

**`merge-trunk` and `verify-merge` say when a shallow clone is why they cannot compare two sides.** Where the clone holds no commit shared by the branch and the trunk, `merge-trunk` no longer blames git (`could not lookup commit ''`) and `verify-merge --since` no longer answers nothing at exit 0: both refuse with exit 2, name the shallow clone and give `git fetch --unshallow` (or a deeper `--depth`) as the fix.

**Two `generate` or two `drizzle-generate` started at once no longer lose each other's work.** Every `generate` that is not a dry run now holds the lock of the project, not only the kinds that write outside their context: two `generate entity --term` at once used to leave glossary rows out of `CONTEXT.md` at exit 0. `drizzle-generate` holds it too, so two of them no longer leave a migration out of the journal. A second command waits up to five seconds, then exits 2 naming the command that holds the lock.

**The end-to-end sweeps over every stack remove each project once its case has ended.** A case of `first-minute-*` kept its project, with a copy of every package of the kit, until the whole file had run, so the disk of a runner grew with the number of stacks and the shard ended on `ENOSPC`. This changes the tests of the kit only.

**`drizzle-generate` and `typeorm-generate` say before they run that the migration will drop the tables of a context the schema index no longer lists.** The warning gives the tables and the fix, and the exit code does not change. It reads what the tables files of the context export, under whatever file name, and a comment in the index lists nothing; a table removed from those files on purpose is not concerned.

**`generate worker` and `generate service` leave what `init` writes for a project with a worker or a service.** `.env.example` says that `RUN_JOBS` defaults to false, a service joins the compose file with one blank line before `volumes:`, and the entry of `apps/` comes last in `knip.json`, where the generators add it.

**`init --force` keeps what the generators wired: at the same version `git diff` is empty.** It rewrote the files `init` owns from templates whose regions are empty, so the tables of a context left the schema index (on Drizzle the next `db:generate` wrote `DROP TABLE`), its events the audit trail, and the grants, the job settings, the values of the gateways and the policies went with them. Each rewritten file now takes the template of the new version with what its `ddd-ts-kit:*` regions held; the grants of `roles.ts`, the role vocabulary, the schemas and preview features of the Prisma datasource and the services of `docker-compose.yml` stay too, with the imports they name. The tables and the audited events a region does not hold, as after an earlier `--force`, are listed again from the tree, what a preset changed in the authorizer and the authenticator is applied again, and the journal of drizzle-kit is no longer emptied. What it cannot keep is named in a note, file by file, with the command that writes it again, and the note says that nothing is lost only when that is so: a region the new version no longer holds, a marker without its partner, a `roles` object it cannot read to its end, left out whole, and the repositories left on the ORM a flag changed. A flag that changes the ORM or the wiring leaves out the lines of the old stack. A file with Windows line ends is written with the line ends of the template, and a `roles.ts` of an older template gets its `system-grants` region back.

**`generate e2e` writes `tenantId: 'acme'` in the actors of its spec where the project has a tenancy.** Under `--tenancy shared-table` the spec was red from the start (a 500, `NoCurrentTenantError` raised by the tenant-scoped repository); it now passes until a business decision changes it, as it does without tenancy. A context declared the control plane keeps the actors without a tenant.

**`generate query` writes a fake that extends the in-memory reader, so the handler spec runs the `read` it generated.** The coverage gate of the infrastructure layer no longer fails right after a plain query: before, the fake implemented the port and nothing ran the adapter, as only `--search` had it run. The adapter keeps its canned `answer` as a protected field, the fake sets it.

**The generated README and `docker-compose.yml` give the command that starts a compose profile: `docker compose --profile observability up -d --wait`.** They said `pnpm run infra:up --profile observability`, which fails with "unknown flag: --profile" because the flag goes before `up`. The same for the `identity` and `errors` profiles.

**The generated Vitest config keeps the reporters Vitest picks itself, and the Jest config asks for `summary` under a coding agent.** The explicit `reporters: ['default', ...]` replaced the terse reporter Vitest chooses when `AI_AGENT` or `CLAUDECODE` is set; the budget reporter is now added after `configDefaults.reporters`. A person sees no change.

To move: in `vitest.config.ts` write `reporters: [...configDefaults.reporters, '@ddd-ts-kit/testing/budget/vitest']` and import `configDefaults` from `vitest/config`; in `jest.config.js` use `'summary'` in place of `'default'` when `process.env.AI_AGENT` is set.

**A new project gives `vitest` and `@vitest/coverage-v8` the same range (`^5.0.3`).** Every test run printed "Running mixed versions is not supported" because the coverage package was pinned exactly while `vitest` resolved to a later patch.

To move: in a project already created, write `"@vitest/coverage-v8": "^5.0.3"` in `package.json` and install again.

**`db:migrate` finds `DATABASE_URL` in `.env` on the four ORM.** The README copies `.env.example` to `.env` and runs `db:migrate`, but the CLI of knex, Prisma and TypeORM reads no `.env`: only drizzle-kit reached the database, and the three others failed on the connection unless the shell exported the variable. `knexfile.js`, `prisma.config.ts` and the data source of TypeORM load the file when it exists, and what the shell sets wins.

To move: add to the top of `knexfile.js`, `prisma.config.ts` or `src/platform/database/data-source.ts` the lines `if (existsSync('.env')) { process.loadEnvFile('.env'); }`, with `import { existsSync } from 'node:fs';`.

**On Knex, `db:generate` writes the migration, and a table generated after the first one reaches the database, existing or fresh.** Knex has no schema diff: `generate repository` added a table to `createTables` only, `db:generate` gave an empty stub, and `migrations/00000000000000_initial.js` called the compiled `createTables` of today, so that a table written by hand in a migration failed on a fresh database with `relation already exists`. A project on Knex now has the steps of the three other ORM: `init` writes no migration, `npm run db:generate initial` writes the first, `npm run db:generate add-invoices` the next, `npm run db:migrate` applies them, and a file holds its SQL and calls nothing of the application. `db:generate` is `npm run build && ddd-ts-kit knex-generate --name`: it compares `createTables` with the migrations replayed, both on PostgreSQL in process, with no server, and writes the new tables, columns and indexes; a column changed or dropped and a table dropped are listed as a `TODO(domain)` of the migration; with nothing different it writes nothing; `--custom` writes the empty migration of knex. `db:migrate` no longer builds. The difference with the three others is in the persistence skill.

To move: on a project with no shared database, delete `migrations/00000000000000_initial.js`, set `db:generate` to `npm run build && ddd-ts-kit knex-generate --name` and `db:migrate` to `knex migrate:latest`, add `migrations/.gitkeep`, run `npm run db:generate initial` and migrate again from an empty database. With a deployed database, keep `migrations/00000000000000_initial.js` under its name, since knex refuses a recorded migration that is missing, and replace its `up` by the SQL of the tables that database got from it. To get that SQL, in a copy of the project at that commit, never in the project itself, delete the file, set the two scripts, run `npm run db:generate initial`, and copy the `up` of the migration it writes into the kept file, whose name and `down` stay as they are; knex never runs a recorded file again. Set the two scripts in the project too. Then `npm run db:generate <what-it-does>` writes what the database lacks, and the history replays on a fresh one.

**On TypeORM, `db:migrate` builds first, and runs what `db:generate` just wrote.** The data source reads `dist/migrations`, and a migration is written after the build: the README ended on `No migrations are pending` with one table, `migrations`, and `npm run dev` then logged failures of the outbox relay. `db:migrate` is now `npm run build && typeorm migration:run -d ...`.

To move: add `npm run build && ` at the start of the `db:migrate` script of `package.json`.

**The `TODO(domain)` of a command handler asks only what its flags left open.** A handler generated with `--creates` says to keep `create` and pass the facts of the command as value objects, instead of offering the other option too; the handler that changes an aggregate no longer describes `--creates`.

A handler generated by an earlier version is not rewritten when a policy comes later: it gets a `TODO(domain)` marker where it asks, as before.

**`generate domain-event` refuses a fact that starts with its aggregate.** `generate domain-event ordering Order "Order Confirmed"` used to write `OrderOrderConfirmed`; it now stops and names the form to use, `Confirmed`. The refusal applies where the event would be created: `generate domain-event`, and `event-handler` or `integration-event` when the event file is absent; a handler for an event that exists is never refused. `--allow-name` lets a name through that is right as typed.

To move: a project that already holds a stuttering event renames it by hand; nothing else changes.

**`generate aggregate --birth` on an aggregate that already exists no longer writes an event the aggregate does not record.** The aggregate is kept, the birth event and its spec are not written, and a `note:` says that `--birth` applies to a new aggregate: add the event with `generate domain-event`, or replace the aggregate with `--force`. `--event-sourced` is the same: on a kept aggregate nothing event-sourced is written (no mapper, builder or spec), and the note says it applies when the aggregate is created.

**`generate context` and `init --context` refuse a name no other kind can write into.** `shared-kernel` (every kind reads it as the shared kernel), the name of a layer or of a folder of a context (`domain`, `test`...) and a technical grouping alone (`shared`, `common`, `core`, `utils`, `platform`...) used to create a context that `generate aggregate` and the other kinds then refused. They are refused up front, with the reason. Only the whole name is judged: `core-banking` or `platform-fees` are accepted.

To move: a project that already has a context named by one of these whole names renames it, or keeps it and writes into it by hand.

**The glossary refusal of `generate query` and `generate command` lists the missing words of the use case and of its permission together.** `GetOrder --permission order.read` used to refuse `get`, then, one run later, `read`; one message now lists both with their `--term` flags. The permission is named as a permission, and its technical words are judged in the same pass.

**`generate policy` and `generate command|query` ask a policy in the use cases of a module of the model too.** A policy that refines the permission of `PayInvoice` made the handler ask it only when the use case sat outside a module; inside one, the handler never called `access.authorize` and `authz/policy-asked` reported it. Both orders now work, with or without `--module`.

To move: a handler generated inside a module before a policy existed gets its `access.authorize` call by hand.

**`generate query` refuses a name that starts with `List` and names the `Search<Things>` form.** `generate query billing ListInvoices` used to ask for a `List` term in the glossary and, once given, wrote files that `naming/search-not-list` reported. It now stops first: `SearchInvoices`, with `--term "Search=..."` when the glossary lacks the word. The use-case skill says the same.

**The fix of `test/spec-required` names `test/unit/<module>/` for a file of a module of the model.** It used to name `test/unit/`, and the spec created there was reported by `module/complete` as a file outside every module.

**The `TODO(domain)` of a generated state machine spec names the refusal the style produces.** Under `"stack.refusals": "named"` it no longer sends to an `<Aggregate>Error` class the project does not have, and says to use `generate error <context> <Refusal> <factory>`.

**`ddd-ts-kit drizzle-generate`, `prisma-generate` and `typeorm-generate` refuse a project of another ORM before they write anything.** The refusal names the ORM of the project and the script that fits it (`pnpm run db:generate <what-it-does>`, with `ddd-ts-kit <orm>-generate` for Drizzle, Prisma and TypeORM; Knex has no generate command of the kit). Before, `prisma-generate` on a Drizzle project said to run `npm install` and left a `prisma/` folder behind. No project has to act.

**`ddd-ts-kit init` run again on a project checks every flag and says which one it did not apply.** The project keeps the stack recorded in its config, as documented, but a flag with a value no choice accepts (`--http nope`) is now refused with exit 2, as in an empty directory, and a flag that names another choice than the recorded one (`--http fastify` on an Express project) is said in a note, with the `init --force` command that changes it. No project has to act.

**`ddd-ts-kit init` no longer accepts in silence two choices that do nothing.** `--orm none --event-sourcing on` is kept and now says in a note that the events of an event-sourced aggregate, their only record, live in memory and are lost when the process stops. `--allow-no-outbox "<reason>"` on a stack that keeps the outbox (no `--events in-memory`, or no ORM) is refused with exit 2, since no deviation exists to record there and the reason would be lost.

To move: drop `--allow-no-outbox` from a command that does not also ask for `--events in-memory` with an ORM.

**The fix of a refusal of the CLI is written for the package manager of the project.** `ddd-ts-kit lint` without ESLint on a pnpm project says `pnpm install --frozen-lockfile` instead of `npm ci`, and the generators and the other refusals that said `npm install` or `npm run` say `pnpm install`, `pnpm run`, as the project does. The manager is read from the config, the notes of the formatter and of the locked files go through the same place, and a project with no config keeps npm. No project has to act.

**Seven small refusals of the CLI now give a next step that is right and runnable.** `mutation` says its report covers the domain and application layers; `generate route` for a use case that does not exist gives the whole `generate command` line (`--permission` or `--public`); `generate gateway` to a context that already depends on this one is refused as a cycle instead of telling to declare it; `move-to-module` with no module says so; `build-aliases --project` says when the file does not exist; `lint` reports a pattern that matches no file and a formatter ESLint cannot load as a refusal with a fix, not a Node stack; `depcruise-config --check --write` is refused with exit 2 instead of writing the file. No project has to act.

**The Claude jobs of the generated pipeline install their agent with npm at a pinned version, and the headless design pass loads the plugin at the tag of the kit version the project uses.** On pnpm, the default, the install of Claude Code no longer asks for a global bin directory the runner does not have, so `intent-to-spec` and the GitLab Claude jobs run. A global `npm install` is no longer translated for pnpm, and `renovate.json` keeps the pinned version of the agent up to date.

**The Dependabot file `init` writes waits seven days for a release of each ecosystem, and the Renovate preset pins the digest of every container image.** Security updates are not delayed.

To move: add `cooldown: { default-days: 7 }` to each ecosystem of your `.github/dependabot.yml` and `docker:pinDigests` to `extends` of `renovate.json`, or take the new files.

**An edit of the composite actions, the pipeline scripts, the GitLab includes, the hooks of the gates, the dependency bots, the Stryker config and `pnpm-workspace.yaml` is asked, with the workflows.** The permissions that `init` writes and the editor hook of the plugin both name them, and the hook also asks about `REVIEW.md`.

To move: run `npx ddd-ts-kit init` again to merge the new rules into `.claude/settings.json`.

**The generated GitHub workflows keep no token in the checkout, read the base branch of a pull request through the environment, and the two Claude jobs hold no identity token.** `persist-credentials: false` is on every checkout but the one of `intent-to-spec`, which pushes its branch. `claude-review` and `claude-triage` no longer declare `id-token: write`; a project that reaches the model through a cloud provider with an identity token adds it back to the job.

To move: run `init --force` to take the new workflows, or add `persist-credentials: false` to your checkouts.

**The base branch of a pull request reaches a script of the generated and of the kit's own workflows through the environment, never through the text of the script.** The mutation job of `ci.yml` and `intent-to-spec` read it as `$BASE_REF`.

**The production gate reads a release named with a dash, an underscore or a dot.** `deploy-production`, `deploy_production` and `db:migrate-production` are held for approval as `deploy:production` is, and `non-production` and `pre-production` are not read as production.

To move: a project that wrote its production gate before keeps the old reading until it takes the new `.claude/hooks/production-gate.mjs` (`init --force` after saving the lists it edited).

**The job of the release workflow that publishes to npm installs and builds nothing.** A first job installs, builds and packs each package; the job that holds the publishing identity downloads those tarballs and publishes them.

**A path no route serves is answered 404 `NOT_FOUND` as a problem on Express, Fastify and Hono, as on Nest.** Express answered the HTML page `Cannot GET /path`, Fastify `{ message, error, statusCode }` and Hono the text `404 Not Found`, so a client that reads every error of the service as a problem failed on this one. `problemNotFoundHandler` of `@ddd-ts-kit/http/express`, `@ddd-ts-kit/http/fastify` and `@ddd-ts-kit/http/hono` answers it with the identifiers of the request and logs it at `info`, as `ProblemExceptionFilter` now does on Nest (a scanner probes paths by the thousand: no warning per probe), and the generated `start-http-server.ts` installs it.

To move: in `src/platform/http/start-http-server.ts`, import `problemNotFoundHandler` beside `problemErrorHandler` and install it with the logger of the application: on Express `app.use(problemNotFoundHandler({ logger: served.logger }))` after the routes and before `problemErrorHandler`, on Fastify `app.setNotFoundHandler(...)`, on Hono `app.notFound(...)`.

**A save that takes a value a unique constraint keeps (an email) is refused as `CONFLICT` on the four ORM, not as a lost update or a 500.** The first save of an aggregate ignored any conflict on Drizzle, Prisma and TypeORM, so a new aggregate with a taken email wrote nothing and `optimisticUpdate` raised `ConcurrencyError`, a 409 `CONCURRENCY_CONFLICT` that a client retries for nothing; on Knex the driver error went through as a 500. Now the first save ignores a conflict on the id alone (`onConflictDoNothing({ target: primaryKeyOf(table) })` on Drizzle, the primary key as the table declares it, `insertIgnoringConflict` of `@ddd-ts-kit/typeorm` on the primary key, as on Knex), Prisma, whose `skipDuplicates` names no target, tells a taken id from another value with `rowsCreated` of `@ddd-ts-kit/prisma`, and `optimisticUpdate` raises the new `UniqueViolationError` of the kernel, a `ConflictError` (code `CONFLICT`, 409) whose `cause` is the error of the driver (`23505`, `ER_DUP_ENTRY`, `SQLITE_CONSTRAINT_UNIQUE`, `SQLITE_CONSTRAINT_PRIMARYKEY`, a raw `SQLITE_CONSTRAINT` of libsql that names a unique key, `P2002`), on an insert and on an update alike. `repositoryContract` of `@ddd-ts-kit/testing` takes `createAggregateTaking` to prove it on an adapter over a table with a unique column. On MySQL, whose `INSERT IGNORE` names no conflict target, `insertIgnoringConflict` of Knex and of TypeORM asks whether a row holds the key when nothing was written, as `rowsCreated` does.

To move: a client that retried the 409 `CONCURRENCY_CONFLICT` of a taken value now gets a 409 `CONFLICT`; a handler that has its own refusal for it catches `UniqueViolationError`. A generated repository changes its first save: on Drizzle `.onConflictDoNothing({ target: primaryKeyOf(<table>) })`, `primaryKeyOf` imported from `@ddd-ts-kit/drizzle/postgres`; on Prisma `insert` answers `rowsCreated(created, { id, holders: () => <table>.count({ where: { id } }) })` (with `...tenantWhere(this.scope)` on a tenant table); Knex and TypeORM need no change. `insertIgnoringConflict` of `@ddd-ts-kit/typeorm` ignores a conflict on the primary key only: a call that relied on it to skip a row for another unique constraint writes that statement with `.orIgnore()`.

**A project generated on Prisma sets how long a unit of work waits for its transaction and how long it may run, and answers 503 beyond, not 500.** The generated `persistence-over.ts` passed no options to `createPrismaUnitOfWork`, so Prisma gave up a transaction after 2 seconds of waiting for a connection or 5 seconds of work: a burst of 400 commands on a pool of 10 lost half of them, and every one was a 500. The generated config now reads `DATABASE_TRANSACTION_WAIT_MS` and `DATABASE_TRANSACTION_TIMEOUT_MS` (10 and 30 seconds by default: not more, since a caller gives up near 30 seconds, and a connection held for an answer nobody reads sheds no load) and hands them over as `maxWait` and `timeout`. A transaction Prisma could not start or ended (`P2028`, `P2024`), or a connection the pool of Knex did not give in time (`KnexTimeoutError`), rejects the unit of work with the new `TransactionTimeoutError` of the kernel, code `SERVICE_UNAVAILABLE`, which the default error mapping of `@ddd-ts-kit/http` answers 503. It is a fault of the infrastructure, not a business refusal: `retry` tries again, a circuit breaker counts it, the error reporting sees it, and the problem says nothing of the driver. Drizzle and TypeORM wait for a connection of their pool and bound no transaction in time: they need no such setting.

To move: a project on Prisma adds `readonly databaseTransaction: { readonly waitMs: number; readonly timeoutMs: number }` to `AppConfig`, reads it in `load-config.ts` (`env.integer('DATABASE_TRANSACTION_WAIT_MS', { fallback: 10_000, min: 1, max: 3_600_000 })`, and `DATABASE_TRANSACTION_TIMEOUT_MS` with `fallback: 30_000`), passes `config.databaseTransaction` from `openPersistence` to `persistenceOver(client, transaction)`, and there to `createPrismaUnitOfWork(client, { maxWait: transaction.waitMs, timeout: transaction.timeoutMs })`; `ddd-ts-kit init --force` rewrites these files while git holds them.

**A project generated on Express fails at start when its port cannot be bound.** Express 5 hands the error of `listen` to its callback, which the generated `start-http-server.ts` ignored: on a port already in use the process logged `listening` on port 0, served nothing and stayed up until its signal. The start now rejects with the error of `listen` (`EADDRINUSE`), as on Fastify, Hono and Nest, and the process exits before it logs `listening`.

To move: in `src/platform/http/start-http-server.ts`, `listen` takes `(resolve, reject)` and calls `app.listen(port, (error) => (error === undefined ? resolve(server) : reject(error)))`.

**`assertTopology` of `@ddd-ts-kit/kafka` fails with `BROKER_UNAVAILABLE` when the cluster cannot be reached, even with no topic to create.** It reached the cluster only to create a missing topic, so a service that subscribed to nothing yet, or whose topics all existed, or that may not create topics, started and logged `listening` with no broker. It now asks the cluster for its topics first, as the NATS, RabbitMQ and Redis buses reach their server, and gives up after `connectTimeoutMs` (10 seconds by default): a generated service with `--broker kafka` fails at startup, never at its first record.

To move: a start without a reachable cluster, which used to pass, now rejects with `BROKER_UNAVAILABLE` after `connectTimeoutMs`: start Kafka before the service (or a test that starts it), or point `KAFKA_BROKERS` at a cluster that answers.

**Every file the guard reads is a regular file read within its bound.** The config, the plan, a scope file, the state of a worker, a file counted for the size of a commit and a file compared after a worker's command are read through one descriptor that never waits and never past their limit: a link to a device or a FIFO is read as no text at once, and a file of state or a plan larger than 16 MiB is not read.

**A folder another user may write holds no project for the guard.** The guard looks for the config of a project and for the top of its repository up to a folder owned by neither the user nor the system, or writable by others, the shared temp directory above all: a config, a `.git` or a CLI planted there is never read nor run.

**A project under the temp directory keeps the rules of its shell.** The temp directory is a free place for a redirection outside every project only: in a project cloned or checked out there, a redirection, `sed -i` or `tee` is judged as anywhere else.

**What the guard counts as a reader runs no program, and a sub-agent gives git no setting that runs one.** A program named like a reader but by its path, git given a setting for the command (`-c`, `--config-env`, a variable before it) or an option that hands the files to a program (`grep -O`, `--ext-diff`), and inline code whose arguments name the kit are no longer pure readers: the state outside a worker's scope is noted before them. The kit is launched by the program word, or by the first operand of `node` or of a package runner, never by a word among the arguments of another program. To a sub-agent, the git settings that run a program now include `diff.external`, the textconv and merge drivers, `include.path` and `includeIf`, the credential helpers, `core.attributesFile`, `core.gitProxy`, `core.askPass`, `sequence.editor`, `interactive.diffFilter`, `pager.*`, `mergetool.*`, `difftool.*`, every `gpg` program and `protocol.*`, given by `-c` or `--config-env`; and the variables `GIT_EXTERNAL_DIFF`, `GIT_PAGER`, `GIT_EDITOR`, `GIT_SEQUENCE_EDITOR`, `GIT_SSH*`, `GIT_ASKPASS`, `GIT_PROXY_COMMAND`, `GIT_EXEC_PATH` and `GIT_CONFIG*`, set for a command or exported, are refused to it.

**A file a worker writes is judged where it lands.** A link of its scope, or a folder of the path that is one, is the place it reaches, a link that points nowhere yet included; a link of the temp directory into a project is that place; and a file of its scope that has another name elsewhere (a hard link) is refused, by the editor tools and by the shell.

**A worker's git keeps to its own branch.** The branch is the one `.ddd-ts-kit/worker.json` records (`branch`), else the one its worktree has checked out. In its worktree a worker pushes that branch alone: `git push`, `git push -u origin <branch>`, `git push origin <branch>` and `HEAD:<branch>` stay free, while a push to another branch, a deletion (`:<ref>`, `--delete`, `-d`), `--force`, `-f`, `--force-with-lease`, a `+` refspec, `--all`, `--tags` and `--mirror` are refused. A `git fetch` into a ref (`src:dst`) is refused from any checkout, and so are a new tag, and a `checkout` or `switch` to another branch, a new one (`-b`, `-c`, `--orphan`) or none (`--detach`). Checking out files (`git checkout -- <path>`, `git checkout <ref> <path>`, `--ours`, `--theirs`, `--patch`) is unchanged.

To move: a worker that pushed elsewhere, tagged or changed branch reports it to the conductor, who lands its branch.

**A worker sets no variable that moves where the shell or git find their places, and a `cd` that CDPATH sends elsewhere is uncertain.** `TMPDIR`, `CDPATH`, `HOME`, `GIT_DIR`, `GIT_WORK_TREE` and `PATH`, set for a command, on their own or exported, are refused to a worker: the guard reads the places of a command by their values when the session started. A relative `cd` that a folder of `CDPATH` holds lands where only the shell knows, so what follows it is judged as a place only the shell knows.

To move: a worker that set one of these variables in a command runs it without, from its worktree.

**A worker only reads outside its worktree, whatever the program and wherever its session stands.** From the checkout of the conductor, a builder's command that is not made of readers (`cat`, `ls`, `grep`, git that reads, `git add` and `git commit` in its own worktree, the kit asked to list, describe, report or read a briefing, and its checks that write nothing: `check` without `--baseline`, `lint` without `--fix`, `rules`, `docs --check` without `--stored-events`, `verify-merge`, `cited`, `affected` without `--run`) is refused with the instruction to run it as `cd <worktree> && ...`: `sort -o`, `mkdir`, `chmod`, `git -C <worktree> merge`, `reset`, `rebase` and `pull` included. A session opened above the project holds its worker to the project its command names, and a builder whose session stands in its worktree stays pinned to it when a command starts in another project.

To move: a worker that ran a writing command from the checkout of the conductor with `git -C <worktree>` or a path under its worktree runs it as `cd <worktree> && ...`.

**Every Codex patch of a command line is judged, and one the command does not hold is refused.** Each `*** Begin Patch` of a line run through the shell, in a here-document or an argument, is judged as the editor tools judge a write; `apply_patch` fed from a file or a pipe is refused, with the here-document to use. A file a patch deletes, or leaves by a move, is held as `rm` holds it: the baseline is refused, and so is a file outside the scope of a worker.

To move: a Codex session that applied a patch from a file passes it as a here-document.

**The guard's own git runs no program a repository plants.** The git the runs of a builder start reads no `core.fsmonitor` of the config, as the git of the guard already did, and neither runs a hook planted in the repository: both run with no hooks and `--no-optional-locks`, so that a `git status` of the guard writes no index.

**The hooks of the project and the steps of the conductor are read on the words of a command, as the shell gives them.** A quote inside a word (`g''it`, `--to-la'nd'`) no longer hides a git command that skips the hooks, nor a landing, a lock or the place of a worker asked by a sub-agent. A git command that skips the hooks now also covers `core.hooksPath` set by `--config-env` with a space or by `GIT_CONFIG_*` in the environment, `LEFTHOOK_EXCLUDE` and `LEFTHOOK_SKIP`, `git am`, `cherry-pick` and `revert --no-verify`, and `git commit-tree`. Taking one side of a merge is refused to a sub-agent in `rebase`, `cherry-pick` and `revert` too, and in every spelling of `-X` and `--strategy-option`.

**The lock of an acceptance and its verdicts are held however a command reaches them, and the judge runs the kit only to read.** A folder that holds them (`test/acceptance`, `test`) counts as them, and so does a place only the shell knows on a line that names the acceptance (`cd test/acceptance; cp ...`); `git log`, `show` and `diff --output` write the file they name, `rg --pre` and a git given a setting run a program, and `git commit -a` is no read. The acceptance judge reads git without adding or committing, and runs the kit only to read (`acceptance` without `--lock`, `list`, `describe`, `explain`, `status`, `story`, `stories`, `story-check`).

**The mode of the guard is pinned with the scope of a worker, and a branch it merges back is its own work.** A config of the worktree that turns the guard off, or grows past what the guard reads, after a worker's first call no longer lifts that worker: its change is compared as any other change outside the scope, and stops the worker until it is put back. What a merge brings into a worker's branch is left out of the comparison only when the trunk holds it; a branch of the worker merged back is compared as its commits are. The guide states that the state the guard keeps between two calls lies in the project.

**The reviewer, the explorer and the verifier of the plugin change no file of a project by the shell.** A redirection, a writer or a git command that changes the work tree (`checkout`, `switch`, `stash`, `reset`...) is refused to `architecture-reviewer`, `domain-explorer` and `story-verifier`; they read a branch with `git show` and `git diff`, may stage with `git add`, run tests, and write to the temp directory.

**The guard walks no glob outside the project and reads at most 32 wrappers before a program.** A pattern a command writes that starts outside the project (`/**/.cache`) stays as written instead of being walked from the root of the disk, and a command with more than 32 wrappers and assignments before its program names a program only the shell knows, refused to a worker: every answer stays within the time of the hook.

**The record of the trial of `dependenciesBeforeWrite` follows no link, and a sanctioned script run in another folder is no tool of the project.** `.git/ddd-ts-kit/before-write.jsonl` is appended through no link put under its name. A `format`, `lint:fix` or `regenerate` script run with `--prefix`, `-C`, `--dir`, `--filter` or `--workspace` runs another folder's script: what it changes outside a worker's scope is held, as any other code's, rather than said.

**The scope file of a story or of a worker is the conductor's.** `.ddd-ts-kit/story.json` and `.ddd-ts-kit/worker.json`, and the `.ddd-ts-kit` folder that holds them, are refused to every change, by the editor tools and by the shell (a removal of a folder above them included: `rm -r`, a `find -delete` or `-exec rm` whose `-name` tests can find them, `git clean -x` or `-X`, `git stash --all`, and `git clean -d` or `git stash --include-untracked` when git does not ignore them), to the session that stands in the worktree that holds them and to every sub-agent: removing the scope file of a story no longer opens its build gate. The conductor writes them from its checkout, with `story-scope` and `worker-scope`.

**The documentation of the guard says that its stop checks a tree with uncommitted changes.** The `Stop` hook refuses to finish while architecture errors remain in a tree with uncommitted changes; a clean tree is left to the pre-commit hook and the pipeline, as it always was. The description of the hooks, the guide of the coding agents and the guide of commit discipline now say so.

**The stop of a worker reads its branch since its base.** At the stop of a context builder, the guard compares with its scope what its branch holds since the `baseCommit` of its scope file: the files its commits changed since then, what a merge of the trunk brought in left out, and the files left uncommitted. A file outside the scope keeps the worker going once to take it out of its branch, and what stays reaches the conductor with the stop. A scope file that records no base leaves the commits uncompared: the guard fails open there.

**A contract title that holds `*/` stays inside the comment of the generated client.** The title and the version were written into the comment of `Client` as they came; they now go through the same escape as the summaries and descriptions of the operations, and a title on several lines is a multi-line comment.

**A handler that answers a success with no question on its permission allowed is refused, at run time and by `authz/policy-asked`.** When a policy refines the permission of a use case, the authorization module now refuses a handler that answers with a success (an `ok` Result, or a value that is no Result) when no question on that permission was allowed (every answer denied or failed), with `PolicyDenialIgnoredError` (exported by `@ddd-ts-kit/auth`), inside the unit of work, so that its change is rolled back. A handler that stops on the denial with a failed Result (`err(...)`) or a throw answers its own refusal, unchanged; a handler that skips the elements it was denied and applies those it was allowed on passes, whatever the order of the answers. `authz/policy-asked` reports a `decide` or `decideOn` on that permission written as a statement of its own, its decision dropped, with a fix that names `authorize`.

To move: a handler that answers a success with no question allowed, after `access.decide(...)`, calls `access.authorize(...)`, which refuses a denial, or keeps the decision and stops when `decision.allowed` is false, with a failed Result or a throw.

**With the identity preset and tenants, a request names the organisation it works in.** The preset gives the HTTP boundary of the project (`http-boundary.ts`) `resolveTenant: firstTenantOf(tenantFromHeader(), tenantFromClaim())`: a person of several organisations names one with `x-tenant-id` on each request to the data of a tenant, a person of one works in it as before, and a header naming an organisation the person does not belong to is refused with 403 at the edge. A boundary that resolves its tenant already is left alone; one the team rewrote gets a step saying what to add. The header is read on every route, so a client sends none for an organisation the person is not a member of yet: the routes of the identity context that come before a membership (provisioning the account, answering an invitation, opening an organisation) are called without it, as [the identity page](docs/tools/identity.md) says, rather than exempted route by route, which the pipeline has no setting for.

To move: a project bootstrapped with `--preset identity` and tenants before this version adds `resolveTenant: firstTenantOf(tenantFromHeader(), tenantFromClaim())` to the object `httpBoundary` returns, and `readonly resolveTenant: TenantResolver` to `HttpBoundary`, the three functions and the type imported from `@ddd-ts-kit/http`.

**With tenants, the documentation of ReBAC says that a tuple names no tenant, and how to decide per tenant.** A tuple on an element reaches that element alone, its id shared by no other tenant; one on the context of a use case (`context:ordering operator user:olivia`) holds in every tenant the person works in. [Choosing access control](docs/guides/choosing-access-control.md), [Multitenancy](docs/concepts/multitenancy.md) and the schema `init --authz rebac --tenancy ...` writes now say so, and decide what a use case on no element allows tenant by tenant: by roles with the tenant check, or on an object that names the tenant, the relationships kept for the elements.

To move: a project with tenants that grants the operator of a context by a tuple, to a person who belongs to several tenants, decides those permissions per tenant instead.

**`drizzle-generate`, `prisma-generate` and `typeorm-generate` say so when the migration that creates the audit trail lacks the append-only guard.** A run stopped after the tool of the ORM wrote its migration and before the guard was added left the audit entries open to UPDATE and DELETE, and the next run found nothing to write. The next run now prints one notice that names the migration and the way to add the guard in a new migration. It never rewrites a migration of an earlier run, which may be applied already and whose checksum the ORM checks; the run that wrote a migration still completes it in the same run.

**An archive row that no file proves is the break of its chain.** The guard of the trail lets through the `DELETE` of an entry a row of `audit_archives` covers, so a role that may both insert such a row and delete entries can let entries go behind a row of its own. `verifyTrail(trail, { files })` now reads back the file of every archive of each chain, oldest first, and proves it with `verifyArchive` against the one before it, before it verifies the entries left from the anchor of the last: a row without its file answers `missing-entry`, a file that does not prove its row `altered-content`, at the first sequence the row names, and a storage that fails to give a file back `unreadable-archive`, a new kind of `ChainBreakKind`, for that chain alone. Whatever the storage, the rows follow each other with no gap and the head goes on from the last one: a head behind it, or at its end with another hash, is a break. `VerifyAuditTrail(trail, files)` passes the storage on; without `files` the archives are not read back, and an anchor is what its row says. A generated project that archives (a trail in a database and a storage of files) gives the storage to the nightly `audit.verify` and to `npm run audit:verify`: the module of tsyringe resolves `FileStorage`, the composition by hand passes `platform.files.storage`, both only when the archive is on. A project with `--storage none` archives nothing and verifies its chains from their genesis. The documentation of the guard says which two privileges open that path, and that they belong to the role that archives.

To move: `init --force` rewrites `src/platform/audit/audit.module.ts` (or the composition by hand) and `scripts/audit-verify.ts`. A verification of your own passes `files` to `verifyTrail`.

**`known(...attributes)` lets an attribute rule demand the facts it reads, and the guide writes its ABAC preset with it.** `known('amount', 'approvals')`, a condition of `@ddd-ts-kit/auth`, holds when the `ResourceAttributes` port answered every attribute named. An element a projection does not hold yet answers none: the preset of [Choosing access control](docs/guides/choosing-access-control.md) now refuses voiding such an invoice (`forbid(..., not(known('amount', 'approvals')))`), its `permit` on the department requires the attribute, and its comparison with the department of the actor demands that the actor has one, where the rules it showed before let an unknown invoice through.

To move: a project whose attribute rules were copied from the guide writes them the same way: each `forbid` that reads an attribute of the resource is joined by one that refuses when the attribute is not `known`, each `permit` that reads one requires it with `allOf(known(...), ...)`, and a comparison with an attribute of the actor checks that the actor has it.

**A personal value read as a date or a value object keeps the aggregate readable once its subject is erased.** `StoredEventData` gains `personalText(field)`, `personalInstant(field)` and `personal(field, read)`, which answer `undefined` when the field is absent or its subject was erased, and never hand `ERASED_PERSONAL_DATA` to `read`; `isErased(field)` says whether it was, from what the cipher opens such a value into: `PersonalDataCipher.open` now gives an `ErasedValue`, `{ $erased: { key } }`, in place of the text `[erased]`, so a text that reads `[erased]` is never taken for an erased value; `text` and `texts` read it as `ERASED_PERSONAL_DATA`. `optionalInstant` reads an erased date as absent. A sealed date read with `data.instant`, or an address parsed by a value object in `decode`, used to refuse `[erased]` with an `UnreadableEventError`, so the aggregate no longer loaded after the erasure of its subject.

To move: an upcaster that reads a personal value of the raw data finds `{ $erased: { key } }` once its subject is erased. A `decode` that reads a personal value with `data.text`, `data.instant` or a value object reads it with `data.personalText`, `data.personalInstant` or `data.personal(field, ValueObject.of)`, and the field of its event admits `undefined`.

**An invitation of the identity preset holds while its issuer may still invite in its role.** `AcceptInvitationHandler` reads where the account that issued the invitation stands when the invitation is answered: removed from the organisation, deactivated, demoted below the role of the invitation, or, for an invitation issued under a delegation, that delegation ended or revoked (another one lending the right does not count), its pending invitations are withdrawn and let nobody in (`INVITATION_WITHDRAWN`, a new refusal of the context, and the term `Withdrawn` of its glossary). `RoleRightsService.mayStillIssue` decides it, from the same table of rights as every other use case of the context. An invitation now keeps the delegation it was issued under (`delegationId`, the column `delegation_id` of `invitations`).

To move: a project bootstrapped with `--preset identity` before this version keeps its handler. To hold the same rule, add the nullable column `delegation_id` to the table `invitations` (a migration; existing rows keep `null`, read as issued in a role), keep `delegationId` in `InvitationState` and its mappers, give `AcceptInvitationHandler` the `DelegationRepository`, and before saving the accepted invitation refuse it when `new RoleRightsService().mayStillIssue(invitation, { member, lent, now })` is false, `member` and `lent` read for `invitation.invitedBy` in its organisation (`findOf`, `findUnendedTo`). Once the rule holds, the pending invitations of an issuer already removed, deactivated or demoted are withdrawn at once, and so is an invitation whose issuer has no current membership in the organisation (one written by a seed or a script under an account that is no member): issue those again from a member who may invite.

**`doctor` reports a regulated sandbox whose lists no longer hold what the profile writes.** A `sandbox.network.allowedDomains` that lets every host through (`*`), and a `sandbox.credentials.files` or `envVars` that denies other paths or variables than the ones of the profile, were passed because the lists were only checked for being non-empty. Each entry of the profile must now be there; a project may list more.

`doctor` also refuses, under the regulated profile, a `permissions.defaultMode` of `bypassPermissions` and an allow rule `Bash(*)` or `Bash`: with either, the sandbox has no gate left.

**The state and scope files a command writes are written inside the project only.** `story-scope`, `worker-scope`, `check --baseline write`, `verify-slice` and `merge-trunk` now refuse, with the path named and before anything is written, a file or a folder that is a symbolic link leading out of the project, as `generate` and `docs` already did. Each file is written whole or not at all.

**The grants the README of `@ddd-ts-kit/audit` gives run the verification and the archive.** The application role reads `audit_archives`, which the verification of each chain from its last archive needs, and the archive runs as a role of its own, `audit_archiver`, which alone may record an archive and remove the entries it covers: the application can then neither rewrite nor remove an entry. The README of a generated project with its trail in a database says that it runs its migrations and the application with one role, and points to these grants for production.

**The audit trail of a generated project is verified every night.** `verifyTrail(trail)` of `@ddd-ts-kit/audit` verifies every chain, each from the anchor of its last archive to its head, so a chain cut at its tail does not verify, and answers the first break of each chain with the number of entries examined; `VerifyAuditTrail` is the scheduled job that runs it and fails with `AuditTrailBrokenError` (`breaks`, code `AUDIT_TRAIL_BROKEN`) on a break. `ArchivableAuditTrail` gains `chainHeads()`, the sequence and the hash of the last entry of every chain, in one order on every store: once in `PostgresAuditTrail`, which the four ORM stores share through their `SqlSession`, and on `InMemoryAuditTrail`. `archivableAuditTrailContract` of `@ddd-ts-kit/audit/testing` holds a store to `chainHeads`, `archiveBefore` and `archivesOf`; the four ORM stores and the one in memory pass it. With the trail in a database, `init` registers the platform job `audit.verify` every night at 04:30 UTC, in the three families of dependency injection, switched off with `JOB_AUDIT_VERIFY_ENABLED=false`, and writes `scripts/audit-verify.ts`, run by `npm run audit:verify`, exit code 1 on a break. A trail kept in the memory of the process (`audit: on` without an ORM) gets neither, and the README of the project says so. The factory of the store moves to `src/platform/audit/create-audit-trail.ts`, which the script shares with the platform.

To move: `init --force` rewrites `src/platform/audit/create-audit.ts`, writes `create-audit-trail.ts` and `scripts/audit-verify.ts`, and rewrites the composition and `jobs/job-settings.ts`. On tsyringe, `auditModule(audit, { jobs })` takes `jobs` whenever the trail is in a database. A store of your own that implements `ArchivableAuditTrail` adds `chainHeads()` and passes `archivableAuditTrailContract`.

**`init --authn none`: the development header is believed where `NODE_ENV` says `development` or `test`, never by default.** `loadConfig` refuses to start a project on the development header when `NODE_ENV` is left out or empty (`NODE_ENV must be development or test`), and `DevelopmentHeaderAuthenticator` is built in `development` and `test` only, where it refused `production` alone. `init` now writes the `.env` a new project starts from, a copy of `.env.example` with `NODE_ENV=development`, so that `npm run dev` runs at once; a `.env` that exists is kept, `--force` included. The Dockerfile sets `production`, the test runners `test`, as before.

To move: a project on `--authn none` adds `NODE_ENV=development` to its `.env` (the line of `.env.example`), and every other place it starts from (a script, a service) sets `NODE_ENV`. A project generated before keeps its files; to hold the same rule, add the check after the line that reads `NODE_ENV` in `src/platform/config/load-config.ts` (`if (env.optional('NODE_ENV') === undefined) env.problem(...)`), and refuse in the constructor of `DevelopmentHeaderAuthenticator` every environment but `development` and `test`.

**The export of a person holds what the event store keeps of them.** `EventStorePersonalDataExport` of `@ddd-ts-kit/kernel` is the `PersonalDataExport` of the event store: one record per event that holds a value sealed with a key of the subject, under `<name>.<event type>`, naming its `event` (stream, aggregate id, version, instant), each value opened and named by its path in the data of the event (`note`, `contacts[0]`); a value that does not decipher is named in `unreadable` and the export goes on. `PersonalDataRecord` gains the optional `event` and `unreadable`. A stream is named after its aggregate, so it reads the whole store in rounds, in the order of the positions, which a store commits its appends in; given a scope, only the events of the tenant of the work, as an export runs once in each tenant. A value whose key an erasure destroyed answers nothing. `PersonalDataCipher` gains `valuesOf(subject, data)`, the values of one subject opened by their path and those that do not decipher. With `--event-sourcing on`, `runExport` hands it to `exportDataSubject` beside the exports of the contexts, as `platform.event-store`, audited like them when the trail is on, in the three families of dependency injection.

To move: `init --force` rewrites `src/platform/privacy/run-export.ts`; a project that keeps its file adds `new EventStorePersonalDataExport({ name: 'platform.event-store', events, keys: subjectKeys, scope })` to its exports.

**The hook of this repository on the two registries of asymmetries asks before any shell command that names one, unless every command of its pipeline only reads.** It asked for a short list of ways to write (`sed -i`, a redirection, `mv`); `sed -E -i`, `sed --in-place`, `rm`, `awk -i inplace`, `dd of=`, a `sed` that writes with a `w` flag, `git diff --output=` and a write later in a pipeline went through. The readers (`cat`, `grep`, `git diff`, `git log`, `node --check`, `biome check`, `sed` without a writing flag...) are the list that is spelled out; quoted text is no operator.

**The two hooks of the regulated profile wait for an input that arrives late, and `change-reference` watches every `Dockerfile`, `docker-compose*.yml` and `docker/` folder of the checkout and its worktrees.** `production-gate.mjs` no longer lets a command through when its input cannot be read: it refuses it with exit 2 and says so, and `change-reference.mjs` asks. `change-reference.mjs` also answers `MultiEdit`, reads a path from the checkout that holds the file (a worktree of the project, a session started in a subdirectory), and `story-check` reads the same places.

To move: the hooks are the team's files once `init` wrote them. Copy the reader and the `GATED` list of `packages/cli/templates/init/hooks/` into yours, and register `change-reference.mjs` on `Edit|Write|MultiEdit` in `.claude/settings.json`.

An input that is JSON but no object (`null`, a string, a number) is treated like an unreadable one, and the refusal says which error it was.

**`init` denies the `Read` of `.env.staging`, `.env.stage`, `.env.prod`, `.env.preview`, `.env.ci` and `.envrc`, and keeps `.envrc` out of git and out of the image.** They join the five environment files already denied; the example file stays readable. `init` adds the rules to the settings of a project that already has some, and `doctor` reports a missing one.

## 0.102.0

**A subscription removed while its consumer was starting no longer leaves a consumer without handler, on RabbitMQ and on NATS.** The consumer stayed registered with nothing to handle a message: each one came back at once, in a loop with no delay, until a handler took it or the bus closed. The consumer now leaves as soon as it is registered, and the messages wait in the queue or the stream for the next handler.

**A dangling link at `.ddd-ts-kit/lock` no longer hangs a command that takes the generator lock.** The command waited forever, with no message. It now waits as long as for a lock another command holds, then refuses, says what stands there and writes nothing.

**`test:mutation` of a project generated on pnpm runs its mutants.** Stryker looks for its plugins beside its own real path, where pnpm's strict layout keeps `core` alone, so the run died in two seconds on `Cannot find TestRunner plugin "vitest"` (and `"jest"`) before any mutant. The generated `stryker.config.mjs` now names the runner of the stack in `plugins`, `@stryker-mutator/vitest-runner` or `@stryker-mutator/jest-runner`; the ignorer of the kit is still appended by `governedMutation()`. An end-to-end spec installs a project with pnpm (Vitest and Jest) and with npm, and runs `test:mutation` on one aggregate.

To move: a project already generated on pnpm adds `plugins: ['@stryker-mutator/vitest-runner']` (or `'@stryker-mutator/jest-runner'`) to its `stryker.config.mjs`.

**`runCheck` of the `ddd-ts-kit` package takes a `catalogue` option: the rules it judges with, the rules of the kit unless it is given.** It replaces those rules for the run. The commands do not pass it.

**The contracts of `@ddd-ts-kit/testing` hold more of what an adapter answers at the edges.** `outboxStoreContract` takes an empty batch, an empty publication and an empty revival as nothing to do, and expects `markFailed` to leave a published record published and to ignore an unknown id. The job store contract expects `false` for the heartbeat of a job the store does not hold. The event store contract loads a consignment again after a refused append and reads the winner's weight. A project that runs these contracts on an adapter of its own may see a new case fail: the case says what the port promises.

`controllerRoutes` of `@ddd-ts-kit/http` types the result of a tuple of one controller as a tuple of one route.

**The personal data erasure contract also runs a declaration that names no file column: `personalDataErasureContract` of `@ddd-ts-kit/testing` takes a `createWithoutFiles()` option beside `create()`.** Most tables of a context hold no file: the contract now proves that an adapter given such a declaration needs no file storage and still reaches the rows of the subject as the declaration says (erased with `row`, or their personal columns set to null). The four ORM adapters and the in-memory fake pass it.

To move: a project that runs `personalDataErasureContract` on an adapter of its own gives it `createWithoutFiles()`, a fresh subject over an empty table whose declaration names no file column, with no file storage handed to the adapter; it is called before each test, as `create()` is.

**`StdoutLogger` takes a `stream` option.** The lines go to that stream instead of the standard output, and `flush()` waits for it. A `write` of the project still receives each line and wins over `stream`.

**A form refuses a body property whose name holds a dot, when the routes are built.** A field of a form is named by its path, whose segments a dot separates, so `address.line1` read as a nested field: the form lost its constraints and changed its key.

To move: rename the property, or keep it out of the body of the form.

**A controller whose schema is written inline no longer crashes `describe`, `docs` and `digest`.** `body: z.object({ amount: z.number(), currency: z.string() })` ended in a raw `SyntaxError`. The schema is now reported whole, over several lines included, and a part that closes the options with no comma after it is read too.

**A `ddd-ts-kit.config.json` nested more than 32 levels deep is refused with a message.** The command died on a raw `RangeError` when it tried to print such a value, and `digest` did on any commit that held one.

**A stored background job keeps who acts, never the profile a credential gave.** `StoredJobQueue` writes the id, the type, the tenant, the roles and the `tenants` attribute of the actor into `enqueued_by`; the email, the username and every other attribute stay with the request, so a job row holds nothing of the person who asked for it. `actorAttributes` of `StoredJobQueue` names an attribute a run needs.

To move: a job that reads `execution.actor.attributes` other than `tenants` receives it in its payload, reads the actor again by its id, or names it in `actorAttributes` (`new StoredJobQueue({ ..., actorAttributes: ['department'] })`, in `create-background-work.ts` or the `jobQueue` option of `kernelModule`). Jobs already waiting keep the attributes they were stored with.

**A tenant refusal below the edge answers what it means, on every HTTP adapter and RPC procedure, instead of a 500.** `NoCurrentTenantError`, `InvalidTenantIdError` and `EventStreamTenantError` are now `DomainError`s: a caller who names no tenant is answered 403 `FORBIDDEN`, a credential that names an id outside the grammar 404 `NOT_FOUND`, an append to a stream of another tenant 404 `NOT_FOUND`, with no word of the stream or of the id named. Each is logged as a warning and sent to no error tracker.

To move: code that told these errors from a refusal by `instanceof DomainError` now sees a refusal. A scheduled or background job refused this way fails its run with `errorCode` `FORBIDDEN` or `NOT_FOUND` instead of `UNEXPECTED_ERROR`, and is no longer sent to the error tracker: an alert on those runs reads the code.

**An erasure reaches what the outbox and the job store keep of the person.** `eraseDataSubject` takes `shared`, the copies no tenant confines, run once. `runErasure` gives it `personalEventsInOutbox(store, personalEvents)` of `@ddd-ts-kit/events`, which erases the fields the `personal` option of an event lists in every record that names the person, pending, published or dead, and `jobsOfSubject(store)` of `@ddd-ts-kit/scheduling`, which drops every job enqueued with the person as `subject`, whatever its status: a waiting job does not run, a running one stops at its next heartbeat. Each writes its entry to the audit trail, and the report names them `platform.outbox` and `platform.background-jobs`. `ddd-ts-kit docs` writes `src/platform/privacy/personal-events.ts` from the `personal` options, and `docs --check` holds it to them. `OutboxStore` gains `erasePersonalFields(subject, events)` and `JobStore` gains `eraseSubject(subject)`, on the four ORM, in memory and on Redis, under their contract suites. A pending record goes out with `[erased]` in place of the field: a consumer whose schema refuses that text refuses the event, and nothing of the person leaves. What stays out of reach is a message already delivered, a field no `personal` option lists, and a job that holds a person without naming them as `subject`.

To move: `init --force` rewrites `src/platform/privacy/run-erasure.ts`, then run `ddd-ts-kit docs`. A job about a person is enqueued with `{ subject: personId }`. A store of your own implements `erasePersonalFields` (with `erasedPayloadOf` of `@ddd-ts-kit/events`) or `eraseSubject`, and passes `outboxStoreContract` or `jobStoreContract`. With `--di manual`, `Platform` gains `jobStore`, which `create-background-work.ts` hands on.

**An erasure that reached nothing announces nobody.** `runErasure` asks `eraseDataSubject` to refuse a subject no copy knows, so `privacy.data-subject.erased` goes out only once something was erased. `privacy:erase` then prints why and exits with code 1: a mistyped id, a tenant the directory does not list, or an erasure already complete. `--rerun` (`rerun: true` of `runErasure`) says this person was erased before: reaching nothing is expected, the exit code is 0 and the erasure is announced again, which completes one that failed before its announcement.

To move: a script that runs `privacy:erase` twice for one person passes `--rerun` the second time. `init --force` rewrites `src/platform/privacy/run-erasure.ts` and `scripts/privacy-erase.ts`.

**A chain that does not verify stops its own archive, no other.** `archiveBefore` tries every chain, on the four SQL stores and on `InMemoryAuditTrail`, then throws `AuditArchiveRefusedError` once they all ran, with `refusals` (each with its `chain` and its `chainBreak`) and `archives` (what the other chains archived). A failure of the storage still ends the run where it is.

To move: `AuditArchiveRefusedError` holds `refusals` in place of `chain` and `chainBreak`, and its constructor takes them. Code that reads `error.chain` reads `error.refusals`.

**A chain cut at its tail does not verify against a later checkpoint.** `verifyChain` used to compare a checkpoint with the entry at its position only, so a checkpoint past the last entry was never read. A chain that stops before the last checkpoint given, inside `to` when there is one, is now reported `missing-entry` at the first position gone. Given entries without `chain`, a chain a checkpoint names and no entry holds is reported too. `auditTrailContract` takes `cut`, which removes the end of a chain behind the back of the trail.

`verifyChain` still stops at its first break, by decision: past it the chain proves nothing of what comes next. Whoever has looked at a break walks on with `from`, which the documentation now shows.

**An audit entry is hashed as the store keeps it, so a chain nobody touched always verifies, whatever text a record held.** A surrogate without its pair has no UTF-8 encoding and PostgreSQL refuses NUL: the entry used to be hashed with the text as it came and stored with something else, or not stored at all. `seal` now puts U+FFFD in their place in every text of the entry, the keys of `changes` and `extensions` and the name of the chain included, before it hashes, on the four SQL stores and on `InMemoryAuditTrail`. A text in `changes` or `extensions` no longer fails the command, and two tenants whose names differ only there share one chain, without a fork. `wellFormed` gives that form to a store of your own, and `auditTrailContract` holds every store to it.

A chain that already holds such an entry stays as it is: the text the entry was hashed over is gone, so `verifyChain` keeps reporting `altered-content` at that entry, and a trail is append-only, so nothing repairs it. That chain is not archived from there on; the other chains are. The entries after it verify with `from` set to the position after the break, which trusts that entry.

To move: a store of your own, held to `auditTrailContract`, passes every record through `wellFormed` before it hashes.

**`verifyChain(trail, { chain, after })` starts after the anchor it is given, so the verification of a chain that has archives holds.** It used to look for sequence 1 all the same and report a `missing-entry` on a chain that was fine, unless `from` said the position again. `from` now defaults to the position after `after`. The plain `verifyChain(trail, { chain })` keeps answering `missing-entry` at sequence 1 on a chain that has archives: the walk does not read the archives on its own, an anchor being what a row says until `verifyArchive` has proved it, so the caller names the one it trusts.

**Every erasure leaves its audit entry with its operator, with or without event sourcing.** `auditedPersonalDataErasure(copy, trail, { scope, clock, ids })` of `@ddd-ts-kit/audit` wraps a `PersonalDataCopy`: each run writes `data-access`, `personal-data:erase`, the subject, the name of the copy as `context` and `changes: { rows }`, `0` included, under the actor of the work. `runErasure` wraps every copy when the trail is on, in the three families of dependency injection, beside `auditedSubjectKeys` for the key.

To move: `init --force` rewrites `src/platform/privacy/run-erasure.ts`; a project that keeps its file wraps each copy of `copies` with `auditedPersonalDataErasure`.

**A failure whose audit entry could not be written is told to the log.** `logLostRecords(logger)` of `@ddd-ts-kit/audit` is an `onLostRecord` that writes one `audit entry lost` line, at level `error`: the category, the action and the reason of the entry, the type and the code of the failure, never its message. A generated project with the trail on passes it to `auditMiddleware`, `auditedSubjectKeys`, `auditedPersonalDataErasure`, `auditedPersonalDataExport` and `auditedPersonalDataRetention`, and the scripts of `--privacy on` now log errors.

To move: a generated project calls `createAudit(persistence, source, logger)`, and its `Audit` gains `onLostRecord`. `init --force` writes them; by hand, pass `logLostRecords(logger)` as `onLostRecord` to the sources above.

**`tenancy/scoped-statement` holds that the tenant condition is a conjunct of the statement, on the four ORM, and `tenantTable`, `ownTenantTable` and `whereTenant` hold it when the statement is built.** SQL binds `and` before `or`, so an alternative beside the condition is outside it. On Knex the rule reports `.orWhere*`, `.or`, `clearWhere()` and `clear('where')` on a statement of the helpers, on the chain, on a local, on what a function of the file answers and in a `modify`, and the three helpers throw `UngroupedOrError` or `ClearedTenantConditionError` when such a statement is built, whatever the rule can read; the text of a `whereRaw`, and a `knex.raw` given to a where, is kept in parentheses as one conjunct with its bindings; an `orHaving` applies after the where, and is free; their type does not change. On Drizzle the condition is a direct argument of `where` or of `and`, never under `or`, `not` or a `sql` template, and a local of the condition may now be given to `and`. On Prisma the helper is spread at the top of the `where` or of its `AND`, never under `OR`, `NOT` or a relation. On TypeORM the same, a where array spreads it in each entry, a query builder has no `orWhere` at its top, and the condition stands in its last `where` or an `andWhere` after it, since a `where` resets what comes before it. An `or` in a group and-ed with the condition stays correct: the callback of a Knex `where`, `and(tenantCondition(...), or(a, b))`, an `OR` beside the Prisma spread, `new Brackets(...)` in a TypeORM `andWhere`.

To move: where `ddd-ts-kit check` now reports a statement, put the alternatives in a group beside the condition, as `ddd-ts-kit explain tenancy/scoped-statement` shows. On Knex, do the same for a statement that throws `UngroupedOrError`, and start a new statement from the helper where one throws `ClearedTenantConditionError`: the helpers refuse at run time what the rule cannot read, such as a builder handed to another function.

**The guard holds a worker and the other sessions wherever a file stands, and says what it could not read.** A builder's editor tools are refused outside its worktree from its first call, in the checkout of the conductor, in another worktree and outside every project but the temp directory, with the instruction to name the file under its worktree. A worker's git only reads from any checkout but its own: the conductor alone lands a branch or moves its checkout, and no worker removes a worktree or writes a ref. The shell rules of the test writer, the story gate, the generated files and the baseline judge a place in the project that owns it; the test writer is refused a place only the shell knows, and its `test/` is the root one or the one of a context; what a redirection, `sed -i` or `tee` types in the code of a context on the trunk, or in a new file of a generated role, is refused as the editor tools refuse it. `check --baseline write` is read on the words of the command, through every launcher of the kit and the package scripts of the project.

A folder that holds a locked regression spec counts as the spec, and so does a write whose place only the shell knows; `find -exec` is judged by the folders it starts from, and reads through `find` and `xargs` stay free. What a worker's last command and its background commands change outside its scope is compared: a read keeps the note of the worktree, and at the stop the worker goes on once to put a file back, what stays reaching the conductor in `lastStop.outside` of `agent.json`, in its report, in `status --workers` and in `worker-scope --resume`.

A line that ends inside a quote, with a here-document that never closes, or that the reader breaks on is refused to a worker. The reader follows a here-document inside `$(...)`, `$'...'` and `$((...))`. The answers of the processes the guard starts are read up to 64 MiB: a `check` past it lets the session finish and says so, and a `git status` past it compares nothing and says so. A generated file put back or deleted (`git checkout`, `git restore`, `git rm`, `rm`) is no longer refused to a session, and `touch -t` no longer reads its date as a target.

To move: a worker that ran `git add`, `git commit` or `git merge` without `cd <worktree> &&`, or after `cd <worktree>;`, runs it as `cd <worktree> && ...`. A session that wrote the code of a context on the trunk by the shell opens a worktree, as the editor tools already asked.

**The platform purges what it is done with, every night.** `init` schedules `events.purge-published` at 03:30 UTC with an outbox and `jobs.purge-finished` at 03:45 UTC with a stored queue, both in the whole application: a published record and a job that succeeded or was cancelled keep their payload until then. `OUTBOX_RETENTION_DAYS` and `BACKGROUND_JOBS_RETENTION_DAYS` say how long, thirty days by default, `JOB_EVENTS_PURGE_PUBLISHED_ENABLED=false` and `JOB_JOBS_PURGE_FINISHED_ENABLED=false` switch one off in one environment. A dead event and a dead job stay until an operator decides.

To move: `init --force` writes `jobs/housekeeping.ts`, `jobs/days-before.ts`, on tsyringe `jobs/housekeeping.module.ts`, and their wiring. A project that purges by a job of its own removes that job, or gives the platform job its retention. A service of its own database schedules the two purges itself: `platformJobs: false` leaves them to the whole application.

**In a multi-tenant project, work that names no tenant is refused before it reads or appends to an event stream, and before it finds or cancels a stored job.** An event store given the execution scope now means a project whose streams belong to tenants: `readStream` and `append` refuse work that names no tenant with `NoCurrentTenantError` before any statement, on a stream that exists or not, so no stream is created in no tenant. A stream of another tenant is refused from whatever version it is read, and `EventSourcedRepository.findById` answers it as an id nobody saved. `readAll` and `head` stay open: a subscription applies each event in its tenant. `StoredJobQueue` takes `tenant: true`, which `kernelModule` sets when it is given `tenants`: `find` and `cancel` then refuse work that names no tenant before the store is read. `init --tenancy shared-table` writes both on the four ORM and every wiring, and the tenant suite of `eventStoreContract` proves the rule on every store. A project without tenancy hands neither and is unchanged. `generate aggregate --event-sourced` refuses a context declared `control-plane`, whose data belongs to no tenant.

To move: in a multi-tenant project, a global job that reads streams or finds jobs opens `acrossTenants`, and one that appends runs `per-tenant`. Where the platform is wired by hand or on Nest, add `tenant: true` to the `StoredJobQueue` of `src/platform/jobs/create-background-work.ts`. In `src/platform/database/persistence.contract.spec.ts`, `createStore` and `createCompanions` hand `eventSourcing` a `FixedExecutionScope` that names a tenant. A stream stored in no tenant is refused to everyone: give it its tenant in a migration (`addEventStoreTenantColumn(knex, { schema, tenantOfExistingStreams })` on Knex, an `update` of `tenant_id` otherwise). A project without tenancy that hands `scope` to its event store removes it. A custom `EventStore` held to `eventStoreContract` with `createTenantStore` refuses work that names no tenant, and answers its `createStore` in one tenant. An event-sourced aggregate of a `control-plane` context moves to a table.

## 0.101.0

**A class the kit writes for class-validator refuses an input that lacks one of its fields, and `classSchema` refuses a class that gives a field an initial value.** A field was written with an initial value (`calendarId = ''`, `refundAmount = 0`, `notifyCustomer = false`), which class-transformer keeps for a field the input lacks: a request without `calendarId` passed `@IsString()` as if it carried an empty one, and a consumer read an integration event without it the same way. Each field is now `declare`d with no initial value (`declare calendarId: string;`), and an optional one is `@IsOptional()` with `declare note?: string;`. This covers the body, path parameter, `Accepted` and `Line` classes `generate route` writes (functions, controllers and Nest routes), the body fields it reads from the constructor of the command, the payload of `generate integration-event`, the optional fields of the payload of `generate background-job` (its required ones already were), and the DTOs and payloads of `init --preset identity`. The spec `generate route` writes for a route that reads its body from the command now sends that body without its first field and expects 422 `VALIDATION_FAILED` with an issue at `body.<field>` among the others (a constraint added to the field keeps it green), whatever the validation library. The `TODO(domain)` of an empty class-validator class says to `declare` its fields, and a nested one is marked `@IsDefined()` when it is required, since `@ValidateNested()` lets a missing object through. `privacy/event-payload-declared` reads a `declare`d member of a payload class and a member written with `public`, `private` or `protected`, which it skipped. `classSchema` of `@ddd-ts-kit/validation/class-validator` throws a `DeclarationError` when a fresh instance of the class holds a value (`reason = ''`, `amount = 0`), naming the class, the fields and the fix; a field written `note?: string` holds none and is let through.

To move: rewrite each decorated field of your class-validator DTOs and payloads without an initial value, `@IsString() calendarId = '';` becoming `@IsString() declare calendarId: string;` (and `@IsOptional() declare note?: string;` for an optional one); a field whose absence means a default is made `@IsOptional()` and the route reads it with `?? <default>`. A class left as it is now fails at the first `classSchema(...)`, in the first test or at the first start, with the fields to rewrite named.

**The refusal of `--http-cache varnish` names what was passed, or the flag whose default it is, never a flag that was not given.** `init --http-cache varnish --http none` said "cannot be combined with --http none --events outbox" although `--events` was not passed; it now says "needs an HTTP framework to put the cache in front of: this project has --http none". Without the outbox it says "needs --events outbox for its purge requests: this project has --events in-memory", and adds ", the default of --orm none" when `--events` was not passed. The fix line is unchanged.

**`generate --help` says which kinds are held to the glossary and what each kind comes after, and `plan-slices` states both rules as the generator applies them.** `generate --help --json` gives every kind `heldToGlossary`, true for the kinds whose usage shows `--term` (`context`, `module`, `aggregate`, `entity`, `value-object`, `state-machine`, `domain-event`, `error`, `domain-error`, `domain-service`, `command`, `query`, `file-upload`, `integration-event`, `integration-handler`, `event-handler`, `projection`, `job`, `background-job`, `process`, `policy`), and `generate <kind> --help` says it in one line beside `--module`: `Held to the glossary: ...` or `Refuses --term: ...`. The refusal of `--term` on a kind that takes none (`generate port does not take --term: it would be ignored.`) now names the kinds that take it in its fix. The summary of each kind that builds on what an earlier command writes ends with that command: `After generate route <context> <UseCase> under "stack.routes": "controllers" or "nest", or generate controller <context> <UseCase>.` for `representation` and `form`, `After generate command ... or generate query ...` for `route` and `controller` (with `--group`, after `generate route-group`), `After generate aggregate ...` for `repository`, `builder` and `state-machine` (and `command --aggregate`), `After generate port ...` for `adapter`, `After generate value-object ...` for `property`, `After generate command ...` for `job` and `background-job`, `After generate integration-event ...` for `projection` and `integration-handler`, the route, handler or job of the use case for `e2e`, `After generate repository ... --personal ...` for `erasure-handler`, `after generate route-group ...` of the parent for `route-group --group`, `After generate context <name>.` for `module`. When a use case has no route, the refusal of `representation` and `form` names `generate route <context> <UseCase> --method <M> --path <path>` first (or `generate controller` with the same flags), where it named `generate controller` alone and without the flags a route requires; when its route is a function, the refusal says so and names `generate controller <context> <UseCase> --method <M> --path <path>`, or `produces` and `form` declared in its `defineRoute` by hand. The `plan-slices` skill says that a row of a kind held to the glossary adds the term for a word the glossary does not define and that the kinds whose `heldToGlossary` is false (all of them listed, `port`, `adapter`, `repository`, `route`, `representation` among them) take no `--term`, where it asked a `--term` of every name; it gives the order of the commands of one row (aggregate before its repository, builder and state machine; command or query before its route; route before its representation and its form; port before its adapter; integration event before its handler; command before its job), the order inside a row being the row's own business while `plan-waves` names the rows to add to `Depends on`; its example table gains a query row run in that order.

**`generate integration-handler` takes the event type as `ddd-ts-kit list` prints it, `identity.member.joined@v1`.** `list` shows the published events of a context with their version, and the generator refused that spelling (`"identity.member.joined@v1" is not an event type of "identity"`). The suffix `@v<n>` now names the version the handler reads, the one `--version <n>` would say (the flag is accepted on this kind); the bare type keeps reading the newest version. A suffix and a `--version` that differ are refused, naming both, and so is a version the upstream does not publish, naming the ones it does (`identity.member.joined is published at v1 only.`).

`generate projection` takes the same spelling (`billing.invoice.issued@v1` pins the version the projector applies). A version that no declaration of the upstream matches is always refused, never replaced by another: when the upstream publishes nothing at that version the refusal says so and the fix carries `--version <n>`. The versions named by the refusal are read the way `list` reads them, so a file that declares two versions is no longer reported as publishing one. `--version` of `generate integration-event` and the suffix share one parser: only digits are accepted (`1.0` is refused).

## 0.100.0

**`privacy/declared-field` no longer reports a key of an event mapper that `personalData(subject, value)` seals in the same file.** Sealing a value is how an event declares it: the rule read `data.text('<key>')` on the read side as a column and asked for a `personalFields` declaration an event stream cannot have. A key named like personal data and stored in clear in an event mapper is still reported.

**The `parallel-work` skill says how a conductor runs unattended (`claude -p`).** It keeps the turn while a worker runs (a headless session waits for background agents 10 minutes of idle at most), relaunches a stopped worker on its worktree instead of resuming it by message, finishes a row itself after two stops on it, pushes the integration branch after each merge of a worker, and stops at the end of the wave it was given. The guide [parallel work](docs/guides/parallel-work.md) points to it.

**The end-to-end suite of a generated Jest project keeps a bounded memory.** Jest kept the modules of every spec file in the one process of `maxWorkers: 1` (about 15 MB of heap per file), so a suite of about 200 files aborted with `JavaScript heap out of memory`. `jest.e2e.config.js` now runs two workers, each replaced by a fresh one past 800 MB (`workerIdleMemoryLimit`). With `DATABASE_URL` set, the files still run one at a time in band, and a long suite there needs `NODE_OPTIONS=--max-old-space-size=<MB>`.

To move: copy the new `jest.e2e.config.js` of `ddd-ts-kit init --tests jest`, and drop a `--max-old-space-size` set only for this.

**`npm run db:generate` of a Prisma or TypeORM project needs no database when `DATABASE_URL` is unset.** The migrations already written are replayed on PostgreSQL in process (PGlite served by `@electric-sql/pglite-socket`, the engine `openTestDatabase()` runs the tests on), the schema is diffed against them and the new migration is written, with the append-only statements of the audit trail. An agent in a sandbox generates its own migrations. With `DATABASE_URL` set, the command behaves as before. On TypeORM, `npm run build` comes first, as before.

To move: a Prisma project adds `shadowDatabaseUrl: process.env['SHADOW_DATABASE_URL']` to the `datasource` of `prisma.config.ts`, and a TypeORM project `poolSize: Number(process.env['DATABASE_POOL_SIZE'] ?? 10)` to `data-source.ts` (the two lines `init` now writes).

**The scopes of a token are never roles, the system role is held by a system actor only, and a token without `exp` is refused.** The default mapping of `JwtAuthenticator` and `actorOfClaims` fell back on the `scope` claim when a token carried neither `realm_access.roles` nor `roles`, so a token whose `scope` held `admin` was an administrator under the generated `roles.ts`; it now reads `realm_access.roles`, else `roles`, and a token that carries only scopes gives an actor with no role (the scopes stay in `session.scopes`, which `HasScope` reads). `RoleBasedAuthorizer` gave a user whose roles named the `systemRole` what the system holds; that role is now left out of the roles of any actor but a system one, and `explain` says so (`<role> is the role of the system, held by a system actor only`); a role that inherits the system role, directly or through another role, is refused at construction with an `AuthorizationSetupError`. `JwtAuthenticator` (and `keycloakAuthenticator`) refuses a signed token without `exp` with the reason `NO_EXPIRY`, unless given `requireExpiry: false`, a conscious choice for an issuer whose tokens never expire. `DEFAULT_JWT_ALGORITHMS`, exported by `@ddd-ts-kit/auth`, is the allow-list of `JwtAuthenticator` (RS256, PS256, ES256, EdDSA). `passportPrincipal` and `passportAuthenticator` give the `InvalidCredentialError` of a refusal the reason a strategy failed with when it is a code (`fail({ message: 'NO_EXPIRY' })`), `refused-by-strategy` otherwise. The `bearer-strategy.ts` that `init --authn passport` writes refuses a token without `exp` too, with the reason `NO_EXPIRY` and the same `requireExpiry` option, and its comment names `DEFAULT_JWT_ALGORITHMS` as the source of its RS256, PS256 and ES256: `jsonwebtoken`, under `passport-jwt`, cannot verify EdDSA, so an EdDSA issuer needs `--authn jwt`.

To move: a provider whose tokens carry only scopes, with roles meant to come from them, maps the roles itself with `toActor` (`JwtAuthenticator`) or in `actor-of-token.ts` (`--authn passport`); a token without `exp` is now refused, so issue tokens with `exp` or set `requireExpiry: false`; a user or service that held the system role through its token loses it, give it a role of its own; a role whose `inherits` names the system role now fails at startup: give it the grants it needs instead. A project generated with `--authn passport` keeps its `bearer-strategy.ts`: to refuse a token without `exp`, copy `requireExpiry`, the `NO_EXPIRY` refusal of `handOn` and `carriesExpiry` from a new `init --authn passport`.

**The hooks of the plugin are held at 100 percent coverage by the pipeline.** Every line, branch
and function of the guard (`plugin/hooks/guard.mjs`), of its reader of shell commands and of its
record of the runs of a context-builder is reached by a test that gives the hook an input and
reads its answer, and a branch no test reaches fails `npm run test:plugin`, which `ci:arch` runs:
each promise of the guard has its test, its failing open included. The branches no hook input
could reach were removed. Nothing the guard refuses or allows changes.

**What the generators write passes `format:check` as written, reads in the words of the glossary, and its specs state behaviour; `generate` refuses a flag its kind does not take.** A command on an aggregate without `--creates` wrote its one-parameter constructor over three lines, which `npm run format:check` (and so `verify`) refused right after the run: it is now on one line, and broken by the generator only when the names make it longer than the line width. `generate policy` takes `--term`, as the refusal of a policy whose permission names a new word asks; `file-upload` shows it in its usage. `--term` is taken by exactly the kinds whose names the glossary judges. A flag another kind takes and this one does not (`--term` on `route`, `controller`, `repository` or `port`, `--search` on `command`) was ignored without a word; it is now refused, with the usage of the kind, and the top usage of `generate` no longer lists `--term` as common to every kind. The fake of the reader of a query implements its port instead of extending the in-memory adapter, so `generate test-world` no longer says it implements no port (the fake of a search, which extends the in-memory reader, is found standing for the port the reader implements). The first `--term` given to a generator takes away the `TODO(domain)` of the glossary of `CONTEXT.md`, which `status` and `todo` counted as remaining. The specs of the model are described in the words of the glossary (`Invoice line`, `Invoice issued`, `Invoice numbering`, the value objects of the identity preset), and the spec of a policy by the question it answers (`Who may cancel an invoice`), so that `docs/behaviour` no longer shows two blocks titled after the use case. The specs of an integration handler and of a simulated adapter no longer check that an instance they built is an instance of its class (the simulated adapter is held to being built with nothing from the environment), the spec of a domain service no longer asserts `Object.keys(...)`: it holds the service to being built with nothing and lists the decisions to test as `it.todo`, and the spec case of a refusal asserts its code and its facts, not its message. "does to a Invoice" and "a invoice number" take their article.

To move: `generate` now refuses a flag the usage of its kind does not show, so a script that passed one removes it (`ddd-ts-kit generate --help --json` gives the usage of each kind). The specs already generated keep their titles and their assertions; regenerate a kind with `--force` to get the new ones.

**The CLI prints less for an agent to read: `<command> --help` prints that command alone, `generate <kind> --help` that kind, `--json` prints on one line, `generate` lists the places to fill without the sentences its files already hold, `todo --brief` does the same, `list` leaves out what a context lacks, and the generated `AGENTS.md` is shorter.** Any `--help` printed the whole reference, about 41 KB, and `generate <kind> --help --json` every kind, about 27 KB. `<command> --help` (or `help <command>`) now prints the usage lines of the command, its note and the notes of the flags it takes (`describe --help`, 0.3 KB), and with `--json` the same as `{ command, usage, notes }` on one line; `generate --help` adds the list of the kinds. `generate <kind> --help` prints the kind alone: its usage line, its summary, what it writes outside its context and when, whether it takes `--module`, and the flags every kind takes; with `--json` the same kind as one object, the entry `generate --help --json` lists for it. `ddd-ts-kit --help` and `generate --help --json` keep the whole reference. An option a command does not know is refused with the usage line of that command, or of the kind under `generate`, as its fix, instead of "Run `ddd-ts-kit --help`".

What a command prints under `--json` (and `check`, `affected` and `measures` under `--format json`) carried two spaces of indentation per level, a third of its size: it is now printed on one line, `describe <context> --json` on the scheduling example going from 45.8 KB to 32.5 KB and `list --json` from 25.3 KB to 15.4 KB. The keys are unchanged, and the JSON files the CLI writes (the config, `package.json`, the settings, the locks) keep the layout of the formatter.

`generate` (and `init`, `docs`, `sdk`) printed the whole sentence of each `TODO(domain)` it left, about two thirds of its output, though the file holds it at that line, and under `--json` gave each place twice, in `next` and in `todos`. `next` is gone, and each entry of `todos` is `{ file, line, gist }`: `gist` is the first words of the marker, up to its first `:` or `;` (twelve words at most, `...` marking a cut). A step on a line the command changed (the grant of a role to check), which no file explains, keeps its whole sentence in `text` beside its `gist`. The text output prints each place on one line, `file:line  gist`, a step whole. `generate command` with a permission goes from 2.6 KB to 1.5 KB under `--json` and from 2.1 KB to 1.4 KB as text.

`todo [<context>] --brief` prints each marker as `file:line` and its first words, the same `gist`; `todo` without it and `todo --json` are unchanged. `list` leaves out of its text the kinds a context holds none of (sixteen `none` lines per empty context) and the end-to-end specs when there is none; `list --json` keeps every key.

The `AGENTS.md` that `init` writes gave about 320 words, read in every session, to imports and to the layout of a file, which `npm run lint:fix` and the formatter rewrite anyway: each is now one line, keeping what neither rewrites (one export per file, the sizes, `private` over `#name`, no second alias mapping, `npm run build` to compile, no Prettier). A project generated before keeps its `AGENTS.md`; the two lines of a new `init` can replace its paragraphs `Imports:` and `Everywhere:`.

The skills and agents of the plugin send an agent to the `todos` places of a generator instead of the `next` list, give the output of every kind with the keys it now has, and look up the arguments of one kind with `generate <kind> --help` instead of the whole `--help`.

The `AGENTS.md` that `init` writes, and the session line of the guard, send an agent to `npx ddd-ts-kit list` and `npx ddd-ts-kit describe <context>`, the text form being the map it reads (14.8 KB for the largest context of the example, against 32.5 KB as JSON), `--json` being for a script.

To move: a script that reads the output of `--json` line by line, or with a pattern on its indentation, parses it instead (`JSON.parse`, `jq`). A reader of the `--json` of `generate` that used `next` builds the same `file:line` from `todos` (`${file}:${line}`); one that used `todos[].text` reads `gist`, or the line of the file it names for the whole sentence (`text` remains on a step only).

**`plan-waves` exits 1 while the generator refuses a planned command, whatever the reason, with the refusal under the row, and while a row builds on what a row it does not wait for generates.** A plan whose commands the generator refused for another reason than a word (a missing `--module` in a context divided into modules, `--grant` on a project whose rights are relationships or attributes, an aggregate no earlier row generates, an unknown flag) passed with those commands listed apart, and plans were committed with most of their commands refused when followed as written. Each such command is now a problem of the plan, `refused-command`, reported without waves like a word the glossary does not define: the command as the row writes it, the refusal and the fix of the generator printed under the row, and, when the generator refused it for what it builds on (an aggregate, a port, a use case, a route or a controller, a route group, the job that starts the use case of an end-to-end spec, a codec of stored events, a repository that declares personal data, a context, an upstream, the declaration of an event), which row generates that, found by running the command again with `--dry-run` once the whole plan has run, every file it builds on in one pass: a later row it does not wait for (add it to `Depends on`, each such row named), a later row that waits for it (move the command, rather than make a cycle), a later command of the same row (put it first), or none as the rows are written (add the command, or fix the refused row that would generate it), with what the command is refused for then, for another reason or for another file no row generates (`nextRefusal`, a `--grant` once the aggregate is found). The generator now says, while it replays a command, which files it builds on and which it creates, so a command that builds on a file a row it does not wait for generates is refused too, as a `missing-dependency`, even when that row comes first and the replay, one row after the other in one copy, found the file: the worker of the row, on a branch of its own, would not; a command also refused names that row with its refusal, one problem per command. With a context, `plan-waves <context>` replays the open rows of the other contexts too, so that a row is told to wait for the row of another context that generates what it builds on, and judges only the rows of its plan. A row `in progress` is still replayed, so that the rows after it find what it generates, but neither its names, nor its refusals, nor the rows it builds on are counted: its worker may have added the term a name needs on their branch, its commands may have run in the project already, and the generator refuses a second run of some of them (a port already bound to an adapter); they are listed apart with their fix, under `Refused in rows in progress, not counted` (`started` in `--json`). `--json` gives a refused command its `command`, `refusal`, `fix` and `prerequisite`, a missing dependency its `command` and `builtOn`, and no longer has `notReplayed`. The `plan-slices` and `parallel-work` skills say to fix the row as the refusal says. `generate` itself now reads its kind after a leading flag that takes a value (`generate --module pricing job catalog Reprice --every 15m --command RepriceAll` is a job), where it took the value of the flag for the kind.

To move: a plan committed with refused commands, or with a row that builds on what a row it does not wait for generates, now fails `npx ddd-ts-kit plan-waves`: fix each row it names (add the `--module`, drop the `--grant`, add the row that generates the aggregate or the context to `Depends on`) until it exits 0. A reader of `--json` reads the refused commands from `problems` (`kind: "refused-command"`) instead of `notReplayed`.

**The descriptions of the skills fit the listing budget of Claude Code, so every skill keeps its triggers; the skills read the text of `describe` and `list`; and the merge of the trunk and the review remarks are each stated in one skill.** Claude Code loads the listing of the skills into each session within 1% of the context window (about 2,000 tokens on a 200k window) and, when it overflows, drops the descriptions of the skills invoked least: the 26 descriptions of the plugin took 13,853 characters, so on a 200k window some skills stopped triggering on their keywords. Each description now opens with its trigger ("Use when ..."), keeps the words a user says for it and leaves the pointers to other skills to the body: 6,449 characters for the 26, from 196 to 294 each, and the 6 agents from 2,768 to 2,166 characters. With the `ddd-ts-kit:<name>` of each entry and about 3.5 characters per token on this text, the 20 skills Claude may invoke on its own take about 1,600 tokens. A test of the plugin (`node --test plugin/skills/descriptions.test.mjs`) fails on a skill description over 320 characters, on 26 over 6,500 together or on an agent description over 400, and names them.

The skills and agents now read the text of `npx ddd-ts-kit describe <context>` and `npx ddd-ts-kit list`, the better map for an agent and a third of the size of their `--json` (14.8 KB against 45.8 KB for `describe` on the example), which stays for a script.

Bringing the trunk into a branch with `merge-trunk` and the `TODO(review)` lines with the rule of two are stated in the quality-gate skill ("Bring the trunk in", "Review remarks"), the per-branch gate they belong to; the parallel-work and story skills and the architecture-reviewer agent say each in one line and point there, the commands printing their next step on each stop. A solo "bring the trunk into my branch" now loads quality-gate, not the conductor's parallel-work.

**The CLI refuses an input it cannot read instead of reading it as something else.** Every ref a command takes is resolved to its commit with `git rev-parse --end-of-options` before any other git command reads it, so that a value starting with a dash is never taken for an option of git: `affected --base=--output=<file>` emptied that file and printed `Nothing that runs is affected`, so `--run test` ran nothing, and `verify-merge` could hand such a value to `git log`. A ref that names no commit is refused with exit code 2 (`<ref> is not a commit of this repository`) by `check --changed-since`, `cited --base` and `--removed-since`, `verify-merge <commit>`, `--since`, `--theirs` and `--base`, `verify-slice --since` (before any step runs), `merge-trunk --trunk` and `--since`, `mutation --changed`, `worker-scope`, `story-scope` and `worktree --base`, and `drizzle-generate --replay --base`. `affected` still selects everything for a `--base` or `--head` that names no commit, which the pre-push hook of a clone without `origin/HEAD` relies on, and refuses one that starts with a dash. A context named after what every JavaScript object has (`constructor`, `prototype`, `__proto__`, `toString`, `hasOwnProperty`, `valueOf`) is refused by `init --context` and `generate context` with the reason, and such a name is an unknown command or an unknown context everywhere else: `init --context constructor:core` failed on `entry.upstreams is not iterable`, and `ddd-ts-kit toString` printed a stack trace. A fault of the kit itself now exits with code 4, never 1, which is for violations: one line on stderr, `internal error of ddd-ts-kit <version>: <message>; please report it at https://github.com/gbourgeat/ddd-ts-kit/issues with the command: ddd-ts-kit ...`, its stack trace after it when `DDD_TS_KIT_DEBUG` is set, and under `--json` the JSON of an error with its `stack`, marked `"internal": true`, instead of the stack trace of Node alone. A context or a module named with what the kit would drop to read it is refused with what it would have read, where it was rewritten silently: `generate context ../evil` planned `src/contexts/evil`, `generate context Évil` planned `src/contexts/vil`, and `generate aggregate ../billing Invoice` worked in `billing` (`` `../evil` is not a name: a context is named in letters, digits and dashes, and the kit would have read `evil` in it ``); the case and the separators `-`, `_` and spaces still change freely. This holds for `init --context`, `generate context` and its `--upstream`, the context of every generator, `generate module`, `--module`, `--group`, `move-to-module` and `context-layout`. `platform-folders --place <file>=<folder>` refuses with exit code 2 a file that leaves the platform once normalised (`../main.ts`, `auth/../../main.ts`, an absolute path) or is written with a backslash (`..\main.ts`: the kit reads paths with `/`, Windows through WSL 2): it printed `move src/platform/../main.ts -> ...` and exited 0, and nothing moved. `drizzle-generate --name`, `prisma-generate --name` and `typeorm-generate <folder>/<name>` refuse a migration name that is not letters, digits, dashes and underscores, starting with a letter or a digit, before the ORM reads it: TypeORM would read `typeorm-generate -- --check` as its own `--check` option, drizzle-kit took `--name=--custom` for a migration named `--custom`, and Prisma stopped on `option requires argument: --name`; `typeorm-generate` refuses as well a folder outside the project (`../outside/add-invoices`, an absolute path) and a path written with a backslash.

To move: a script that passed a ref that is not a commit now stops with exit code 2: fetch the ref or fix its name; so does one that passed a name the kit rewrote (`../billing`, an accented letter): write the name as the config declares it. A script that read exit code 1 as any failure reads 4 too: 1 now means violations only. A migration named with spaces (`npm run db:generate "add invoices"`, which Prisma made `add_invoices`) is now refused: write `add-invoices`.

**`--force` never destroys work git does not hold, and no write of the CLI leaves the project.**

`init --force` and `generate --force` refuse, with exit code 2, the files named and nothing
written, while a file they would replace differs from the last commit: uncommitted, staged, or
untracked and not ignored (`Commit or stash them first, then run again: git diff shows what the
kit rewrote.`). A forced merge of `package.json` that writes the script, the range or the release
of the kit over one of the team counts as a replacement. Outside a git repository, `--force`
refuses to replace a file whose content would change. There is no way around it: commit, stash or
delete.

`init --force` no longer rewrites the files a team owns once written: `README.md`, `AGENTS.md`,
`CLAUDE.md`, `src/main.ts` and the pipeline definitions (`.github/workflows/`, `.gitlab-ci.yml`)
stay as they are, listed as `kept (yours since the first init)`; the jobs and includes of the
pipeline are the team's to edit, those of `--ci-extras` too. `.gitignore` and `.dockerignore`
gain the lines of the kit they lack, first, under a comment, and keep the lines of the team after
them, which have the last word as git reads them; a line of the kit on a path the team already
writes rules for is left out, and `init` adds `.worktrees/` the same way. A last note says how many files
`--force` rewrote and kept.

A file a generator leaves as it is reads `skipped <file> (exists, kept; --force replaces it once it
is committed)`, a file of the team `init` leaves `skipped <file> (exists, kept (yours since the
first init))`, and the `.claude/settings.json` that `init` writes asks before `generate --force*`,
`generate * --force*`, `init --force*` and `init * --force*`, the allow rule of `generate`
notwithstanding (`init` run again adds the four rules to a project). It also asks before
`check --baseline=write` and before `--baseline write` or `--baseline=write` after other flags
(`check --cwd . --baseline write`), which the allow rule of `check` let through.

Every file `init` and `generate` write stays inside the project: a path that leads out of it
through a symbolic link, in its place or above it (a linked `docs/adr`, a `.claude/settings.json`
linked to the settings of a home directory), refuses the command with exit code 2 and the path
named, before anything is written; a link that stays inside the project is written through, and
`--force` asks git about the file it points to. `init` refuses a home directory and the root of the file
system: run it in the directory of the project.

The directories of the config (`sourceRoot`, `contextsDir`, `sharedKernelDir`, `platformDir`)
are read with `.` and `..` resolved, and one that is absolute or leads above the root once
resolved (`"contextsDir": "src/../../escaped"`) stops every command that writes with exit code 2;
`check` reports it as `config/valid`.

To move: commit before `init --force` or `generate --force`, and a script that ran `--force` over
edited files commits first. `README.md`, the pipeline, `AGENTS.md`, `CLAUDE.md` and `src/main.ts`
are no longer rewritten by `init --force`: run `init` with the same flags in an empty folder and
diff it with the project to pick up what changed in them. Put the file or the folder itself in
place of a symbolic link that leads out of the project where a command of the kit writes, and write each directory of the
config inside the project.

**The guard reads the whole shell command of a worker, not only one that starts with `cd <worktree> && ...`.** The worker scope now applies to every command of a context-builder: a write that does not move into the worktree is refused with the instruction to run it as `cd <worktree> && ...`. The reader follows a `cd` only when it is certain (after `&&`, into a directory that exists), reads a name the shell computes (a variable, a substitution, a brace list), a wrapper (`nice`, `ionice`, `setsid`, `flock`, `busybox`, `su -c`, `env -S`), a package runner (`npx`, `npm exec`) and the command it runs, a double quote or a backquote inside `$(...)`, and the writers the file tables used to miss (`>&`, a `sed` or `awk` script that writes, `vim`/`ed`, `rsync`, `curl -o`, `wget -O`, `tar -x`, several `git` writers such as `stash`, `reset --hard`, `worktree add`, `checkout -f`, `eslint --fix`, `biome --write`). A worker's only free places outside its scope are `/dev/null`, the standard devices and the temporary directory (`$TMPDIR`); any other absolute place is refused. A command nested deeper than the reader follows (more than five shells or `eval`s) is refused rather than let through unread. A sub-agent is refused a `git config` that sets a value and a `git -c` of a key that runs a command in every checkout (`core.fsmonitor`, `core.pager`, `core.editor`, `core.sshCommand`, `alias.*`, a diff or filter driver), and the guard runs its own git with `core.fsmonitor` off. The same shell reading now holds the `domain-test-writer` to the paths of a test, the code of a story to its build gate, and every session's hand-writing of a generated file or the baseline, each judged by the places a command writes (a glob expanded) rather than its text; a Codex `apply_patch` sent through the shell is read as a patch. A `cd` inside a brace group, a function body, an `if` or a loop does not move the reader either, a command whose leading `cd` leaves every project is judged against the session's project, and a builder's generator run from the conductor's checkout counts as a write. `npx -c`, `npm exec --call`, `pnpm dlx` and `yarn dlx` are read for the command they run, as is a runner, `su -c` or `env -S` behind another wrapper; `taskset`, `parallel` and `flock` consume the words their manuals say. `tar` is read by its mode letters (never an archive's name) and writes the file of `-f` on create, and `git config` is a set or a read by its verb (`get`, `list`, `set`, `unset`, `edit`) and its flags, not the count of its operands. A formatter or a linter writing inside the scope (`npx --no -- biome format --write <file>`, `npx eslint --fix --ext .ts <dir>`) is allowed: its subcommand and the values of its options are not read as paths.

To move: a worker's command after `cd dir;`, or after a `cd` inside `{ }`, a function, an `if` or a loop, is now refused; write `cd dir && ...` at the top level. A worker's write to a path outside every kit project is refused; use `$TMPDIR` for a scratch file.

**A page of `docs/behaviour/` reads as a specification: one heading per use case, then the model, then the reactions.** A page was grouped by spec file, one heading per file under `Unit specs` and `Integration specs`. It now opens with one heading per use case of the context, the command or query in the words its handler spec is described with (`Cancel invoice (command)`), holding the rules of its handler, of its policy (named after it, or deciding the permission it requires; a policy several use cases share states its rules under the first of them, `shared with ...`, and is named under the others), of its controller or route, of its reader, of its end-to-end spec (`test/e2e/<use-case>.e2e.spec.ts`, `<use-case>-<behaviour>`, or named after its route) and of the acceptance scenarios that cite a row its titles alone cite (a row two use cases cite leaves the scenario on the application page). Then come one heading per part of the model (aggregate, entity, value object, state machine, domain service, domain event, error), one per reaction (event and integration handlers, publishers, projections, process managers, jobs), and the specs that fit none under their directory, as before. `docs/behaviour/application.md` keeps the specs of `test/` that serve no use case: the journeys, the architecture, the scenarios that cite no row of a use case.

Under each heading, the rules written for the project come first; the titles that match word for word a title a spec template of the kit writes for a spec of that role, its names substituted (`saves the invoice and answers its identifier`, `is refused to an actor who does not hold the permission invoice.cancel`, `is born with its identity`), follow in a sub-list `Generated by the kit`, each under the `describe` of its spec, so that the eye goes to what the project added. A planned rule (`it.todo`) comes last in each list, the generic ones a generator planted (`applies the business decision to the invoice`) among the generated titles. The summary of a page and the index say how many of its titles, stated, planned or put aside, are as the kit generated them (`Of the 9 titles, 5 are as the kit generated them`).

The rows of the plan and the criterion a title opens with (`#US5.02 AC1 ...`, as `test/title-states-a-rule` asks them written) were dropped from the page; they are now shown before the rule (`` `#US5.02 AC1` a customer places an order ``), and each page ends with `Rows of the plan`: each row its titles cite and how many titles cite it, so that a reviewer checks that each rule line of a row of `docs/architecture/slices.md` has its title. The `use-case` skill of the plugin asks for it: each `it.todo` turned into a test is named after the rule of the slice row it serves and cites the row (`#US1.03 refuses an order without lines`), and the page is read as the reviewer will before the pull request; the `testing` and `document` skills describe the page as it now reads.

Since a source can move a spec to another heading while no spec changes (a route that sends another use case, a second use case requiring the permission of a policy), the pre-commit hook of a project regenerates the pages when a spec, a source under `src/` or `ddd-ts-kit.config.json` is staged, no longer for a spec alone: about a second more on a commit of sources.

To move: copy the `behaviour pages` job of the new `lefthook.yml` of the kit (its `glob` is a list of three patterns), or `docs --check` can fail in the pipeline on a commit of sources the hook let through. Then regenerate the pages, `npx ddd-ts-kit docs` (or `docs --behaviour`), or let the pre-commit hook do it at the next commit of a spec; `docs --check` reports them stale until then. A reader of the old grouping finds the same titles under their use case.

**The guard runs only the kit and the Biome a project installed, and prints what it reads from the repository as data.** The CLI the guard runs at session start, after each write and at stop is the bin that the manifest of `node_modules/ddd-ts-kit` names, run with Node, in the project or hoisted to a parent folder no higher than the top of its repository; a `node_modules/.bin/ddd-ts-kit` that is no bin of that package, or one above the repository (`/tmp/node_modules`), is never run, and the session says the CLI is not installed. With `formatOnWrite`, Biome is the bin of `node_modules/@biomejs/biome`, run the same way. The next step of the plan is said as `Plan (docs/architecture/plan.md): "<text>"`, on one line, without backquotes, cut to 300 characters and never opening with `ddd-ts-kit:`; the next step of a story, of its build gate and of its stop are quoted the same way, and a story id, a branch, a worktree, a context or an agent id the CLI reads from the repository is repeated only when it follows its grammar. The state of the guard, the run and the report of a worker are written through no symbolic link, and not at all when `.ddd-ts-kit` itself is a link. A `guard` mode other than `off`, `advise` and `enforce` is read as `enforce`, at pre-write and at stop alike, and the session start says so; the version gap is read beside the CLI that runs; only the plugin's `ddd-ts-kit:context-builder` is counted and recorded (an agent of the project named `context-builder` keeps the scope of its worktree). The config is read once per hook, at most 256 KB (above, the session says so and the guard judges nothing there), each field it uses of the type it expects or its default, a context named `constructor` or `__proto__` like any other. Pre-write runs the refusals that start no process before those of the CLI and the git notes of a worker, stops at the first file it denies and has the CLI judge two files a call, naming the others; a session start gives the CLI 10 s in all and says when it was cut short; a `check` that times out at stop says so; post-write lays out every file of a patch and checks the first five, naming the others. The markers of what was said once live in `.ddd-ts-kit/guard/markers/` of the project, not in the temp directory, and go after a week, with the state of the builders (never through a link; a marker the guard cannot leave lets it say or refuse again); a new run of a builder drops the note its last run left before inline code. The hooks description and the guide say the guard is a guide, not a security boundary, that it runs the project's own CLI and Biome from node_modules, and that writes outside the worktree of code it cannot read are not enumerated.

To move: a project whose CLI is hoisted above the top of its repository (a workspace whose root is not the repository) installs `ddd-ts-kit` inside the repository; a project whose `guard` mode is misspelt (`"enforced"`) writes `enforce`, `advise` or `off`.

**The guard notes every run of code a worker starts, not only its inline code, and pins the worker's scope at its first call.** Before each command of a context-builder that runs code the guard cannot read (a script it wrote, `bash x.sh`, a shell fed on its input or given `-lc`, `source`, `make`, `tsx -e`, `node -r`, `npm test`, `npm run`, `npx`, any interpreter or package runner), every command but the pure readers (`cat`, `ls`, `grep`, `git log`, `git status`...), the guard notes the state outside the scope and compares it at the worker's next call: the `git status` and `HEAD` of the worktree, so that a commit of the code, an amend or a reset is seen too; the checkout of the session when it is another, where a file left changed in its working tree (not one the conductor commits or merges meanwhile) is said once for the conductor; and the manifest and bin of the kit's CLI and of Biome in `node_modules`, the files the guard runs, whose change is said once too. What the project's own scripts (`npm run format`, `lint:fix`, `regenerate`, `docs:generate`, `openapi:generate`, `events:generate`), alone on the line, rewrite outside the scope among the files their tools rewrite (code, JSON, `docs/`) is said with the script, not held. A deletion is now a change, so is a commit of a shared file whatever its state before (the trunk a merge brings in aside), and the guard names the state a file is held to with the command that gets there: its committed content (`git checkout <commit> -- <path>`, then `git commit` when a commit changed it), the content it had before the command when it was already changed (kept under `.ddd-ts-kit/guard/held/`), `git mv` back for a rename, `rm` for a new file; a `git commit` counts as putting back only once it records that restoration, staged, with nothing else outside the scope. The scope of a worker (its context and its worktree) is recorded at its first call in the guard's folder of the session's checkout: a `.ddd-ts-kit/worker.json` removed or changed afterwards, or the worktree of another worker (compared by real path), is refused with "the scope file changed: report to the conductor"; the pin is released at the builder's stop and pruned with the other state. `git branch` reads only when it lists, and a sub-agent is refused deleting, moving or resetting a branch checked out in another worktree. The shell reader reads a combined short flag of a shell (`bash -lc`, `bash -ec`) as `-c`, and a builder's code run from the conductor's checkout without `cd <worktree> &&` (an interpreter, a package or test runner such as `vitest`, a program named by its path such as `./scripts/seed.sh`) is refused. Other git-ignored files and places outside these checkouts are still not enumerated, as the guide and the hooks' description now say (see docs/guides/agent-sandbox.md to isolate an agent).

To move: a worker's `npm test` or script run now costs a `git status` before it (two when it works from the conductor's checkout); a worker whose scope file is removed is refused until the conductor restores it.

**A body the HTTP framework refuses is answered as a problem and logged without the body.** `@ddd-ts-kit/http/express`, `@ddd-ts-kit/http/fastify` and `@ddd-ts-kit/http/hono` export `problemErrorHandler({ logger })`, and `@ddd-ts-kit/http/nest` exports `ProblemExceptionFilter`: what reaches the framework before a route of the kit is answered `application/problem+json` with the identifiers of the request, a body that is not JSON 400 `MALFORMED_BODY` on the four frameworks (Nest wraps the error of its parser in an exception of its own, which the filter recognises), a body over the limit of the parser 413 `BODY_TOO_LARGE`, another error that carries a status, 4xx or 5xx, that status with the code the kit gives it (415 `UNSUPPORTED_MEDIA_TYPE` on Fastify, 404 `NOT_FOUND` on Nest, 422 `VALIDATION_FAILED`, 503 `SERVICE_UNAVAILABLE` for a store a middleware finds down) and the headers it carries for its client (the `WWW-Authenticate` of a 401, the `Allow` of a 405, the `Retry-After` of a 429 or a 503: `headers` of an http-errors or a Fastify error, the response of a Hono `HTTPException`), and a middleware or a hook that fails with no status, the limit of the callers included, 500 `INTERNAL_ERROR` with no message. An empty body in JSON reaches the route as absent on the four frameworks, for its validation to decide: Express handed it over as `{}` and Fastify refused it 400. The logger receives the type of the error (`entity.parse.failed`), the status and the request id, never the message nor the body. Before, Express answered an HTML page, with the stack outside production, and wrote the error and the body it quotes to stderr; Fastify and Nest answered the message of the error. The generated `start-http-server.ts` installs it on the four frameworks, and the limit of the callers on Nest and the readiness probe on Express pass a failure on instead of leaving it unhandled. The problems of the Hono adapter carry `x-request-id` and the media type `application/problem+json; charset=utf-8`, as those of the pipeline, and title 413 `Content Too Large`.

**The address of a caller behind a proxy is read through the proxies `TRUST_PROXY` names.** The rate limit of the generated platform keyed on `request.ip`, and nothing set the trust proxy setting: behind a load balancer every caller had the address of the balancer and shared one window of 120 requests a minute. `load-config.ts` reads `TRUST_PROXY`, a number of hops (`1`, the nearest proxy) or the addresses, subnets and ranges of the proxies (`10.0.0.0/8,loopback`), refuses another value at start, and `start-http-server.ts` applies it (`app.set('trust proxy', ...)` on Express and Nest, `Fastify({ trustProxy })`); the limiter of Nest reads `request.ip` instead of the address of the socket. On Hono, which has no such setting, `TRUST_PROXY` is a number of hops, read from the right of `X-Forwarded-For` by the limit of the callers. Left out, no proxy is trusted, as before. `.env.example` and the README of the project say it.

**The local infrastructure of `docker-compose.yml` is published on 127.0.0.1 only.** PostgreSQL, RabbitMQ and its management UI, Kafka, NATS, the Redis protocol server and Keycloak were published on every interface, with their default credentials (`app/app`; with `--authn keycloak`, the realm user `demo-admin/demo-admin` and a public client with direct grants, enough for anyone on the network to mint an administrator token), while Varnish, MinIO, Jaeger and GlitchTip were bound to `127.0.0.1`. Every port is now `"127.0.0.1:${PORT}:port"`, and the compose file and the README of the project say how to publish one wider on purpose.

**The generated `.gitignore` and `.dockerignore` leave out every `.env.*` file but `.env.example`.** They ignored `.env` alone, so `.env.local`, `.env.production` or `.env.development.local`, files the agent permissions of the kit already refuse to read, could be committed or copied into the image.

**`doctor` writes its fixes in the dialect of the project.** In a pnpm project the fix of a missing script, of a package at another range or of the platform folders said `npx ddd-ts-kit ...`; it now says `pnpm exec ddd-ts-kit ...`, as the fix of the hooks already did.

To move: an existing project copies from a fresh `init` the `problemErrorHandler` lines (`ProblemExceptionFilter` on Nest) of `src/platform/http/start-http-server.ts`, with `'logger'` in the `Served` type, and on Express with a Redis protocol server `answerReadiness`; `trustProxy` of `app-config.ts`, `readTrustProxy` of `load-config.ts` and the line that applies it in `start-http-server.ts` (`callerAddress` on Hono), then sets `TRUST_PROXY` where it runs behind a proxy. In `docker-compose.yml`, prefix each published port with `127.0.0.1:`. Add `.env.*` and `!.env.example` under `.env` in `.gitignore` and in `.dockerignore`.

**The behaviour pages no longer show a format placeholder in a heading or a rule.** A spec written with `describe.each(...)('AppointmentExportGateway, %s', ...)` or `it.each(...)('refuses %s with 422', ...)` put `%s` in `docs/behaviour/<context>.md`, where the reader could not tell what it stood for. The page now writes `AppointmentExportGateway (each case)` (a placeholder at the end of a title goes, with the comma or the preposition before it, and `(each case)` follows: `accepts the kind (each case)`, `The occupancy read (each case)`), `refuses each case with 422` and `stand as the fact says each case, once it is sent` when the placeholder is part of the sentence, and `each case, by cause` for a title that opens with it; `%s`, `%d`, `%i`, `%f`, `%j`, `%o`, `%O`, `%p` and `$name` are read this way. The cases themselves are not read: they are known when the spec runs.

To move: run `ddd-ts-kit docs --behaviour` and commit the pages.

**`ddd-ts-kit acceptance <story> --lock` no longer takes a changed scenario without a verdict when the lock file was deleted first.** With a lock file that is missing, unreadable or empty, `--lock` reads the last lock of the story that a commit holds and compares with it as with the lock on the disk: a scenario, a criterion or a regression test that differs without an `amend` verdict of the `acceptance-judge` agent for its very version is refused (exit 2, naming it, with `git checkout <commit> -- <lock>` to restore the lock; `acceptance <story>` lists the same drift), and the verdicts it finds are kept as amendments of the lock. A lock whose deletion a commit holds is a removal decided, and is locked again with one line. Without an answer from git the story is locked, and one line says the previous lock could not be checked only when a removal is plausible.

**`plan-waves` refuses a row whose id or context it could not write in a command.** The `brief` of a batch, `npx ddd-ts-kit worker-scope <context> --base origin/main --rows <ids>`, is a command the conductor runs, and it was built from the context and id cells of `docs/architecture/slices.md` as they stood: a row whose context was `billing$(touch /tmp/pwned)` or whose id was `US1.02;id` gave exit 0, no problem and a brief holding that text. Such a row is now a problem of the plan, `bad-row`, named (`#US1.03 cannot be planned: its context "billing$(touch /tmp/pwned)" is neither declared in the config nor created by a row`), with exit 1 and no waves, so no brief: a context must be declared in the config, an id is a code then at most one number (`US1.02`, `M1.03`, `12`). The owner cell is only compared and printed, never written in a command.

To move: a plan whose rows name a context the config does not declare, or an id with a space, a comma or a shell character, now stops `plan-waves`: fix the cell of `slices.md`.

**The generated handler, query and job specs arrange through the world of their context, and `holdersOf` of `@ddd-ts-kit/auth/testing` gives the actor and the authorizer holding a permission.** Once `test/worlds/<context>.world.ts` exists (`generate test-world <context>`), `generate command`, `generate query` (`--search` too) and `generate job` write an `arrange()` that is one call of the world: `aBillingWorld({ modules: [holders], idPrefix: 'invoice' })` under a container, the buses and the fakes of the world on which the spec registers its handler when wired by hand; the assertions are the same (the answer, the refusal of an actor without the permission, the `it.todo` of the business decision). A spec generated before the world, or when the world lacks what it needs (the fake of the repository of a newer aggregate, an option of a world written by an earlier version), builds the test application or the buses as before; under a container a one-line comment and a note, once per run, say that `generate test-world <context>` (or `--force`) shortens it, and a world the generator cannot read (it looks for `export function a<Context>World` and the members of `<Context>WorldOptions`) is said so, never offered to `--force`; no generator writes a world unasked. `holdersOf(permission, ...more)` answers `{ holder, authorizer }`: a user of the role `holder`, and a `RoleBasedAuthorizer` granting the permissions to that role and to the system actors, so the five lines of every generated spec that built them are one, in both arrangements, and the spec of a job grants its system actor with it. The world of a container takes `fakes` (the fake of a port it cannot build alone, a reader that answers what the spec gives it), each replacing the fake the world builds for the same port, and, under tenancy, `tenants`; it builds its fakes in a function of its own, so it stays short however many the context has.

To move: run `generate test-world <context>` first (with `--force` on a world written by an earlier version, so that it takes `fakes` and `tenants`), then regenerate a spec with `--force` to get the new arrangement, after committing its tests: `--force` writes the files of the use case again. Specs left as they are keep passing.

**The specs of reactions and controllers have one arrangement: `RecordingCommandBus` of `@ddd-ts-kit/kernel/testing` and `routeOf` of `@ddd-ts-kit/http/testing`.** Two testing entries are new. `@ddd-ts-kit/kernel/testing` holds `RecordingCommandBus` and `RecordingQueryBus`: buses that keep every message they are handed, in order, in `executed`, and answer what the spec told them with `answering(type, answer)` (an identifier, a page, or a refusal the function throws), nothing otherwise; no handler runs. `@ddd-ts-kit/http/testing` holds `routeOf(controller or route, options)`: the route of a spec and its `send(request)`, through the whole pipeline as an authenticated `caller` (`user-1`, no role, or the actor the spec names), guards included unless the spec says `guards: 'skip'` once, answers checked against the declaration, the other options of `executeRoute` (`errorMapper`) given once beside it. The specs `generate` writes read as act and assert: the spec of an event handler and of an integration event handler keeps its policy pending (`it.todo`) until the team names the command, beside one running test that says what the fresh handler does (`handles the fact and sends no command until the policy is written`), to replace by the policy, and says the one shape its test takes, the fact given and the command a `RecordingCommandBus` recorded asserted (an after-commit effect: the fake of its port); a projection is given the fact and its spec asserts the line it keeps; a controller, a function route, a Nest controller, an upload (the upload reader given to `routeOf` once) and the controllers of `--preset identity` are sent a request by `routeOf` and their spec asserts the answer and the command or query handed to the use case (`expect(commands.executed).toEqual([new IssueInvoiceCommand(caller)])`), behind the guards of the controller. A generated event handler that runs before the commit, a reaction that sends a command, receives the `CommandBus` in its constructor, wired by the module file or read from its signature; one that runs after the commit is left to the port its effect needs, as before. The spec of an event handler no longer proves the phase it runs in: that a `before-commit` reaction runs inside the transaction and an `after-commit` one once it committed is a guarantee the suite of the kernel proves once. `ddd-ts-kit controllers` moves a spec written with `routeOf` as it is, behind the guards of the new group, and still runs one written with `executeRoute` without them (`{ guards: 'skip' }`).

To move: nothing breaks; a spec written before keeps passing. To give an existing spec the new arrangement, regenerate it with `--force` once its business assertions are saved elsewhere, or adopt the helpers by hand: replace an `InMemoryCommandBus` that registers a handler only to keep the command by `new RecordingCommandBus()` (`.answering(XCommand, () => 'x-1')` where the caller reads the answer) and assert `commands.executed`; replace `executeRoute(controllerRoute(new XController(commands), { guards: 'skip' }), request(...), { validateResponses: true })` and the hand-written `request()` helper by `routeOf(new XController(commands)).send({ params, body })`, naming `{ caller }` where a guard asks for a role; drop the phase test (`unitOfWorkStage`, `afterCommitFailures`) from the spec of an event handler. A hand-written event handler that a module file builds keeps its constructor: only a generated one now receives the `CommandBus`.

**`generate route` reads the constructor of its command or query and writes the body schema, the call and a spec that sends a valid body from it.** When the command (or the query) already declares its fields, past the actor (`constructor(actor: Actor, readonly invoiceId: string, readonly reason: string, readonly refundAmount: number) { super(actor); }`), the route reads each string, number or boolean from the path when it names a parameter after the field (a string), from the body otherwise, and writes the schema of the body in the library of the stack: `z.object({ reason: z.string(), refundAmount: z.number() })` with zod, `Type.Object(...)` with TypeBox, the decorated fields of the body class with class-validator (validated as it is, the option that let an empty class through dropped), and with `standard-schema` a Standard Schema written by hand for the body and for the path parameters, with its JSON Schema. The call hands each field over, `new RefundInvoiceCommand(request.actor, request.params.invoiceId, request.body.reason, request.body.refundAmount)` in a controller, `input.params` and `input.body` in a function route, the parameters of the method in a Nest controller, and the `TODO(domain)` that asked to build the message is gone. The spec sends a body of samples (`'reason-1'`, `1`, `true`) and asserts the command the use case is handed (`expect(commands.executed).toEqual([new RefundInvoiceCommand(caller, 'invoice-id-1', 'reason-1', 1)])`). The reading stops at the first field of another type (a value object, a date, a nested object, an array, an optional field, a path parameter that is no string): the call and the expectation of the spec keep the arity of the constructor with one placeholder per field left, `/* TODO(domain): read `period` (BillingPeriod) from the body where its schema declares it */ undefined`, which the type checker refuses until it is filled, and a field the body carries is named in the `TODO(domain)` of its schema; a route with a request mapper (`--mapper`), a search and an upload build their message as before. The use-case skill orders the work: the command, its constructor filled, then the route.

To move: nothing for a route already written. For the next one, fill the constructor of the command before `generate route`; to have a route written before read its command, generate it again with `--force` once its hand-written schema and call are saved elsewhere.

**The lint of a pull request reads the scripts of the repository too: the hooks of the plugin and their tests, the pipeline scripts, the configuration files.** Until now Oxlint, which lints a pull request, held rules for `packages/*/src` only, and three unused bindings in the tests of the hooks reached main, where ESLint refused them. The pull request lint now applies to `*.mjs`, `*.cjs` and `*.js` the rules ESLint applies to them on main: the recommended core rules and the clean code rules of the kit (stepdown, no commented-out code, function size as a warning).

**Four skills read what one option of `stack` needs from a file read on that stack only, so a project on the default stack loads them for fewer words.** The body of a skill is read whole each time it loads, and large shares of four bodies applied to one value of `stack` the default does not use. Each body now keeps every rule and one line "under `stack.<key>: <value>`, read `<file>.md` first", and the reference moved to a file beside the skill that opens with when it is read and points to the page of `docs/` it paraphrases (under `concepts/`, `tools/` or `guides/`). `wiring` keeps the declared style and reads `explicit.md` under `stack.style: explicit`, `nest.md` under `stack.http: nest` and `earlier-layouts.md` under `stack.dependencies: listed` or on declarations of 0.84 to 0.86: 1,565 words to 1,137. `access-control` reads `relationships.md` under `stack.authz: rebac` (who holds a permission left on the context, the resource of a use case, the searches, the system actors): 2,354 to 1,823. `persistence` reads `tenancy.md` under `stack.tenancy: shared-table`, `event-sourcing.md` under `stack.eventSourcing: on`, `personal-data.md` under `stack.privacy: on` when a table keeps something of a person, and `migrations.md` under `agents.profile: regulated`, on a merge that brings a migration of the trunk or in a parallel build: 2,119 to 1,110. `use-case` reads `factories.md` under `stack.refusals: factories`, `function-routes.md` under `stack.routes: functions` and `file-upload.md` when a use case receives a file: 2,244 to 2,143. No rule, refusal, command or example was dropped, and a test of the plugin (`node --test plugin/skills/bodies.test.mjs`) holds the four bodies under 1,200, 1,900, 1,200 and 2,200 words, naming the reference files as the place for a stack option; nothing to do in a project.

**`affected --run`, `verify-slice`, `worker-scope`, `story-scope`, `worktree` and `merge-trunk` refuse to run on Windows outside WSL 2.** They reach the package manager through `cmd.exe` on `win32`, which passes the arguments of a script unescaped: `affected --run "test & calc"` would have run `calc`. The CLI now refuses them at its entry, before any work, with exit code 2 (`worktree`, `worker-scope` and `story-scope` only when they would install: not with `--no-install` or `--dry-run`), and says to run under WSL 2, where the platform is `linux` and nothing changes. `docs/guides/agent-sandbox.md` and the README of the CLI state what Windows supports.

To move: on Windows, run the CLI inside WSL 2.

**`init` says what it keeps on a combination its defaults would not choose, and `check` names a key of the config file the kit does not read.** `init --orm none --audit on` and `init --http none --forms on` exit 0 as before, and now end with a note: the entries of the audit trail live in the memory of the process until `src/platform/audit/create-audit.ts` gets an adapter of your storage; no route serves a form until an HTTP framework is chosen. A key of `ddd-ts-kit.config.json` the kit does not read, at the root (`"contextDir"`) or under `stack` (`"ormm"`), was ignored without a word; `ddd-ts-kit check` reports it as `config/valid` on its line, with the nearest key the kit reads (`contextsDir`, `stack.orm`), the level a key belongs to (`orm` at the root goes under `stack`), or the advice to remove it; `$schema` and the `//` keys that carry a comment are left alone.


To move: a project whose `ddd-ts-kit.config.json` holds a key the kit does not read now fails `ddd-ts-kit check` on it: write the key as `docs/CONFIG.md` spells it, move it to its level, or remove it.

**`ddd-ts-kit digest --base <ref>` prints what a branch changes for its reviewer, in about thirty lines read before the diff.** HEAD is compared with its merge base with `<ref>`, both written under the temporary directory of the system through an index of their own (`git read-tree`, `git checkout-index`, so that `export-ignore` of `.gitattributes` hides no spec) and described there as `describe` reads a project (the working tree is never checked out; what it holds uncommitted is said in a note). Per context, it names the use cases, the permissions with the roles that hold them by name, the routes with their error codes, the events published and consumed, the ports with their adapters, each `added`, `changed` or `removed`; then the spec titles the branch writes, those a template of the kit wrote counted and not listed; then the files a person wrote, in reading order (the root of a context, domain, application, presentation, infrastructure, tests, elsewhere), and apart, under `Regenerated, do not review`, the generated files: the barrels, `openapi/`, `clients/`, the AsyncAPI document and the event catalog, the behaviour pages, `docs/context-map.md`, the OpenAPI documents of the platform, the schema index, `.dependency-cruiser.cjs`, and a `CONTEXT.md` changed in its generated sections alone. `--json` gives the same as data; outside a git repository, before the first commit, on a ref git does not know or one that shares no history with HEAD, it refuses with exit 2.

The list of generated files is the one the `## Do not report` of `REVIEW.md` names, the merge and the staging of a slice read: one list of the kinds of file the kit writes, from which `init` now writes `REVIEW.md`. `docs/integration/README.md`, written by people, is no longer taken for a regenerated file: `merge-trunk` merges it as any other file instead of taking the side of the trunk, and `verify-slice` no longer stages it with a slice. A new `REVIEW.md` thus also leaves the clients, the behaviour pages, the context map and the schema index out of a review, and says that `digest` lists them apart. The `story` skill of the plugin writes the digest under `### Digest` of `## Report`, before `### Verification`; the `pull-request` skill puts it at the top of the body of the pull request, under `## Digest`, after each push. `init` allows `npx ddd-ts-kit digest *` to the agents of a project.

To move: nothing is required. A project whose `REVIEW.md` was written by an earlier version keeps it (the team owns it): add to its `## Do not report` the files it lacks, and the line on `digest`, if the team wants them. `npx ddd-ts-kit init --force` adds the permission to `.claude/settings.json`.

**`init` and `generate` write each file whole, two generators on one project no longer lose each other's entries, and `plan-waves` never copies what a symbolic link points at.**

Each file `init` and `generate` write goes to `<name>.<random>.tmp` beside it, then is renamed into
place, so that a command stopped half way leaves complete files only, never a truncated one that
the next run would keep as existing; the same command run again writes the files still missing. A
file written over keeps its mode, a link that stays inside the project is still written through, a
file that is a mount point (a config a container binds) is written in place, and a read-only file is
reported unwritable by the real run as by the dry run.

`init` on a project already initialised, and each `generate` of a kind that writes shared files
(`writesShared` in `generate --help --json`: the config, the composition root, the code list and
permission set of a context, the barrels), hold the lock of the project, `.ddd-ts-kit/lock`, which
the `.gitignore` of a project already ignores. Two such commands started at once in one checkout
now run one after the other: the second waits up to five seconds, then exits 2 with
``Another generator holds the lock of this project: `ddd-ts-kit generate context billing` (pid 1234, started 12 seconds ago). This command waited for it and wrote nothing.``
and the fix: run the generators one after the other. A lock taken on the same machine is kept while
its command runs, however long, and taken over once it has ended; one taken on another machine, or
whose holder cannot be read, is taken over a minute after it was taken.

The copy of the project `plan-waves` replays the planned commands in leaves symbolic links out: a
tracked link to a file outside the project (a key of the home folder) is no longer copied into the
temporary directory.

**The GitHub workflows `init` writes pin every action by the digest of a commit.** `actions/checkout`, `actions/setup-node`, `actions/cache`, `actions/upload-artifact`, `docker/build-push-action` and the others were named by a major tag (`@v7`), which can move; each `uses:` is now `owner/repo@<40 hex digits> # v<n>`, the tag in a comment, as the workflows of the kit itself. The generated `renovate.json` extends `helpers:pinGitHubActionDigests`, so Renovate keeps the digests current (Dependabot already updates a pinned action).

To move: an existing project keeps its tags until `init --force` rewrites its workflows, or until Renovate (with the preset above) opens a pull request that pins them.

**`generate aggregate <context> <Name> --birth "<Fact>"` names the fact an aggregate is born with, writes its domain event, and no template invents `registeredAt` or `bornAt` any more.** The fact is written in business words, `"Invoice Issued"`, `InvoiceIssued` or `Issued` naming the same `InvoiceIssued` (`billing.invoice.issued`), judged by the glossary like any name and refused when it does not read as something that happened. The command writes the event and its spec as `generate domain-event` does; `create(id, now)` records it at the instant the handler takes from its `Clock`; the builder takes that instant named after the fact (`anInvoice().issuedAt(at)`) and the spec proves the birth (`records the fact of its birth, invoice issued, at the instant it is given`). Without the flag, the aggregate keeps no instant of its own, and the `TODO(domain)` of `create` says how to record the birth later without rewriting anything: `generate domain-event`, one `record` line, then `generate builder`. The repository no longer writes a `registered_at` column, field or mapping on any ORM: the audit column `created_at` dates the row, and an instant a rule reads is a field of the state named after its fact, with its column. The end-to-end spec of the command that gives birth to it (`generate e2e` after `command --creates` and its route) expects the birth event in the trace of the request, after the save (`unit-of-work before-commit`, `domain-event billing.invoice.issued`), and a note names the files that already react to it, whose spans are the team's to add. `generate builder` reads the event `create` records, whatever it is given, replays it for an event-sourced aggregate, names in a note the parameters of `create` it cannot guess, and writes no builder, saying why, when `create` is missing or records an event not named `<Aggregate><Fact>`. The event-sourced path takes the same flag as before (`--birth Triggered`, now also `--birth "Incident Triggered"`), its state, builder and spec name the instant after the fact (`triggeredAt`, `createdAt` without the flag). `--retention created_at:<period>` is refused as `--retention registered_at:<period>` still is, for the tables generated before.

To move: an aggregate generated before keeps its `registeredAt` and its `registered_at` column. A new aggregate has neither: generate it with `--birth "<Fact>"` (`generate aggregate billing Invoice --birth "Invoice Issued"`) to get its birth event and the instant named after it, and a repository generated for it writes no `registered_at`; a team that read `registeredAt` on a new aggregate reads the `occurredAt` of its birth event, or adds the field and its column by hand. On an event-sourced aggregate generated anew, `registeredAt` is now `createdAt` (or `<fact>At` with `--birth`), and the builder method `bornAt(...)` is `createdAt(...)`.

**A background job declares the schema of its payload, and the worker reads every stored payload with it before the run: one that does not fit is dead with `INVALID_JOB_PAYLOAD`, never run.** A payload waits in the queue (the jobs table, Redis, the memory of the process) across deploys; until now the worker handed it to the typed `run` as it was stored, so a job enqueued before a deploy that changed its shape ran as the new type, a missing field read as `undefined`. A background job class now carries a static `payload` next to its `jobName`, a `BackgroundJobPayloadSchema` of the kernel (`parse(input)` answering a `Result`), which the `Schema` of `@ddd-ts-kit/validation` is, whatever library it adapts. It is required by the types: `jobs.enqueue(Job, ...)`, `@Background()`, `builder.backgroundJob(..).handledBy(Job, ...)` and `platform.backgroundJobs.register(Job, ...)` do not compile without it, `handledByFactory(factory, payload)` takes it, `BackgroundJobDefinition` of `@ddd-ts-kit/scheduling` has `payload`, and at run time `@Background()` throws `DeclarationError` and a module `WiringError` (`INVALID_JOB_SETTINGS`) for a class without one. Before each run `QueueWorker` parses the stored payload and hands `run` what the schema answers; a payload it refuses fails the attempt with `InvalidJobPayloadError` (code `INVALID_JOB_PAYLOAD`, its message naming the job, the id of the stored job and the path and code of each issue, `issues` holding them and never the message of the library, which may quote the stored data), and the job is dead at once, no retry: `find` shows `dead` with that code, the log and the metrics carry the code, `reportFailedBackgroundJobs` sends it to the error reporter, and an operator retries it (`retryDead`) once a version that reads it is deployed. `StoredJobQueue` reads the payload with the same schema where it is enqueued: one that does not fit throws `InvalidEnqueuedPayloadError` (`INVALID_ENQUEUED_PAYLOAD`, the path and code of each issue) and nothing is stored. The timeout job of a process uses `processTimeoutDuePayload` of the kernel. `generate background-job` writes the schema in the validation library of the stack (a `z.object` under zod, a class of decorated fields without initial value under class-validator, a `Type.Object` under TypeBox, one refusal per field written by hand under Standard Schema and, with `--validation none`, in the form of the kernel, which refuses a payload that is no object; a field type it writes no check for is let through as `unknown` with a `TODO(domain)`), the type of the payload inferred from it, and its spec enqueues the job as an earlier version declared it (`earlierVersionOf(MyBackgroundJob)`, new in `@ddd-ts-kit/testing`) and shows the job dead. `layer/application-inward` lets a background job, `application/background/*.background-job.ts` and no other file of the layer, import `@ddd-ts-kit/validation` and the validation library of the stack (`stack.validation`), no other, in `ddd-ts-kit check`, the ESLint plugin and the dependency-cruiser file. [Background jobs](docs/concepts/background-jobs.md) says how to evolve a payload: a new field is optional, a new shape is a new job name.

To move: three edits. (1) Give each background job class its schema, next to its `jobName`, in the validation library of the project, for example under zod `static readonly payload = zodSchema(z.object({ calendarId: z.string(), appointmentIds: z.array(z.string()), reason: z.string() }));`, the timeout job of a process `static readonly payload = processTimeoutDuePayload;` (from `@ddd-ts-kit/kernel`); a job built by `handledByFactory` passes it as the second argument, a `worker.register({ name, run })` of your own adds `payload`, and where the platform is wired by hand `BackgroundJobClass` of `src/platform/jobs/background-jobs.ts` gains `readonly payload: BackgroundJobPayloadSchema<unknown>;` and `src/platform/jobs/create-background-work.ts` registers `payload: job.payload` (`init --force` writes both). Under class-validator, write the fields without initial value (`declare reason: string;`): a field the stored payload lacks would take the initial value, and pass. Before the deploy, check that the jobs waiting in the queue fit the new schema, or let them run first; a spec that enqueues an unfit payload on purpose goes through `earlierVersionOf` of `@ddd-ts-kit/testing`, since `enqueue` now refuses it. (2) Regenerate the dependency-cruiser file, `npx ddd-ts-kit depcruise-config --write`, so that `npm run depcruise` lets the job import its schema library. (3) Update `ddd-ts-kit` and `@ddd-ts-kit/eslint-plugin` to this version, and the ddd-ts-kit plugin of your agent (`claude plugin update ddd-ts-kit`), which carry the new text of `layer/application-inward`.

## 0.99.0

**`merge-trunk` regenerates the Prisma client after a schema merge, `--abort` restores the behaviour pages, and `--continue` says when the trunk moved.** A merge that added or changed `prisma/schema/<context>.prisma` left the git-ignored `generated/schema.sql` of the in-process test database stale until `npm run db:client` ran, so the end-to-end requests answered 500 on missing tables: with the Prisma stack, `merge-trunk` (and `--continue`) now runs `db:client` after `regenerate` when the merge changed a file under `prisma/schema/`, and stops, naming the script, when it fails (Drizzle, Knex and TypeORM derive no such file: their test database reads the tracked sources). The pages of `docs/behaviour/` are now derived files: settled by regenerating when they conflict, staged again after `regenerate` rewrote them, and restored and named by `--abort` instead of refusing with "changed by hand since it was staged". A merge left in progress keeps the trunk commit of its first run, so `--continue` now reports `trunk moved: <ref> was <a> when the merge started, it is <b> now` (`trunkMoved` in `--json`) and tells to run `merge-trunk` again once the merge is committed.

**The guard says where the `requires(...)` declarations of a module live.** A worker whose context module file is near the size limit created `application/authorization/declare-<module>-use-cases.policy.ts` by hand. The declarations already go to `<module>/<module>.module.ts` when `generate command|query ... --module <module>` is given (modules of the model, 0.98.0); the guard now answers a new `*.policy.ts` with that, and the wiring and access-control skills and the authorization page say it.

**`check --changed-since` reports a finding whose cause is a changed file, not only the findings that sit on a changed file.** A violation may now name `subjects`, the other files it is repaired in (shown in `--json`), and `--changed-since` keeps it when its file or one of its subjects changed. `events/consumer-idempotent` (handler not registered with a consumer name), `declarations/port-adapter-wired`, `authz/declared` (use case missing from the authorization map or declared on its message class) and `authz/policy-asked` now name the module files, composition files, authorization files or policy files that repair them, `<module>/<module>.module.ts` of a module of the model included. So a worker who removes a registration from a module file, or changes a policy, sees the error at once instead of at the full `check`. `events/consumer-idempotent` also reads every module file of a context, so a handler registered in the module file of its module is no longer reported against the first module file found.

**`check --changed-since <ref>` (and `verify-slice`) now judge a tracked file modified but not committed.** The list of changed files compared the merge base with `HEAD` only, so an edit not yet committed was skipped, contrary to the comment of the function, and a green run said nothing of it. It is now the union of the files committed since the merge base, the tracked files modified in the index or the working tree, and the untracked files git does not ignore. No more need to commit before checking.

**A relative `--worktree .worktrees/<name>` resolves against the main checkout, from any worktree.** `worker-scope`, `story-scope` and `worker-scope --resume` resolved the asked path against the root of the checkout the command ran in, so the line `plan-waves` prints, run from a trunk worktree (`.worktrees/wave7`), nested the new worktree in the trunk's (`.worktrees/wave7/.worktrees/<name>`). A relative path under `.worktrees/` now goes to the main checkout, as the default place does, and a note says so; any other relative path still starts at the project you run from.

**A run of a per-tenant job says how many tenants it ran for, and `runJob` of the e2e support fails on a run that reached none.** `JobRun` has a new `tenants` field on a succeeded per-tenant run (absent for a global job), also in the log line of the run: with an empty tenant directory the job is never called and the run is `succeeded` with `tenants: 0`. The generated `runJob(name)` throws on it, telling the spec to open a tenant (an organisation) first.

To move: a project generated before keeps its `test/e2e/support/start-application.ts`; add `tenants` to the destructuring of `jobs.runNow(name)` and throw when `tenants === 0` to get the check.

## 0.98.0

**The test runners page measures Vitest against Jest, and says which settings make each faster.**
`docs/tools/test-runners.md` (and its French page) said speed was not measured; it now gives the
wall time, CPU and memory of both runners on three pairs of projects identical but for `--tests` (a
new project, the identity preset, the scheduling example ported to Jest), cold and warm, with and
without coverage, unit and integration specs apart, one file, and on four CPUs as on a hosted
runner. Without coverage Jest is 24 to 29 percent faster on the larger projects; with coverage as
generated Vitest is 1.6 to 2.4 times faster on the example, the cost of Jest's `v8` provider, while
Jest with the `babel` provider is the fastest of the three (20.6 s against 29.5 and 48.0). The page
also measures the coverage providers and what each one reports, the number of workers, the pool
and isolation of Vitest, the worker threads of Jest, the related specs of a changed file, a
pipeline without cache, the install and mutation testing, and closes on a table of recommendations
by case, each with its measured gain and what to watch. It names two limits of the Jest template
the measures found: coverage through `v8`, and PostgreSQL started in process once per spec file
where the Vitest template starts it once per run.

**A Jest project starts PostgreSQL in process once per run, as a Vitest project does.** On an ORM,
`init --tests jest` writes `test/support/test-database-template.ts`, a global setup that initialises
the PGlite cluster once and saves it, and `test/support/test-database-teardown.ts`, which deletes
it, both named in `jest.config.js`; `open-test-database.ts` opens a copy of that cluster in each
spec instead of running an initdb of its own, as it already did under Vitest. On the identity
preset the integration specs under Jest take 26 CPU seconds instead of 45, for the same wall time
on a workstation (`docs/tools/test-runners.md`), and a busy machine no longer makes the hook that
opens the database outlast its timeout.

To move: in a Jest project on an ORM, copy the two files of `test/support/` from a new project
(`init --tests jest` with the same `--orm`), name them in `jest.config.js`
(`globalSetup: '<rootDir>/test/support/test-database-template.ts'`,
`globalTeardown: '<rootDir>/test/support/test-database-teardown.ts'`), and take
`inProcessPostgres()` of the new `src/platform/database/open-test-database.ts` in place of
`PGlite.create()`.

**A Jest project measures its coverage through the `babel` provider.** The `jest.config.js` that
`init --tests jest` writes sets `coverageProvider: 'babel'` instead of `'v8'`: on the scheduling
example ported to Jest, a run with coverage takes 20.6 s instead of 48.0 s on a workstation, and
65 s instead of 201 s on four CPUs, faster than the same specs under Vitest (measured in
`docs/tools/test-runners.md`). The branches it reports are those of the `v8` provider of Vitest;
the `v8` provider of Jest reported two to three points more. A line left out of the measure carries
the hint the provider reads, `istanbul ignore`, which `v8` did not read, as `babel` does not read
`v8 ignore`: the explanation of `test/coverage-governed` (`ddd-ts-kit explain`) gives both, and
the testing rules of a new project name the one its runner reads.

To move: in the `jest.config.js` of an existing Jest project, set `coverageProvider: 'babel'`,
rewrite each `v8 ignore` comment as `istanbul ignore` with its decision record, and run
`npm run test:coverage` once: a layer whose branch threshold sat within three points of the old
figure can fall under it.

**The test runners page says how mutation testing fares under each runner.** On the identity
preset, Stryker completes under Vitest in 1 min 46 s with 19 processes and 1 min 54 s with 8, for
11.6 GB and 5.4 GB of summed memory; under Jest it did not complete on a workstation of 31 GB, at
19 or 8 processes nor with each process restarted after 10 runs, each Jest process reaching about
2.5 GB within the first minute. `docs/tools/test-runners.md` gives the figures, a recommendation
(`--concurrency 8` under Vitest on a workstation, the mutation job planned on Vitest) and a limit
of Jest.

**`reset()` of the end-to-end support writes the grants of the system actors again.** With `--authz rebac` and a database (any ORM), `startApplication().reset()` emptied the relation tuples with every other table, so the relationships `relateSystemActors` wrote at start were gone from the second test of a spec on, and a reaction that sent a protected command as a system actor was refused with FORBIDDEN. `reset()` now calls `relateSystemActors()` after emptying the database, which leaves the application in the state it had right after start while the specs stay isolated.

To move: in a generated project, make `reset` in `test/e2e/support/start-application.ts` call `relateSystemActors()` after `database.reset()`, and drop the calls a spec made to relate its system actors again.

**The privacy register no longer says "until erased" for a retention read from configuration.**
`personalFields` accepts `configuredRetention: 'RETENTION_PERIODS'`, the key of the configuration
that gives the period when the project reads it at run time and purges by its own job. The generated
register and the `CONTEXT.md` write ``configured by `RETENTION_PERIODS` `` in the Kept column. The key
is read from the source text, never the value; the kit's own purge still runs only from a literal
`retention`, and the two together are refused.

**`generate erasure-handler` on an event-sourced context says that the key of the subject erases it, instead of sending to a table.** The context has no table to erase: its personal values are sealed by `personalData(subjectId, value)`, and `privacy:erase` (`eraseDataSubject`) destroys the key, which erases them in every context. The refusal now names `personalData`, `eraseDataSubject` and the guides, and the privacy guide, the persistence and integration-event skills say that a retention date on such a context is a scheduled job that calls the same key destruction.

**A file of types only no longer fails the coverage floor of a Jest project on the `v8` provider.**
A file that declares interfaces and type aliases and is imported with `import type` only, for
example `application/commands/pay/pay.result.ts`, is never loaded at run time, and the `v8`
provider of Jest reported all its lines uncovered, so that the floor of the layer failed though
nothing executable was untested. `governedJestCoverage()` now reads each source file as text and
leaves out of `collectCoverageFrom` those that declare types only, as it does for the ports; a
layer that holds nothing else is held to nothing, under Vitest too. Vitest and the `babel`
provider of Jest already skipped such a file.

To move: nothing; a project that moved its types into the command file to get around it can move
them back.

**`generate e2e` writes the spec of a use case only a job starts.** A use case with no route and no integration event handler used to be refused, although a job (`generate job`) is a starter of a use case too. The spec now starts the application, runs the job as the scheduler would with `await application.runJob('<context>.<job>')`, awaits `settled()` and leaves the `then` to fill. The refusal, when nothing starts the use case, names the job as a third starter it looked for. The shared support `test/e2e/support/start-application.ts` gains `runJob(name)`, which rejects when the run did not succeed, and `composeApplication` returns its `jobs` scheduler.

To move: in an existing project, add `runJob(name: string): Promise<void>;` to `RunningApplication` in `test/e2e/support/start-application.ts` and implement it with `jobs.runNow(name)` on the composed application (a run whose `outcome` is not `succeeded` throws); add `readonly jobs: JobScheduler` to `Application` in `compose-application.ts`, returned as `platform.jobs` (manual wiring) or `container.resolve(JobScheduler)` (tsyringe). `generate e2e` notes a support without `runJob`.

**`events/consumer-idempotent` accepts options spread from a shared object.**
`consume(definition, { ...options, consumer: 'ctx.name' }, handler)` passes when `options` is a
`const` of the same file initialised with an object literal that carries `processed`, or a value typed
`ConsumeOptions`; the consumer name is still read as the literal `consumer` key. A spread whose content
the file does not show is still refused, and the fix says that `processed` cannot be read.

**`generate command --aggregate` writes a handler that changes an aggregate that exists and writes nothing, and `--creates` is the birth.** Until now every command generated with `--aggregate` called `<Aggregate>.create(...)` and saved a new row on each run, so the use case a job sends created a row on every tick until a worker filled it, and the handler did not compile when `create` of the aggregate takes other arguments (TS2554). The handler now receives the repository of the aggregate, answers `void`, and holds a `TODO(domain)` (load, call one intention method, save): it compiles against the aggregate as it is and writes nothing. `--aggregate <Name> --creates` generates the former handler, which gives birth to the aggregate and answers its identifier. `--creates` without `--aggregate` is refused. A policy added later to the permission of a generated command is asked in either form.

To move: add `--creates` to the `generate command ... --aggregate` of each slice that is the birth of its aggregate (a `Start with` cell of a story included). A handler already generated is left as it is.

**In the explicit style, each module of the model has its module file, `<module>/<module>.module.ts`, composed by `<context>.module.ts`.** A context divided into modules (`contexts.<name>.modules`) registered the handlers, consumers and reactions of every module in its one `<context>.module.ts`, which passed the 350 lines of `clean/file-size` on a large context, and `tree/closed` refused any other file at the root of the context, so a project had to declare an extra directory to split it. Now `generate module <context> <module>` writes `<module>/<module>.module.ts` and composes it from `<context>.module.ts`: on tsyringe the file exports `{ register(builder), onStart({ resolve }) }`, called from `register` and `onStart` of the context; wired by hand (`--di manual` or `nest`) it exports `registerHandlers`, `registerReactions`, `registerJobs`, `useCases()` and `routes(platform)`, called from the functions of the same names. `generate <kind> ... --module <module>` writes its registration there when the file exists; wired by hand, a use case whose repository another module file already creates is registered in that file, so a repository is still created once per context. `tree/closed` accepts the module file at the root of a declared module and reports any other file there; `check` reads it as a module file (`composition/only-in-module`, `declarations/port-adapter-wired`, `authz/declared`, `domain-events/transactional-before-commit`), and so do `describe`, `docs` and the generators that read the registrations. A wiring block written into a module file also merges an import it repeats once the import names the file in its module, which wrote the same import twice in a context with modules. The declared style is unchanged: a module has no module file, its classes declare themselves.

To move: in an explicit context with modules, run `npx ddd-ts-kit generate module <context> <module>` again for each module (it adds the module file and its composition, and nothing else), then move the registrations of each module from `<context>.module.ts` to its module file, with their imports; a `composition/` folder declared in `extraDirectories` for this can go.

**The end-to-end support binds the fake identity provider admin once the identity preset is written.**
Opening an organisation queues `identity.organisation.opened` and `identity.member.joined`, whose
handlers call the identity provider admin; in a test run no provider answers, so the outbox retried
for ever and `settled()` failed (`outbox: 2 (2 failed, waiting for a retry)`) in every spec that opens
an organisation. `test/e2e/support/start-application.ts` now composes the contexts through
`contextsOfTheRun()`, the place where the fake of an outside system is bound, and the identity preset
(with `init --preset identity` or `generate context identity --preset identity`) binds
`FakeIdentityProviderAdmin` there. In the explicit style, `identityModule(platform, outside)` takes
the adapters a test run replaces.

To move: in a project written before, bind the fake yourself in `contextsOfTheRun()`; the support
of an existing project is not rewritten.

## 0.97.0

**Under the sandbox of the regulated profile, `prisma-generate` and `typeorm-generate` say that the database is out of reach instead of failing with a raw connection error.** A sandboxed command cannot open a TCP connection to the local PostgreSQL (probed on Claude Code 2.1.311 on Linux: `allowedDomains` with the host and the port, `allowLocalBinding` and `allowAllUnixSockets` all end in `ECONNREFUSED`; the sandbox's network leaves through an HTTP proxy only, and `allowLocalBinding` and `allowUnixSockets` are macOS settings), so `init` writes no setting for it. When `DATABASE_URL` is set and its server does not answer, the two commands stop before the ORM tool, exit 3 and say that migrations and database tests run outside the sandbox, by the owner or the CI. `drizzle-kit generate` needs no connection and is unchanged. The sandbox guide (and its French translation), the notes of `init` and the `persistence`, `parallel-work` and `story` skills say it.

**`check` reports a slice the started application cannot run: a job nobody registers, a system actor nobody grants, a permission nobody holds under relationships.** Three rows of a trial were marked done with every spec and `verify` green, yet the started application could not do them. Two rules are new and one reads more:

- **`scheduling/job-registered`** (an error): in the explicit style, the class of a job (`application/scheduling/*.job.ts`) or background job (`application/background/*.background-job.ts`) that no other file outside the tests registers (`.handledBy(..)`, `.register(..)` or `new`) is reported. The declared style registers by decorator, which `declarations/role-declared` already requires.
- **`authz/system-actor-granted`** (an error): under relationships, a `systemActor(<name>)` of a context (a string literal, or `<Class>.name`) in a file that sends a command or a query not declared public needs the subject `system:system:<name>` in a file of `platform/auth/relationships/`. Without it the command is refused with FORBIDDEN when the application runs, which a spec on a fake authorizer never shows. Silent with an authorizer of the project's own.
- **`authz/granted`** now reads relationships too (a warning, as under roles): a permission the schema leaves on the context is held by its operators, and it is reported when no signed-in grant holds it and no source outside the tests writes an `operator` relationship on that context (for a person or a system actor). Silent with an authorizer of the project's own, which may grant what the schema does not, and in a project that makes no person operator of any context in its sources: it provisions its operators out of the tree, and a project as generated stays at zero finding. It stays a warning because a permission granted to nobody can be a state between two slices. A permission derived on an element is not judged, and a schema or a tuple the checker cannot read keeps the rule silent.

**`generate job` wrote the grant of the system actor of a job under a subject the authorizer never matches.** On relationships it wrote `subject: 'system:<job>'`, while the authorizer reads an actor as `<type>:<id>`, here `system:system:<job>`: the job was refused at run time. It now writes `system:system:<job>`.

The use-case and plan-slices skills say a row is done when the started application does it, and name the three rules that prove it.

To move: run `ddd-ts-kit check`. Register each reported job in the module file of its context; in `relate-system-actors.ts` of a project on relationships, write `system:system:<name>` for each reported system actor, and correct the lines `generate job` wrote as `system:<job>`; make somebody operator of each context whose permissions `authz/granted` reports (a provisioning step), or leave the warning while the grant is the work of a later slice.

**`generate projection` works in the explicit style.** It no longer refuses `stack.style: explicit`. On tsyringe the projector keeps `@Projection` and `@On` and the module file of the context includes it with `builder.include(<Name>Projection)`, so its consumer, its processed mark and its metrics are the ones of the declared style. On a platform wired by hand (Nest, or `di: manual`) the projector is a plain class and the module file subscribes it under its consumer name `<context>.<name>`, with the processed mark of any hand-wired consumer (no projection metrics, no listing by `describe`).

**`generate job` and `generate integration-event` with `--local-only` name the command the conductor runs on the trunk.** The refusal (these two kinds write shared files: the job settings and the grant of the system actor, the audited events and the context map) now prints the same command without `--local-only` (and without `--cwd`), then says to commit it there, run `merge-trunk` in the worker's branch and fill the TODOs, as the refusal of a missing repository already does. The `parallel-work` and `plan-slices` skills and the parallel-work guide (and its French translation) plan a job or an integration event of a row as a conductor step before the worker's row, the contracts first. The shared part is not split: the registries stay the conductor's.

**`worktree`, `worker-scope` and `story-scope` cut the branch of the new worktree with `--no-track`.** A worker's branch needs no upstream, and recording one writes `.git/config`, which the Claude Code sandbox keeps read-only for the length of a session (`git worktree add -b` failed with "unable to lock .git/config" and left a branch without a worktree). The three commands now succeed there. Their default worktree already resolves under `.worktrees/` of the main checkout wherever they run, from inside another worktree too; specs on temporary repositories (a read-only `config.lock`, a run from a worktree) pin both.

**The codec `generate aggregate --event-sourced` and `generate domain-event` write now declares an event without data in the shape `docs --stored-events` accepts.** The generator wrote `interface LedgerCreditedData {}`, which the command refuses ("declares no member"). It now writes `type LedgerCreditedData = Record<string, never>;`, which is recorded as it stands; an event that carries fields gets an `interface` with them, as before.

To move: nothing for a codec already filled. A generated codec you left with an empty `interface XData {}` for an event that carries nothing: write `type XData = Record<string, never>;`.

**The guard refuses a git command that skips the hooks of the project.** A headless session committed with `git commit --no-verify` and nothing stopped it, though the pre-commit and commit-msg hooks are the local gate of the pipeline. The guard now refuses `--no-verify` on `git commit`, `push`, `merge`, `pull` and `rebase` (also its unambiguous abbreviations), `-n` on `git commit` (alone or in a cluster such as `-an`), `git -c core.hooksPath=...`, `git config core.hooksPath`, and `LEFTHOOK=0` or `HUSKY=0` set for a command that runs git. The reason says the hooks are the local gate; in `advise` mode it asks, with `guard: "off"` it is silent. The commit-discipline skill says so.

To move: nothing. If a hook is broken, fix the hook or have the project owner skip it in a terminal.

## 0.96.0

**`plan-waves` replays the generator commands of the plan and refuses a name the glossary does not define, before a worker runs the row.** A plan whose rows use words the glossary of their context does not define, with no `--term`, was handed to workers as it was, and each of them was refused at the first command: on a plan of the incident-response example written by a small model, 71 of the 85 commands of one context. Once the rows can be ordered, `plan-waves` now replays their generator commands in a copy of the project, in the order of the waves, and reports, without waves and with exit 1, each name whose words the glossary of its context does not define (`undefined-word`) or that carries a technical word no term holds (`technical-word`), counting the `--term` of the row and of the rows it waits for, with the `--term` to add. The generator itself says which names a command introduces, so the check judges exactly what a worker would meet. The commands the generator refuses for another reason (a missing `--module`, an aggregate no row generates) are listed apart, without failing (`notReplayed` in `--json`). The `plan-slices` skill commits a plan only once `plan-waves` exits 0.

To move: run `npx ddd-ts-kit plan-waves` on a plan in progress, and add to its rows the `--term` it names.

**`merge-trunk` stops before it writes when the trunk changes a path the session cannot write, and no longer counts the sandbox's device nodes as uncommitted work.** In a Claude Code sandbox, a trunk that changed `.claude/settings.json` (mounted read-only) or a folder under an Edit deny rule left the worktree half merged, and the character devices the sandbox binds over denied paths made the cleanliness check refuse. Before the merge writes anything, `merge-trunk` now probes each path the trunk changes (the file, and its folder for the merge to create or remove it); when one is not writable it stops with nothing changed, names the paths and exits 3, the code `init` uses: the owner runs the same command from a terminal outside the sandbox. Untracked character devices are ignored by the cleanliness check; any other untracked or modified file still refuses. The `parallel-work` and `story` skills say that a merge of a trunk that changes the settings of the project is the owner's.

**`generate context` and `init --context` refuse a bounded context named `schema`, on every ORM.** On Prisma the models of a context live in `prisma/schema/<context>.prisma`, beside the main file `prisma/schema/schema.prisma` (the generator of the client, the datasource and the tables of the platform): a context named `schema` would have written its models into that shared file, which the guard already read as the file of no context. The name is refused before anything is written, with the reason and a name to use instead. It is refused on every ORM, not on Prisma alone: `init --force` moves a project to another ORM, and the word names the storage, not a capability of the business. `schema-registry` and other names that only hold the word are accepted.

**`init` run again on a Prisma project laid out before 0.95 keeps its one `prisma/schema.prisma`, says how to move it, and `generate repository` waits for the move.** On a project whose schema was the one `prisma/schema.prisma` of 0.94, `init` 0.95.0 wrote a fresh `prisma/schema/schema.prisma` beside it (a second generator and datasource), while `prisma.config.ts` still named the old file, and the `git mv` of the To move of 0.95.0 then failed on its target. While `prisma/schema.prisma` is there and `prisma/schema/schema.prisma` is not, `init` now writes neither `prisma/schema/schema.prisma` nor `prisma.config.ts`, keeps `db:client` on the one file (under `--force` too), and its notes give the steps of the move with each context of the project and the file its models go to. The move stays the team's: it parts the models by their `@@schema` and edits a config and a script the team may have changed. `generate repository` refuses to write the model of a context until the move, with the same steps: Prisma would not read `prisma/schema/<context>.prisma` while `prisma.config.ts` names the one file.

To move: the two To move lines of 0.95.0 now run in either order. A project that already ran `init` 0.95.0 deletes the `prisma/schema/` folder it wrote (it holds only that fresh `schema.prisma`) before `mkdir prisma/schema && git mv prisma/schema.prisma prisma/schema/schema.prisma`.

**`init` allows by name the install scripts the stack needs, the regulated profile pins them after the first install, and `doctor` reports one a bump left unreviewed.** `@prisma/engines` (under `--orm prisma`: it downloads the schema engine `prisma migrate` and `db:client` run) and `@confluentinc/kafka-javascript` (under `--broker kafka`: it downloads the prebuilt native client, or builds it, and the client does not load without it) go into `allowScripts` of `package.json` under npm and into `allowBuilds` of `pnpm-workspace.yaml` under pnpm. Under pnpm, the default package manager, nothing allowed them: pnpm 12 skipped both scripts at every install, so a project on Kafka had no native client (Prisma fetches its engine at first use). Under npm 11.19 the scripts ran, but every install listed them among the scripts not yet reviewed, which npm says a later release blocks. The entries are by name: npm accepts only a name or exact versions (it drops `^7.10.0` with a warning), and the versions are known once the install resolved the ranges. An entry the project has for one of these packages, a pin or a denial, is kept, even under `--force`, and a denial is said. The other install scripts an install lists (esbuild, `@swc/core`, `unrs-resolver`, `protobufjs`, `@parcel/watcher`, lefthook, the preinstall of `prisma`) are left to the team: the kit needs none of them. Under `--agent-profile regulated`, the notes of `init` ask the owner to pin both after the first install, `npm install-scripts approve @prisma/engines @confluentinc/kafka-javascript` turning each name into the installed version (under pnpm, `'<package>@<version>': true` in `allowBuilds`), and say that a bump of one of them then needs the same step once its new script was read. `doctor` reads the version installed against that list: `install-script <package>` is `missing` without an entry (`init` adds it), `other version` when only pins of other versions exist, with the `approve` and `rebuild` commands, both failing `--strict`, and `written otherwise` for a denial, which does not.

To move: run `npx ddd-ts-kit init` again on a project on Prisma or Kafka: it adds the two entries (a pnpm project with an `allowBuilds` block of its own is told what to add). Then, on pnpm, `pnpm rebuild @confluentinc/kafka-javascript @prisma/engines` runs the scripts the earlier installs skipped.

**`init --agent-profile regulated` and the sandbox guide now say that the `permissions.allow` rules of the project apply only in a workspace trusted on the machine.** A headless `claude -p` run in a workspace never trusted (a fresh clone in CI, a scripted agent run) ignores the `allow` entries of `.claude/settings.json` and prints `Ignoring N permissions.allow entries` on stderr, while `deny` and `ask` still apply; this was checked on Claude Code 2.1.311. The notes of `init` and `docs/guides/agent-sandbox.md` give the two ways to trust a workspace (open it once interactively, or `projects["<root>"].hasTrustDialogAccepted` in `~/.claude.json` of the account that runs it) and say that a git worktree uses the trust of its main checkout (Claude Code docs; not probed). `doctor` does not report the trust: it would have to open `~/.claude.json`, which also holds account data.

**A worker is no longer locked out because `verify-slice` regenerated the derived files.** `verify-slice` runs `regenerate` in the worktree of a worker, which rewrites the derived files outside its context (`clients/`, `docs/behaviour/`, `docs/context-map.md`, `openapi/`, `docs/integration/`). When the worker had run inline code in the same stretch (for example `verify-slice --json | node -e ...`), the guard read those files as its own writes outside the scope and refused every Bash and Edit call until the conductor restored them. The guard now leaves what `regenerate` rewrites out of the files it watches after inline code; any other file outside the scope still stops the worker. Workers still commit their derived files with the slice, as `parallel-work` says, and `merge-trunk` still takes the trunk's side and regenerates.

**The spec that `generate aggregate --event-sourced` writes uses the builder it is generated with, so the deadcode gate of the project stays green on the trunk.** The builder (`test/builders/<aggregate>.builder.ts`) was written with no importer: the generated spec built its aggregate through `create` and `givenEvents`, so `npm run deadcode` (knip) reported `Unused files` on the builder until a later row first used it. The spec now has a test that loads the aggregate through its builder (state of its birth, no event recorded), the way the state-stored spec already did. The state-stored aggregate needed no change: its spec built every case through its builder.

To move: nothing for a project already generated. Re-running the generator on a new aggregate writes the spec with the builder.

## 0.95.0

**The bare project of a wide stack passes its lint.** With `--audit on` and a tenancy, `src/platform/event-sourcing/create-event-sourcing.ts` imported `ExecutionScope` without using it, an error of `@typescript-eslint/no-unused-vars`; it is imported only where it is used, without the audit. On a composition by hand (manual or Nest DI), `composeApplication` grew a line with each option, and with audit, Sentry, presentation, Nest routes, files over HTTP, an external broker, rate limiting and Redis it reached 31 lines, over the limit of `clean/function-size`: the boundary of the HTTP server is now built by a function of its own, `boundaryOf`, placed under it. To move: a project whose lint reports either finding drops the import, or moves the `httpBoundary({...})` literal of `composeApplication` into a function `boundaryOf(platform, options, presentation)` placed under it.

**`generate context` writes the three cells of each glossary row and the sentence of its classification.** `--term "<Term>=<meaning>|<not to be confused with>"` fills the "Not to be confused with" cell, on every generator that takes `--term`; a pipe is the one character a cell of the table cannot hold, so it never clashes with a meaning, and a second one is refused. `generate context --reason "<one sentence>"` writes the line under `## Classification` in place of its `TODO(domain)`. The `bootstrap` skill passes both, so the draft `docs/architecture/glossary.md` is deleted without losing a cell.

**Under a tenancy, the identity preset declares its context the control plane of the tenants instead of writing seven suppressions, and a fresh project prints the passing line its `AGENTS.md` names.** `generate context identity --preset identity` with `--tenancy shared-table` wrote a `ddd-ts-kit-disable-next-line tenancy/scoped-statement` in each of the seven adapters of the context, and `check` printed `0 errors, 0 warnings, 7 suppressions` where the guide of the project gives `0 suppressions` as the line of a pass. A context now says where it stands against the tenancy of the project: `"tenancy": "control-plane"` under `contexts.<name>` of `ddd-ts-kit.config.json`, for a context that decides who belongs to which tenant and whose tables belong to none. `tenancy/scoped-statement` does not judge its adapters, `generate repository` confines none of its repositories (unless `--tenant-scoped` is passed), `governance/recorded-deviation` asks for the entry `contexts.<name>.tenancy` of `deviations` with its decision record, and `config/valid` reports another value. The preset writes the key, the entry and its record `docs/adr/NNNN-<context>-is-the-control-plane-of-the-tenants.md`, and its adapters carry no suppression on Drizzle, Knex and Prisma (it is not written for TypeORM). The `persistence` skill says to declare such a context rather than suppress its statements.

To move, optional since the suppressions keep passing: in a project that ran the preset under a tenancy, add `"tenancy": "control-plane"` to the entry of the identity context under `contexts`, add `{ "what": "contexts.identity.tenancy", "adr": "0001", "reason": "The identity context is the control plane of the tenants: it decides who belongs to which, and its rows belong to none of them." }` to `deviations` (the number of the record the preset wrote), then remove the seven `ddd-ts-kit-disable-next-line tenancy/scoped-statement` lines of `src/contexts/identity/infrastructure/persistence/`. `check` then prints `0 suppressions`.

**`init` no longer stops midway when a sandbox protects a path: it writes every other file and gives the command to finish.** Under the sandbox of Claude Code, which the regulated profile turns on, the agent cannot write `.claude/settings.json` nor `.claude/hooks/`, and `init` stopped with `EEXIST` after part of its files, leaving a project that could not be verified. It now leaves out each file it cannot write, lists it under `unwritable` (and in `skipped`) of its report, a dry run included, and ends with a note that gives the same `init` to run from a terminal outside the sandbox: it writes the missing files and keeps the ones written. It exits with the new code 3, so that a script or an agent never reads a half-written project as done. A file the sandbox masks with a device is reported as unwritable, no longer as an existing file to keep. Every command that writes files (`generate`, `docs`, `sdk`, the moves) reports a protected path the same way and exits 3, and then deletes nothing, so that a move whose target is protected loses no file. The `bootstrap` skill hands the real `init` and `npm run hooks:install` to the owner in a sandboxed session: the agent runs the dry run and shows the command, the owner runs `init`, the agent resumes at `npm install`, and the owner installs the git hooks before the first commit.

**`generate --help` shows `[--module <module>]` on every kind that takes it, and the other kinds refuse `--module`.** In a context divided into modules of its model, the generator refuses a file of a layer written without `--module`, yet no kind showed the flag in its usage: an agent that read `generate --help --json` left it out. The usage line of the 31 kinds that write the files the modules divide (the model, the use cases, their routes, ports, adapters, gateways, policies, events, jobs and projections) now ends with `[--module <module>]`, `generate --help --json` gives `writesInModules` for each kind, and the note of `--module` says that a context with modules requires it. A kind that writes only what the context keeps aside or what lies outside the contexts (`builder`, `test-world`, `route-group`, `guard`, `schema`, `e2e`, `service`, `module`, `context`, `acceptance`, `worker`, `adr`) refuses `--module` instead of ignoring it: `generate service servicing --module ledger` was accepted with no effect, and `generate guard ... --module` wrote the spec of a guard kept at the level of the context into the module. The plan-slices and scaffold skills say which commands carry it.

To move: drop `--module` from a command of one of those twelve kinds, in a plan or a script.

**Under the sandbox of Claude Code, `docs:generate` and `acceptance --lock` write their files again, and the regulated profile lets the agent install the stack `init` chose.** The sandbox turns an `Edit` deny rule into a path no shell command writes, so the deny rules `init` wrote on the generated contracts and the lock of an acceptance (`Edit(./openapi/**)`, `Edit(./docs/integration/asyncapi.*)`, `Edit(./docs/integration/event-catalog.md)`, `Edit(./test/acceptance/*.acceptance.lock.json)`) made their own generators fail with `EROFS`. They are `ask` rules now, which keep the Edit tool off the files without reaching the sandbox; the guard of the plugin still refuses a hand edit of them, and now of the forms of `openapi/forms/` too. `init --agent-profile regulated` derives the sandbox from the stack: `sandbox.filesystem.allowWrite` holds the cache of the package manager (`~/.npm`, or the store and the cache of pnpm) and `~/.cache/prisma` under `--orm prisma`, and `sandbox.network.allowedDomains` gains `binaries.prisma.sh` under Prisma and `github.com` and `release-assets.githubusercontent.com` under `--broker kafka`, where the prebuilt binary of the Kafka client comes from. A list the project already holds gains the entries it lacks, and `doctor` names them. The notes of `init` say that the owner runs the first install outside the agent (a path missing when a session starts stays read-only for that session), that the Kafka client built from sources needs more than the sandbox allows, and that a sandbox the managed settings require ignores these entries of the project file, which then go into the managed settings. `docs/guides/agent-sandbox.md` says the same.

To move: run `npx ddd-ts-kit init` again. It takes the four deny rules out of `permissions.deny` and asks for them instead, and under the regulated profile it adds the paths and the hosts of the stack to the sandbox block. Then run the first install yourself, outside the agent.

**The guard no longer refuses `cd <worktree> && git add <verdict> && git commit`, nor `sed -n` on a verdict.** A command that names the lock of an acceptance or a verdict of the `acceptance-judge` agent was refused as soon as one of its programs was not a reader, so a chain that started with `cd` could not version a verdict, and `sed -n 1,30p` could not read one. `cd`, `pushd`, `popd`, `pwd`, `true` and `test` now touch nothing, and `sed` without `-i` (nor a script that writes with `w`, `W` or `e`), `awk` whose program writes nothing (no `>`, pipe, `system`, `@include` nor script file), `less` without a log file and `jq` read. A redirection to a file is still a write. The rules of a worker now follow `pushd` and `popd` as they follow `cd`, to judge where its commands write.

**Under Jest, `pending(...)` of `@ddd-ts-kit/testing/e2e` reads a failed assertion of `node:assert` as an assertion.** Jest runs a spec in a vm context, and `node:assert`, a core module, throws its `AssertionError` from the outer realm: it is not an instance of the `Error` the kit sees there, so `pending` stopped before it read its name, and a scenario waiting for its route, failing on `expectStatus` as expected, was reported as a broken scenario (`The scenario stops on AssertionError [ERR_ASSERTION]: ..., not on an assertion`). `pending` and `eventually` now read a failure by its shape (a string `name` and `message`), never by `instanceof Error`, and `expectRefusal` and `thenError` name the class of an error of another realm instead of printing it whole. A cycle of causes no longer makes `pending` loop.

**`ddd-ts-kit check` reads the source root as git sees it: an ignored folder or a dot-directory in a context is no longer reported by `tree/closed`.** The Claude Code sandbox leaves `.claude/.cc-writes/` in a folder where a command ran, and a context that held it failed `tree/closed` (and with it `check:arch` and `verify`) with a fix that offered to declare `.claude` as a module. The walk of the source root now leaves out the entries git ignores and no one tracks (a `.gitignore`, `.git/info/exclude`, the global excludes file of the machine), listed by one `git ls-files` call, and every dot-directory under the contexts directory. A tracked file is read even when an ignore pattern names it. Outside a git repository, or when the project sits in a folder its enclosing repository ignores, every entry is read as before, the dot-directories of the contexts left out. `tree/documented-paths` no longer reports a path of `docs/architecture` that goes through a dot-directory of a context either. What git ignores under the source root is no longer read by any rule of `check`, so a source the project keeps out of git is not judged either.

**`generate domain-event` on an event-sourced aggregate adds only what the aggregate and its codec lack.** Run on the birth event that `generate aggregate --event-sourced --birth <Event>` already wrote, it imported the event a second time and declared a second applier, and the aggregate no longer compiled; a second run on a later event did the same. Each piece (the member of the union of events, the entry of `appliers()`, the apply method, the import, the data type and the entry of the codec) is now added only when it is absent, in a context and in a module alike, so a command run twice leaves both files as they are.

**`todo` reads the markers of every kind of file, the Prisma schema included, and `verify-slice` stages the schema and the behaviour pages the generator wrote for the slice.** `ddd-ts-kit todo <context>` read only the TypeScript and Markdown files of the context: the `TODO(domain)` that `generate repository` leaves in `prisma/schema.prisma` (the columns of the new model) went unnoticed, and the row was committed with it. `todo` now reads the schema of Prisma, every file of `prisma/schema/`, a marker of `prisma/schema/<context>.prisma` under that context and another under the context whose database schema holds its model (`todo <context>` lists it), and, for the whole project, the migrations (`migrations/`, `prisma/migrations/`), the pages under `docs/` and the configuration at the root (`docker-compose.yml`, the config files of the ORMs, `ddd-ts-kit.config.json`), not the lockfiles. The other ORMs already wrote that marker in the tables file of the context, which `todo` read. `status`, `story-check` and the state of a worker count the same markers. `verify-slice` listed `prisma/schema.prisma` and `docs/behaviour/*` as left out, for a person to decide about, while the generator and `regenerate` had written them for the slice. It now stages the pages of `docs/behaviour/` (the page of the context, the application and the index, but not the page of another context), and the main Prisma file `prisma/schema/schema.prisma` when its one change since `HEAD` is the database schema of the context joining the datasource (the models are in `prisma/schema/<context>.prisma`, staged with the context), or the schema index of the platform (`<platformDir>/database/schema.ts`, for Drizzle, Knex and TypeORM) when every line changed there is the import of the tables file of the context. Any other change in the same file keeps it left out. The working migration of a Prisma worker (`prisma/migrations/<number>_working_<what>/migration.sql`) is staged like those of the other ORMs.

**A folder whose name starts with a dot under the contexts directory is never a context, nor a module.** The Claude Code sandbox leaves `.claude/.cc-writes` in a folder where a command wrote, and `ddd-ts-kit docs` wrote `docs/behaviour/.claude.md` for it, `list`, `status` and the other commands that walk the contexts read it as an undeclared context, and the ESLint plugin located its files in a context named `.claude`. The listing of the directories of a workspace now leaves out every name that starts with a dot, which covers the contexts and the modules of a context for all commands, and the location of a file by its path (CLI and ESLint plugin) no longer reads a dot folder as a context. `check` already left such a folder out of its walk.

**`merge-trunk --abort` works when the regeneration rewrote a file the merge had staged.** `merge-trunk --continue` now stages again the derived files (and the migrations, decision records, lockfile) its steps rewrite, so a `CONTEXT.md` the trunk changed is no longer left staged then modified, which made `git merge --abort` and `git reset --merge` fail with `Entry '...' not uptodate`. `--abort` also restores, and names, such a file when it was modified after staging; if any other tracked file was changed by hand, it refuses (exit 2) and says which, and discards nothing.

**`generate command --aggregate --local-only` names the repository to generate first, and plan-slices plans it.** A worker that runs a command on an aggregate with no repository is refused under `--local-only`, because the command would create the repository and write shared files (the schema index, the grants). The refusal listed those files and never said the cause. It now adds the exact command for the trunk, `ddd-ts-kit generate repository <context> <Aggregate>`, with no flag: it reads the aggregate and writes the event store adapter, with no table, when the aggregate is event-sourced. `generate aggregate` does not write the repository, by design: the repository is a row of the skeleton. The plan-slices and parallel-work skills now say that every aggregate a command row names has a skeleton row generating its repository (and `--event-sourced` on the aggregate when it is), which the command rows depend on.

**A name that says a term of the glossary passes the technical-word checks: `ScoringModel` once `Scoring model` is a row of CONTEXT.md.** The generator and `language/no-technical-name` refused every name carrying `Model`, `Data`, `Manager` and the other technical words, even when the business itself names the concept so: the scoring model of credit risk, a regulated object with its own validation and versioning, or the copy of data of the GDPR right of access. The team had to rename it to please the linter, and the code drifted from the words of the examiner. A technical word now passes when the words of the name around it say a whole term of the `## Ubiquitous language` table of the context, inflected or not: `Scoring model` holds `ScoringModel`, `ScoringModels` and `ScoringModelVersioned`, `Copy of data` holds `CopyOfData`, and `PricingModel` or `InvoiceData` are still refused. The generator and the checker judge the name with the same function. The refusal says how: use the business word, or, when the business does say it, define the term in CONTEXT.md, in the same command with `--term "Scoring model=<meaning>"`. A concept name ending with `Data` or `Info` is now refused by that one check, with its message, instead of the earlier "names a technical bucket"; the name of a port, a gateway, a policy, a route or a projection keeps the bucket check on its last word, which a term of the glossary lifts the same way. The clean-code and glossary skills say when to add such a row: when a domain expert uses the term, never to silence the rule.

**`generate adapter <context> <Port> --kind simulated` writes an adapter that answers in memory, for an environment whose outside system is simulated.** A sandbox, a demo or an environment kept for examiners had no supported way to run a port without its provider: the remote adapter threw "has no transport yet", and the fake of `test/fakes/` is test code that production code may not import. The new kind writes `infrastructure/external/simulated-<port>.adapter.ts` and its spec: a class of production code that answers as the outside system would, from records it keeps, through the translator of `infrastructure/anti-corruption/` when the system has one. It is bound to the port like the remote adapter, kind `external`, with no policy of its own (`--decorators` is refused): `@Adapter(<Port>, { kind: 'external' })` in the declared style, `builder.bind(<Port>).toClass(Simulated<Port>).as('external')` in an explicit module on tsyringe, a note that says what to instantiate where the context is wired by hand (manual, Nest). A port keeps one adapter: in the declared style a remote adapter is refused while a simulated one is declared, and the other way round, and the refusal says which file to remove. The import graph still refuses a fake of the tests imported by production code (`not-to-test`).

To move: a port whose remote adapter only throws while its provider is simulated: delete that adapter and its spec (and its binding in an explicit module), then run `npx ddd-ts-kit generate adapter <context> <Port> --kind simulated` and answer its operations the way the outside system would, as its fake does in the tests.

**`generate value-object`, `error` and `domain-error` write in the shared kernel, and its terms have a glossary the checks read.** `generate value-object shared-kernel Money --term "Money=<meaning>"` writes `src/shared-kernel/money.vo.ts` and its spec beside it, at the root of `sharedKernelDir`, as the tree lays the shared kernel out, and starts `src/shared-kernel/CONTEXT.md`, the glossary of the shared kernel, with the term. `generate error shared-kernel InvalidMoney forCents` writes the refusal of such a value at the same root, its code in `shared-kernel.codes.ts` (`SharedKernelCodes`) under `"stack.refusals": "named"`; `domain-error shared-kernel` does it under `classes`, and now takes `--term` as the other kinds do. `language/glossary-term` names the value objects (`*.vo.ts`) and, under `named` or `factories`, the refusals (`*.error.ts`) of the shared kernel after that glossary, and `errors/known-code` counts the codes the shared kernel lists. Any other kind given `shared-kernel` is refused with what the shared kernel holds and the contexts to use instead, where it said `Unknown context "shared-kernel"`. The three kinds now declare a shared write (`generate --help --json`): `--local-only` refuses them in the shared kernel, and a worker runs them in its own context. The guard refuses a new `*.vo.ts` or `*.error.ts` of the shared kernel written by hand, with the command that generates it.

To move: a project whose shared kernel holds a value object or, under `named` or `factories`, a refusal is now judged by `language/glossary-term`: write `src/shared-kernel/CONTEXT.md` with a `## Ubiquitous language` table that defines their words, or run the next `generate value-object shared-kernel ... --term` that creates it.

**On Prisma, each bounded context keeps its models in a file of its own, `prisma/schema/<context>.prisma`, which its worker changes with the mapper on its own branch.** A worker of `parallel-work` that added a state field to an aggregate needed a column, but `prisma/schema.prisma` held the models of every context and the guard refused it to the worker as a shared file: the conductor wrote the column on the trunk, where the mapper of the context had not changed, and the trunk failed to typecheck until the column was reverted. Drizzle, Knex and TypeORM already kept the tables of a context in its own `infrastructure/persistence/`; Prisma now does the same with its multi-file schema. `init --orm prisma` writes `prisma/schema/schema.prisma` (the generator of the client, the datasource and the tables of the platform: outbox, background jobs, process instances, event store, audit trail) and `prisma.config.ts` names the folder (`schema: './prisma/schema'`); `generate repository` writes the model in `prisma/schema/<context>.prisma`, started with the models region of the context, and adds the database schema of the context to the datasource on the first repository of the context only. The guard lets the worker of a context write `prisma/schema/<context>.prisma`, and refuses it the file of another context and `prisma/schema/schema.prisma`; `generate --local-only` treats it as a file of the context, `verify-slice` stages it with the slice (and the main file only when its one change is the context joining the datasource), and `todo <context>` lists its markers; `worker-scope` briefs the worker on Prisma that the models of its context are its own, a stored field changing its column and the mapper in one commit. The identity preset lays its models out in `prisma/schema/identity.prisma`, `privacy/declared-field` and `persistence/no-file-content` read every `.prisma` file of `prisma/schema/`, and `db:client` derives the schema of the tests from the folder (`prisma migrate diff --to-schema prisma/schema`).

To move: in a project on Prisma, `mkdir prisma/schema && git mv prisma/schema.prisma prisma/schema/schema.prisma`; in that file write the `output` of the generator one level up (`"../../generated/prisma"`), and move the models and enums of each context (those whose `@@schema` is the schema of the context) out of the `// ddd-ts-kit:models` region into `prisma/schema/<context>.prisma`, between a `// ddd-ts-kit:models` and a `// /ddd-ts-kit:models` line of their own, then remove the empty region from the main file. In `prisma.config.ts` set `schema: './prisma/schema'`, and in the `db:client` script of `package.json` replace `--to-schema prisma/schema.prisma` by `--to-schema prisma/schema`. Run `npm run db:client`: the tables are the same, so `npm run db:generate` finds no change and no migration is needed.

## 0.94.1

**The glossary step finds the terms of the identity preset in the plugin, and every row of a context with modules passes `--module`.** The `glossary` skill sent an agent to `packages/cli/src/presets/identity-terms.ts`, a file of the repository of the kit: the package ships no source, and before the bootstrap a project has no CLI installed. The terms are now on a page beside the skill, `identity-preset.md`, kept equal to the rows the preset writes by a spec of the CLI. The `plan-slices` skill said that what the modules share stays at the level of the context, and a plan of a context with modules then left `--module` out of its policies, integration events and integration handlers, which the generator refuses there: it now says that every generator command of such a row carries `--module`, and that the generator keeps the shared files (codes, permissions, the schema of the database, route groups, fakes and builders) at the level of the context by itself.

## 0.94.0

**The rules of `@ddd-ts-kit/eslint-plugin` run whole when Oxlint loads the plugin as a JS plugin.** Oxlint hands a rule no type information and a parser that parses nothing. `naming-business-name` threw there, which stopped every rule of the kit on the file (303 of 985 files of a generated application); it now reads the names of the code when the linter offers no parser services, as it already did without a program. `clean-no-commented-out-code`, `language-declared-vocabulary`, `authz-declared` and `ports-implements-never-extends`, which parse a text of their own, reported nothing under Oxlint; they now parse with the parser of typescript-eslint when the run configured none (or only the stand-in of Oxlint). The findings under ESLint do not change. On the copy of the example with every rule of the catalogue broken once, Oxlint reports the 77 injections ESLint reports, each at the same place.

**Under relationships, a permission modelled on an element is no longer held by the operators of the context, and a use case on the context says so.** `generate command` and `generate query` write, next to the `{ type: 'context', id: '<context>' }` resource, a `TODO(domain)` naming the element the permission is checked on (`{ type: '<aggregate>', id: <message>.<aggregate>Id }`), so `ddd-ts-kit todo` and `status` list it until the resource names it; a search keeps the context. The schema written by `init` derives on `context` only the permissions no element derives: the elements go in `elements` of `relationships/relationship-schema.ts`, and a permission derived there leaves the operators of the context, where it used to be granted to all of them whatever the element. The access-control skill and the guide on choosing access control say when the context is the right resource.

`authz/resource-modelled` (an error under relationships, from the first day) reports a requirement whose resource is the context for a permission the relationship schema derives on an element type, and a search whose gate is on the context while its scope asks the same permission derived on the element; it reads the types written in `elements` or in place in `defineSchema`, and reports a schema or a resource it cannot read.

To move: in a project generated earlier, open `relationships/relationship-schema.ts`: move the types of the elements out of `defineSchema` into an `elements` object and derive on `context` only `permissions.all()` minus the ids those elements derive (the template of `init` shows it), then replace each context resource by the element the use case is about. A search whose requirement and scope use the same permission needs two: one on the context, one on the element. Then run `ddd-ts-kit check`: name the element in each reported requirement, give a search two permissions (one on the context to run it, one on the element for the scope), or make the schema readable (an object literal given to `defineSchema`, derived keys as `[<context>Permissions['<permission>'].id]`).

**`generate job` under relationships relates the system actor of the job as `system:<job>`, not `system:system:<job>`.**

The tuple written in `platform/auth/relationships/relate-system-actors.ts` carried the prefix
twice, so the actor of the job (`system:<context>.<job>`) held no right and every run was refused
`FORBIDDEN` before its handler ran.

To move: a job generated before this version has `system:system:` in its line of
`relate-system-actors.ts`: remove one `system:`.

**With the identity preset, a per-tenant job runs for every organisation, including one opened after the process started.**

Until now `init` gave the scheduler the tenants of `TENANTS`, read once when the process
started: an organisation created later (a sign-up, an operator) never got the run of a per-tenant
job (a reminder, a purge, a deadline), with no error and no log. `init` under tenancy now writes
`src/platform/composition/tenant-directory.ts`, the one place the scheduler's `TenantDirectory`
is made; `--preset identity` (and `generate context --preset identity`) replaces it by a
directory that reads the organisations of the identity context from the database at each
occurrence, on Drizzle, Knex and Prisma (the preset refuses TypeORM). A project with tenancy and
no source of tenants keeps `TENANTS`, and the documentation says plainly that a fixed list misses
a tenant created later. The adapter is integration-tested on PostgreSQL, including an
organisation opened after the first read and, on tsyringe, its run of a per-tenant job.

`privacy:erase` and `privacy:export` go through the same directory: with the identity preset they
reach the organisations of the database, not only the tenants of `TENANTS`, and they refuse to
run when the directory lists none.

A per-tenant run reading its own tenant only is now proven end to end on the real tenant-scoped
repository of a generated multi-tenant project, and the generated job spec points to that
pattern where it kept an `it.todo`.

To move: a project with tenancy regenerates its platform; a project that already holds the
identity preset and tenancy replaces `src/platform/composition/tenant-directory.ts` (or, before
this version, the `InMemoryTenantDirectory` bound in `compose-application.ts` or
`lay-foundations.ts`) by a directory over `<Orm>OrganisationTenantDirectory`. `TENANTS` is no
longer read once the organisations are the tenants.

**`scheduling/tenancy-declared` reports a job that does not say whether it runs per tenant or globally.** In a project whose `stack.tenancy` is not `none`, the options of every `@Scheduled(..)` and `builder.job(..)` must carry `tenancy: 'per-tenant'` or `tenancy: 'global'`. A job that leaves it out runs globally, in no tenant, as a system actor that names none, and a tenant-scoped repository refuses it at run time (`NoCurrentTenantError`) while the specs on fakes stay green. An error from the first day, with the fix in the message; what the checker cannot read (options that are not an object literal, a spread, a `tenancy` that is not a literal) is reported, never passed. The jobs `init` registers in the platform (`files.purge-staged`, `privacy.purge-expired`, `audit.archive`) now write `tenancy: 'global'`, which is what they already did by default.

To move: run `ddd-ts-kit check` in a project under tenancy and add `tenancy: 'per-tenant'` to each reported job that reads or writes tenant data (the `TenantDirectory` must be bound so the scheduler can list the tenants), or `tenancy: 'global'` to a job that works across tenants and reaches no tenant-scoped repository.

**The mutation job of a merge request or pull request in a generated project reuses the report of the night.** The night runs Stryker without a base, so it writes `reports/mutation/mutation.json` and no incremental file, and the job of a change that downloaded that report found nothing to reuse: it logged "No incremental result file found" and ran every mutant. The job now copies the json report to `reports/mutation/incremental.json` before it runs, the same object Stryker reads back, and mutates what the change touches only. On the example of the kit this takes the job from 1,133 s to about 140 s.

To move: in a project generated before this version, add one step after the download of the report of the night, in the `mutation-changed` job of `.github/workflows/ci.yml` or the `mutation_changed` job of `.gitlab-ci.yml`: `if [ -f reports/mutation/mutation.json ]; then cp reports/mutation/mutation.json reports/mutation/incremental.json; fi`. Or run `ddd-ts-kit init` in a scratch copy and take the job from there.

## 0.93.0

**The behaviour pages of `ddd-ts-kit docs` no longer open a rule with the row ids and criteria of its title.** A regression spec named `#FIX1 escalates ...` or an acceptance scenario named `#US1.04 AC1 a member declares ...` is written in `docs/behaviour/` as `escalates ...` and `a member declares ...`, read with the patterns `acceptance` uses for rows and criteria; the rest of the title is kept as it is.

To move: run `ddd-ts-kit docs` once to rewrite the pages.

**`todo` and `status` no longer count an `it.todo` in `test/architecture/extractable.spec.ts`.** The spec kept one in the branch for a project with no context, which never runs once a context exists, so a gate that wants nothing left had to explain it away. The branch is now a passing case, `has no context to wire alone yet`, in the three variants of the template (tsyringe, declared, manual); Jest still gets no table without rows.

To move: a project already generated keeps its `it.todo` until the spec is regenerated, or replace that line by `it('has no context to wire alone yet', () => expect(contexts).toHaveLength(0));`.

**`measures` reads a history of any size and finds the merge that closes a story, whatever its subject.** `runGit` no longer stops at the 1 MB of output `spawnSync` allows by default (a git that cannot answer is now an error that says so, not an empty answer that made every story read "not committed"), and `branchCommits` asks the files only of `docs/architecture` and `test/acceptance`, so a store versioned once in the history does not weigh on it. The lead time ends at the close of the story: the first commit of the first-parent history that contains the last commit of the story, whether a merge commit with any subject or a squash; the merge of the trunk into the story branch (`merge-trunk`) is never taken for it, and a story with no report is not closed.

**`status` no longer repeats the `Next:` line of the plan after the build has moved on.** At step 7 (the build) no skill rewrites that line row by row, so it kept naming the first row after all of them were done. `status` now derives the next step from `docs/architecture/slices.md`: the next row ready on the trunk, or `7 build done: close step 7 in docs/architecture/plan.md (Next: done)` once every row is done. The line of the plan is printed beside it when the two disagree, and `planNext` carries it in `--json` (`next` is the derived one). The `start` skill says that at step 7 the line is derived.

**The `biome.json`, `knip.json` and `.gitignore` of `init` ignore what is not the project.** The Claude Code sandbox leaves empty files in the project (`.mcp.json`, `.claude/launch.json`, `.claude/settings.local.json`, dotfiles), and installs under it may write a pnpm store there: `biome format` failed on the empty JSON files and warned on the broken links of `.pnpm-store/`, and Knip failed loading the empty `.mcp.json`. `biome.json` now reads the git ignore file and skips `.claude` and `.mcp.json`, `knip.json` sets `"mcp": false`, and `.gitignore` lists `.pnpm-store/` with pnpm. The guide on sandboxing agents says which files the sandbox leaves, and the read-only `.git/config.lock` to delete outside it.

To move: in a project written before this change, add `"vcs": { "enabled": true, "clientKind": "git", "useIgnoreFile": true }` and the entries `"!**/.claude"` and `"!.mcp.json"` to `biome.json`, `"mcp": false` to `knip.json`, and `.pnpm-store/` to `.gitignore` with pnpm (or run `init --force`, which rewrites the files).

**`generate service` writes a docker-compose.yml that Docker reads.** The compose service took `"${{service.portVariable}}:3000"` literally, because the templates keep every `${{ ... }}` for the expressions of a GitHub workflow, and `docker compose config` refused it. The port is now `"${PAGING_PORT:-3001}:3000"`: the service listens on the variable of its context, 3001 by default.

To move: a compose file written by an earlier `generate service` holds `${{service.portVariable}}`; replace it with `${<CONTEXT>_PORT:-3001}` (the context in upper snake case).

**A locked regression spec of a fix can be amended by the session, and `acceptance --lock` refuses a spec that fails the formatter or the linter.** The guard used to refuse every write to a locked regression spec, by the session and by sub-agents alike, so the `acceptance-judge` agent never had a new version to rule on and a spec that failed the lint could never be corrected. Now the main session of the fix may write a new version (with the editor tools or a formatter or `eslint --fix` in the shell), a sub-agent still may not; `npx ddd-ts-kit acceptance <code>` reports the change since the lock, and `--lock` takes it only with an `amend` verdict of the judge (a change of layout alone needs none, the fingerprint ignores white space). `acceptance <code> --lock` also runs the formatter (the `format` script, in check mode) and the linter (the `lint` script) of the project on the files it locks, the regression specs of a fix or the acceptance spec of a story, and refuses to lock while they fail, naming the file and what the tool reports. A project without those scripts or tools is locked as before. The `fix`, `story` and `testing` skills say to format and lint the spec before locking, and what the session does when a locked spec turns out wrong.

**`generate job` writes a job that runs once per tenant in a project with tenancy, and `init` gives the scheduler the tenants.** A job without `tenancy` is global: it runs in no tenant, its command carries a system actor that names none, and a tenant-scoped repository threw `NoCurrentTenantError` on every real run, while the generated spec (fakes, a recorded command) stayed green. Under `stack.tenancy`, `generate job` now writes `tenancy: 'per-tenant'` (`--global` writes `tenancy: 'global'` for work across tenants, refused in a project without tenancy), says which it wrote, and its spec runs the occurrence for two tenants. `init` reads `TENANTS` (comma separated tenant ids, validated at start) into `config.tenants`, passes it as `tenants` to `composeApplication` and binds an `InMemoryTenantDirectory` on the scheduler, so a hand-written `tenancy: 'per-tenant'` no longer throws `InvalidJobScheduleError` at boot. `src/main.ts`, the worker and the services pass `tenants: config.tenants`. On tsyringe, `compose-application.ts` was at the size limit of the checker: `ContextSelection` now lives in `composition/context-selection.ts` and, with an HTTP framework, `routesOf` in `composition/routes-of.ts`.

To move: in a project under tenancy, add `tenancy: 'per-tenant'` to each `@Scheduled` (or the `tenancy` key of `platform.jobs.register` on a hand-wired platform) whose use case reads a tenant-scoped repository, list the tenants in `TENANTS` of the environment, and run `ddd-ts-kit init --force` to receive `config.tenants`, the `tenants` option and the binding (or add them by hand: `tenants: new InMemoryTenantDirectory(options.tenants ?? [])` in `kernelModule`, `tenants: config.tenants` in the entry points).

**`generate service` takes the context out of the application of `src/main.ts` and the worker.** The entry point of the service composed the context, but `everyContext` still listed it and `src/main.ts` composed `everyContext`, so the API and the service both subscribed its durable consumers, drove its process store and scheduled its jobs. The root now exports `everyContext` (the full list: the tools, the generated contracts, the end-to-end tests) and `hostedContexts` (every context but those run as services, read from the `extracted` regions `generate service` fills with the module and the routes of the context); `src/main.ts` and the worker compose `hostedContexts`, and `jobSettings(env)` leaves out the jobs of the extracted contexts. `generate service` also writes `test/architecture/hosting.spec.ts`, which composes both roots and fails when a module, a consumer, a process or a job of a service is registered in the whole application, when a consumer is registered twice, or when the entry point of a service does not leave the jobs of the platform to the whole application.

To move: run `ddd-ts-kit init --force` (the new root, `main.ts`, the worker), pass `hostedContexts` as the third argument of `composeApplication` in `src/main.ts` and `src/apps/worker/main.ts`, and for each context already run as a service add its module (its name on tsyringe, its `<context>Module` on a hand-wired platform) and its routes to the `extracted` regions of `compose-application.ts`, its name to the `extracted` region of `src/platform/jobs/job-settings.ts`; copy `test/architecture/hosting.spec.ts` from a fresh project, whose `extracted` region lists the services.

**A service no longer runs the jobs of the platform, and the processes of one deployment share the namespace of their Redis keys.** `composeApplication` always added the audit and privacy modules, so a service written by `generate service` scheduled `audit.archive` and `privacy.purge-expired` (and `files.purge-staged`) with the defaults of the kernel, `enabled: true`, since `jobSettings(env, '<context>')` kept only `<context>.*`: `JOB_AUDIT_ARCHIVE_ENABLED=false` did not reach it, and an archive that removes entries from the database ran onto the disk of the service. The platform jobs now belong to the whole application: `ApplicationOptions.platformJobs` (default `true`) is `false` in the entry point of a service, and `auditModule`, `privacyModule` and `filesModule` (or `registerPlatformJobs` on a hand-wired platform) register their job only when it is on. The lock, the cache, the rate limiter, the relay signal and the Redis job store took `OTEL_SERVICE_NAME`, which a deployment sets per container, so the API and a service held different locks and ran the same occurrence on one database: they now take `DEPLOYMENT_NAME` (`config.deploymentName`, the project name when left out), while `OTEL_SERVICE_NAME` keeps naming the container in the traces. `test/architecture/hosting.spec.ts` composes the root of a service and fails when it registers a job of the platform or of another context.

To move: set the same `DEPLOYMENT_NAME` in every container of a deployment (the cache, the lock and the job store keep their old keys only if it equals the old `OTEL_SERVICE_NAME` of the API); in each `src/apps/<context>/main.ts` add `platformJobs: false` beside `jobs`; run `ddd-ts-kit init --force` for the modules and the configuration, and `openRedis(config)` now reads `config.deploymentName`.

## 0.92.0

**What a method of a Nest controller takes is its signature too: `@Body() body: IssueInvoiceBody` is read into the generated `<context>.controllers.ts`, and `@KitRoute` no longer gives `request`.**
`withAnswers` of `@ddd-ts-kit/http/nest` becomes `withSignatures(controller, { method: { params,
query, headers, body, answer } })`: the DTO class of each part of the request a parameter takes
whole, as `ddd-ts-kit` reads it from the source, and the answer. The bridge validates each part by
that class, so a route no longer depends on `emitDecoratorMetadata`, which tsx and esbuild do not
write: `npm run dev` serves the same validation as the build. A generated Nest controller no longer
builds `paramsSchema` nor `bodySchema`, and its `@KitRoute` holds the refusal codes alone.
`nest/controllers-current` also reports a part taken whole by a type the kit cannot read (an inline
type, an interface, a `Record`) that `request` of `@KitRoute` does not give.

To move: replace `withAnswers(Controller, { method: X })` by `withSignatures(Controller, { method:
{ answer: X } })` where it was written by hand; a project on `--routes nest` runs `npx ddd-ts-kit
docs`, then drops `request` and the schemas it built from its generated controllers.

**Under `"stack.routes": "nest"`, every route generator writes the Nest form: a search, an upload, a form and a representation.**
`generate route` writes a search as a Nest controller, its page given in `@KitRoute` (`request:
{ query }`, `response.body: pageSchemaOf(line)`), where it used to refuse. `generate file-upload`
writes a Nest controller whose method takes `@Upload() file: IncomingFile`, the new parameter
decorator of `@ddd-ts-kit/http/nest`: the kit streams the file and checks it against the `upload`
of `@KitRoute`, which now takes `upload` and `form` as `@Controller` of the kit does; a method that
takes `@Upload()` with no `upload` declared is refused when the routes are built. `generate form`
and `generate representation` write their options at the top of `@KitRoute`, the form typed by the
body class. `nest/no-parallel-pipeline` points `@UploadedFile()` and `ParseFilePipe` at `@Upload()`.
`nest/controllers-current` reads `request: { query }` written short.

**The identity preset is written for Nest controllers too: `init --preset identity --http nest --routes nest`.**
Under `"stack.routes": "nest"`, its twelve routes are Nest controllers built by Nest with the buses it
injects: their parts and their answers read from their signatures into the generated
`identity.controllers.ts`, their summaries, descriptions and refusal codes in `@KitRoute`, the shared
invitation token documented once as before. The module of the context lists those controllers, and
its spec mounts them through the pipeline of the kit, as the spec of each controller does. A
project on `--routes controllers` gets the controllers of the kit as before.

**A Nest project validates with class-validator and writes its routes as Nest controllers, by default.**
`init --http nest` now records `"validation": "class-validator"`, as Nest validates, and
`"routes": "nest"`: `generate route`, `file-upload`, `form` and `representation` write Nest
controllers built by Nest and served by the kit, their parts and answers read from their
signatures. `--validation zod` (or another library) keeps the controllers of the kit, and
`--routes controllers` asks for them on class-validator too. `describe`, `generate e2e` and every
reading of the routes of a context now read the route methods of Nest controllers, and the
generated list of a context holds the Nest controllers of its modules, which it left out.

To move: nothing for a recorded project, which keeps the stack its config says, `init --force`
included. A new Nest project that wants the controllers of the kit passes `--routes controllers`.

**A strategy of Passport authenticates the calls of the kit: `passportPrincipal` of `@ddd-ts-kit/auth/passport`.**
`passportPrincipal(strategy, { actorOf })` runs a strategy of Passport on each request, as
`passport.authenticate` does, and answers the session `resolvePrincipal` hands the pipeline: the
guards of the routes and the permissions of the use cases decide as with any authenticator, on
every door. A strategy of `passport-jwt` or a class of `@nestjs/passport` (given lazily, once Nest
has built it) works as it is; `actorOf` reads the user its verify callback or its `validate`
answered. It fails closed: a credential the strategy fails is a 401, an error, a redirect (a
sign-in flow) or a strategy silent past `timeoutMs` refuses the request, and only a request
without credential, or one the strategy passes, goes on anonymous. The entry imports nothing of
Passport. `nest/no-parallel-pipeline` now points `@nestjs/passport` in a context at it.

**On Drizzle, Prisma and TypeORM, `npm run db:generate` makes the audit trail append-only in the migration that creates it: no statement to paste by hand any more.**

The tools of these ORM write no trigger, so a project with `--audit on` had a `TODO(platform)` asking to copy the statements `npm run db:audit-guard` prints into a migration of its own. `ddd-ts-kit drizzle-generate` now adds them to the migration that creates `audit_entries`, once, and two commands do the same around the tool of the other ORM: `ddd-ts-kit prisma-generate --name <what-it-does>` (`prisma migrate dev --create-only`) and `ddd-ts-kit typeorm-generate <folder>/<what-it-does>` (`typeorm migration:generate` on the compiled data source). A project whose migrations hold the guard already, or without an audit trail, gets the tool of its ORM as before.

Generating and applying a first migration on a real PostgreSQL, which no test did before, found three more things, fixed here: on Drizzle, the platform schemas (`messaging`, `audit`, `event_store`) were never created, so a first migration failed on a new database without a word from drizzle-kit (they are now exported with `pgSchema`); on TypeORM, the migrations were never compiled into the `dist/migrations` the data source reads, so `db:migrate` answered `No migrations are pending` (`tsconfig.json` includes `migrations`, `typeorm-generate` imports its types as types and formats the file, ESLint leaves the migrations a tool writes alone), and TypeORM writes no `CREATE SCHEMA`, which `typeorm-generate` adds at the start of `up`; and the `CREATE SCHEMA` drizzle-kit writes is made `IF NOT EXISTS`, so that a migration applies to a database that has the schema already. A job of the night and of the release now generates, guards and applies the first migration of each of the three ORM on a real PostgreSQL, every gate of the project then run.

To move:

- **A TypeORM project generated before: `npm run db:migrate` never applied any migration.** It answered `No migrations are pending`, since nothing compiled `migrations/` into `dist/migrations`; a database that only `db:migrate` built has none of the tables. Run `init --force` (it writes `tsconfig.json` with `migrations` in `include`, `eslint.config.mjs` that leaves `migrations/**` to the tool, and `db:generate` through `ddd-ts-kit typeorm-generate`); then, in each migration written before, make the import `import type { MigrationInterface, QueryRunner } from 'typeorm';`, add `await queryRunner.query('CREATE SCHEMA IF NOT EXISTS "<schema>"');` at the start of `up` for each schema its tables use (`messaging`, `audit`, the schema of each context), and with an audit trail the statements `npm run db:audit-guard` prints after the creation of `audit_entries`; `npm run build && npm run db:migrate` then applies them. A database built by `synchronize` or by hand is to compare with the migrations before migrating it.
- **A Drizzle project generated before: a first migration failed on a new database** (`messaging`, `audit` and `event_store` never created). Run `init --force`, or add to `schema.ts` `export const messaging = pgSchema(MESSAGING_SCHEMA);` and the same for `AUDIT_SCHEMA` and `EVENT_STORE_SCHEMA`, then `npm run db:generate add-platform-schemas`: `drizzle-generate` now writes every `CREATE SCHEMA` as `CREATE SCHEMA IF NOT EXISTS`, so this migration also applies to a database whose schemas were created by hand; with an audit trail and no guard yet, paste what `npm run db:audit-guard` prints into a custom migration (`npm run db:generate -- audit-guard --custom`).
- **A Prisma project generated before:** set `db:generate` to `ddd-ts-kit prisma-generate --name` (`init --force` writes it); with an audit trail and no guard yet, `npm run db:generate audit-guard` writes an empty migration to paste what `npm run db:audit-guard` prints into.
- A migration that already holds the guard by hand is recognised and left alone by the three commands.

**`init --authn passport` verifies the bearer tokens with a strategy of Passport, and the identity preset runs on it.**
The platform gets `bearer-strategy.ts`, a strategy of `passport-jwt` on the key set the issuer
publishes (`jwks-rsa`, `AUTH_JWKS_URI`), its issuer and its audience, and `actor-of-token.ts`,
which reads the payload with `actorOfClaims`; `create-authenticator.ts` puts them behind the
`Authenticator` port with `passportAuthenticator`, new in `@ddd-ts-kit/auth/passport`, so that the
HTTP boundary, the procedures and the end-to-end tests (credentials signed for the strategy)
authenticate through it. `actorOfClaims`, the reading of claims of `JwtAuthenticator`, is now
exported by `@ddd-ts-kit/auth` without `jose`. The identity preset accepts `--authn passport`.
The option verifies bearer tokens, as `--authn jwt`, with the strategy in the code of the project:
a strategy that reads a cookie or a session is wired by hand with `passportPrincipal`.

**A controller answers response headers.** `response` of `@Controller` (and of `@KitRoute` on a Nest controller) takes `headers`, a map of the header name to what it holds: the contract lists them under `responses.<status>.headers`, and `handle` returns `{ body, headers }` (`{ headers }` with no body), typed from the declaration so a declared header left out does not compile. Express, Fastify, Hono and Nest write them. A response that declares none keeps returning the body alone. A `Location` on a `201`, an `ETag`, a `Content-Disposition` on an export or a `Retry-After` on a `202` no longer need a function route.

**The guard lets `generate module` through on the trunk, and the skills name modules, the authorization model and the preset's glossary.**
`generate module` writes the config and the `CONTEXT.md` of the context, not code, so the guard no longer refuses it on the main checkout
under `"worktrees": "required"`, as it already did for `generate context`. The `bootstrap` skill declares each module of a context
right after its `generate context`, with its `--term`. `plan-slices` gives every row of a context with modules a `--module`, and leaves
`--grant` out on a `rebac` or `abac` project, where the generator refuses it. `glossary` takes the terms of a preset (today `identity`,
`packages/cli/src/presets/identity-terms.ts`) as the draft of a context the preset writes, and adds only the business terms beyond them.

**`ddd-ts-kit acceptance <story> --lock` writes the lock in the layout the formatter of the project prints.**
The lock was written with `JSON.stringify` in two spaces, which the Biome of the project then refused at the commit (the format hook asked for `biome format --write` on every lock and every relock). It is written through the JSON layout the kit uses for its other generated files, the one `biome format` prints at a width of 120, so the format hook passes on it untouched.

To move: nothing; a lock already written is reformatted by the next `acceptance <story> --lock`, or by `biome format --write test/acceptance/*.acceptance.lock.json`.

**The agent denies the secret files of a project by name, and reads `.env.example` again.**
`init` denied `Read(./.env.*)` with the negation `Read(!./.env.example)` to keep the example readable. The sandbox of Claude Code ignores the negation and masks `.env.example` with `/dev/null`, which breaks git in the session. The deny list names `.env`, `.env.local`, `.env.*.local`, `.env.production`, `.env.development` and `.env.test`, and no rule carries a `!`.

To move: a project written before this change keeps the glob and its negation in `.claude/settings.json`; replace them by the six rules above (`init` adds the missing ones and says so, but does not remove the old pair).

**The `biome.json` of a project no longer ignores the worktrees of its own checkout.**
`init` wrote `"!**/.worktrees"` in `files.includes`: inside a worktree under `.worktrees/`, Biome then ignored every file, and `format` of `verify` failed in every story and worker. The entry is `"!.worktrees"`, anchored at the root of the configuration: the main checkout still skips its worktrees, and a worktree formats its own files.

To move: a project written before this change keeps `"!**/.worktrees"` in its `biome.json`; replace it with `"!.worktrees"` (or run `init --force`, which rewrites the file).

**`merge-trunk` and `verify-merge` no longer report as lost the lines the trunk itself removed or replaced.** A line of the branch in a file the branch did not touch since it left the trunk (the file is the same on the branch and at `git merge-base`) cannot be a loss of the merge: what the trunk changed there since the base is the trunk's change. It happened when the branch had taken lines from the trunk with an earlier merge and the base of the new merge was older, which stopped the merge on `the merge lost N line(s)` and taught workers to pass `--accept-lost` blind. A line of a file the branch touched, dropped by the merge, is still reported.

**A controller declares a raw body.** `@Controller({ rawBody: true })` (and `@KitRoute({ rawBody: true })` on a Nest controller) leaves the body unparsed and unvalidated: `handle` reads the bytes in `context.stream` and the headers as they arrived in `context.rawHeaders`, to verify an HMAC signed over them before parsing anything. The contract describes the body as `application/octet-stream`, and `rawBody` is refused with `body`, `upload` or `consumes`. Express, Fastify, Hono and Nest (over Express and over Fastify) serve it; a signed webhook no longer needs a function route outside the closed presentation tree.

To move: a project generated by `init` from now on has it. An existing project adds it by hand: on Express, keep the bytes of a JSON body the parser reads before the routes (`express.json({ verify })` writing `request.rawBody`), and create a Nest application with `rawBody: true`, or a JSON webhook reaches the controller empty.

**The repository contract asks for a change of state: `mutate` is optional, and a `mutate` that changes nothing fails the stale-save case with a message that says so.** The case `refuses to overwrite a change it has not seen` waited for a conflict that never came on an event-sourced adapter when `mutate` changed nothing, because an event store appends nothing for no pending event. The contract now changes the stale copy too before saving it, so a table adapter and an event store both refuse it, and a `mutate` that changes nothing fails with `mutate changed nothing: give the contract a change of state`. Without a `mutate`, the case is registered as pending (`it.todo`) with the reason `give the contract a mutate that records a change of state`, so a freshly generated repository is green and the case shows in `ddd-ts-kit todo`. The fakes and the adapters do not change: a table adapter and an event store may differ on a save without a change, which the contract does not judge.

To move: add a `mutate` that records a change to each contract spec; the case stays pending until then.

**`generate aggregate --event-sourced --birth <Event>` names the birth event after the business.**
The birth event of an event-sourced aggregate was always `<Name>Created`, and the generator refused
until `Created` was a term of the glossary, so an agent defined a word the business never says.
`--birth Triggered` writes `IncidentTriggered` (`incidents.incident.triggered`) for the event class,
its type, the codec of the stored events, the builder and the specs, checked against the glossary
and as a past fact like any event name. `Created` stays the default. `--birth` without
`--event-sourced` is refused. The `scaffold` skill says to pass it with the word of the glossary.

**`generate repository` on an event-sourced aggregate writes the adapter over `EventSourcedRepository`, not a table.**
When the class of the aggregate extends `EventSourcedAggregate`, `generate repository` (and the
first `generate command --aggregate` that needs one) writes `event-store-<name>.repository.ts`,
which delegates to `EventSourcedRepository` of the kernel over the `EventStore` and the
`PersonalDataCipher` the platform binds, with the codec of `<name>-events.mapper.ts` and its
snapshot policy left as a `TODO(domain)`; no table, no row mapper. The fake is that adapter over
the in-memory stores, and the repository contract runs on the fake and on the adapter over
`InMemoryEventStore`, its stale-save case pending until a `mutate` that records an event is added. It is bound where the project
binds its adapters (the declarations, the module of the context, or the hand-written platform).
The event store keeps no tenant, so `--tenant-scoped` changes nothing and the note says who
decides who may load an id; `--personal` is refused, the personal values being sealed in the
events. A project that deleted the table adapter and wrote this one by hand can regenerate it
and compare.

**`@ddd-ts-kit/tracing` runs on the OpenTelemetry JS SDK 3.0.** `@opentelemetry/sdk-node` 0.300 no
longer exports the `resources` and `tracing` namespaces, so `initTracing` imports the resource
from `@opentelemetry/resources` and the samplers and span processors from `@opentelemetry/sdk-trace`,
the package that replaces `@opentelemetry/sdk-trace-base`. The test harness of
`@ddd-ts-kit/tracing/testing` uses its `TracerProvider`, the former `BasicTracerProvider`. The peer
ranges ask for `@opentelemetry/sdk-node` and `@opentelemetry/exporter-trace-otlp-http` 0.300,
`@opentelemetry/auto-instrumentations-node` 0.82, `@opentelemetry/sdk-trace`,
`@opentelemetry/resources` and `@opentelemetry/context-async-hooks` 3.0, and `@opentelemetry/api`
1.10: the former ranges let a fresh install pull 0.300, which the previous `initTracing` could not
start with. `init` writes these versions.

To move: `npm i @opentelemetry/sdk-node@^0.300.0 @opentelemetry/exporter-trace-otlp-http@^0.300.0
@opentelemetry/auto-instrumentations-node@^0.82.0 @opentelemetry/resources@^3.0.0
@opentelemetry/api@^1.10.0`, then `npm uninstall @opentelemetry/sdk-trace-base` and
`npm i -D @opentelemetry/sdk-trace@^3.0.0 @opentelemetry/context-async-hooks@^3.0.0`; an import of
`@opentelemetry/sdk-trace-base` becomes `@opentelemetry/sdk-trace`, `BasicTracerProvider`
becomes `TracerProvider`, and a span processor takes its exporter as an option:
`new SimpleSpanProcessor({ exporter })`.

**RabbitMQ rejects a publication the broker does not confirm in time, as NATS and Kafka do; the Redis Streams bus no longer takes a `scope` of its own.**

`RabbitMqEventBus` gains `publishTimeoutMs` (default 30000): `publish` waited for the confirmation of the broker with no timer, so a broker stalled (a full disk, a reply lost) held the outbox relay forever; it now rejects with `PUBLISH_NOT_CONFIRMED` and the relay retries. `close()` waits as long at most for each answer of the broker (the confirmations in flight, the cancel of the consumers, the close of the channels), so that a broker that stopped answering no longer holds the stop of the application. `RedisStreamsEventBus` loses its `scope` option, which no other bus had: the consumers of the kit (`on` of `@ddd-ts-kit/events`, the consumer of `@ddd-ts-kit/di`) run a handler in the execution context of its event above any bus, and the option ran it in that context a second time when given. Found by the parity check of the brokers (`pipeline/monorepo/families.mjs`).

To move: a bus built with `scope` drops it and wraps its handler with `inEventScope(scope, { consumer }, handler)` of `@ddd-ts-kit/kernel`, which the consumers of the kit already do; nothing generated by `init` passes it.

**`ddd-ts-kit docs --stored-events` reads the codecs of the modules of a context too, and refuses a shape it cannot read instead of recording the hash of nothing.**

A context divided into modules keeps its codecs in `<context>/<module>/infrastructure/persistence/` (where `generate aggregate --module <module> --event-sourced` writes them): `docs --stored-events`, `docs --check` and the unrecorded versions it lists read only `<context>/infrastructure/persistence/`, so nothing of a module was ever recorded. They now read the folder of the context and the one of each module of its model. A codec whose data type is not declared in its file, or declares no member, was recorded as `sha256:e3b0c44298fc1c14`, the hash of empty input, so that the lock vouched for no shape: `docs --stored-events` now stops with a non-zero exit code, names the codec file, the line and the reason, and writes nothing. `docs --check` reports an entry of the lock that holds the hash of nothing (`recorded empty`, and `emptilyRecorded` in `--json`).

To move: a lock that holds `sha256:e3b0c44298fc1c14` records nothing. Declare the fields of the data type in the codec, remove the entry from `stored-events.lock.json` (the version was not stored with a guarantee yet) and run `ddd-ts-kit docs --stored-events`. The placeholder `interface <Event>Data {}` a generator writes has to get its fields before its version is recorded.

**The sandbox guide says what the deny rules of the generated contracts cost an agent session, and what to do.** `Edit(./openapi/**)` and the other deny rules `init` writes for the generated contracts become read-only mounts under the sandbox of Claude Code: a merge of a branch that regenerated them and `docs:generate` in the main checkout fail inside the sandbox. The rules stay (the Edit tool must not touch a generated contract); `docs/guides/agent-sandbox.md` says to do those two gestures outside the sandbox, or to run the session with `--setting-sources local`, the guard of the plugin still refusing a hand edit of a generated file.

**The module of a context on `--di manual` keeps each function short as the context grows: one function per role.** `<context>.module.ts` registered everything in one function, which went past the 100 lines no function may exceed (`clean/function-size`) once a few use cases were scaffolded. It now holds `registerHandlers` (the repositories and readers with the command and query handlers), `registerReactions` (the handlers of events, the publishers of integration events, the integration handlers), `registerJobs`, `declaredUseCases` and `routesOf`, called by the module; the generators insert into the right one (`ddd-ts-kit:handlers`, `reactions`, `jobs`, `authorization` and `routes` regions replace `registrations`).

To move: a module written by an earlier version keeps its `registrations` region and its one function; move the lines by hand into the function of their role if it outgrows the limit.

**`init` writes the error mapper of the platform in one file, `platform/composition/platform-error-mapper.ts`, and the test platform binds it like the platform does.** A route spec through the test application used to see the default mapper (a refusal of the authenticator answered 422 where the running application answered 401) because `platform-test.module.ts` bound no `ErrorMapper`. `platformErrorMapper()` is bound by `platform.module.ts` and by `platform-test.module.ts` on tsyringe, and read by `compose-application.ts` on manual DI and Nest. Nothing is written without HTTP.

To move: a project that maps its own errors in `platform.module.ts` moves the mapping into `platformErrorMapper()` and binds it in `platform-test.module.ts`.

**The event store keeps the tenant of each stream, so an event-sourced aggregate is isolated under shared-table tenancy.** Given the execution scope (`InMemoryEventStore(scope)`, or `scope` in the options of `createKnexEventSourcing`, `createDrizzleEventSourcing`, `createPrismaEventSourcing` and `createTypeOrmEventSourcing`), the store records the tenant of the work at the first append of a stream in a nullable `tenant_id` column of the events, gives it on each `StoredEvent.tenantId`, and refuses a read or an append of a stream of another tenant with an `EventStreamTenantError` (platform staff elevated by `acrossTenants` may read, never append). Work that names no tenant is not scoped, and a store given no scope neither reads nor writes the column. `CatchUpSubscription` and `EventStoreProjectionRebuild` take the same `scope` and apply each event in the tenant of its stream. `eventStoreContract` gains `createTenantStore`, held by the in-memory store and the four ORM. `eventStoreTablesSql`, `eventStoreTables` (Drizzle), `eventStoreEntities` (TypeORM) and the Prisma model carry the column. Under a tenancy, `init` hands the execution scope to the event store: `persistence.eventSourcing` becomes a function of the scope, and `createEventSourcing(persistence, scope)` (or with the audit source) calls it.

To move: a generated project edits its `persistence-over` and `createEventSourcing` the same way (`eventSourcing: (scope) => createKnexEventSourcing(unitOfWork, { schema, scope })`), and a project under shared-table tenancy passes `scope` to its event store, and a project whose event store already exists adds the column in a migration: `addEventStoreTenantColumn(knex, { schema, tenantOfExistingStreams: '<tenant>' })` on Knex (or `eventStoreTenantColumnSql`), and the migration of the tooling of the ORM on Drizzle, Prisma and TypeORM (`tenant_id text`, nullable) followed by `update stored_events set tenant_id = '<tenant>'` for the streams already there; a stream without a tenant is refused to every tenant. A Prisma project copies the new `tenantId String? @map("tenant_id")` line into its `StoredEvent` model.

**A `context-builder` agent returns its report as its final message, and a `SubagentStop` hook of the plugin writes it to `.ddd-ts-kit/report.md` of its worktree.**

Claude Code refuses a sub-agent the write of a report file ("Subagents should return findings as text, not write report files."), so the report that `worker-scope --resume` and the guard read was never there. The agent is no longer asked to write it; the guard takes its last message (from the hook input, else from the transcript the input names) and writes the file in the worktree of the worker, failing open. The briefing of `worker-scope` and its resume message say the same. The `parallel-work` and `story` skills tell the conductor to write the file from the worker's final message when it is missing after the worker returns.

The guard no longer asks an agent that stops to rewrite a report older than its last commit; it still keeps it going once when a slice that passed `verify-slice` is left uncommitted.

## 0.91.0

**The background jobs and the process instances go to the database by default on every ORM of
the kit and with every container: `TypeOrmJobStore` and `TypeOrmProcessStore`, and one rule for
`init --queue`.** `@ddd-ts-kit/typeorm` gains the job store and the process store, with their
tables `jobEntity()` and `processEntity()`, held to `jobStoreContract` and `processStoreContract`
on PGlite and on PostgreSQL: a job enqueued by a command is written by its transaction, a claim
takes the due rows `FOR UPDATE SKIP LOCKED`, an idempotency key is unique per job name and tenant,
a step of a process manager saves its instance in its unit of work. `init --orm typeorm` now
accepts `--queue database` and writes the two entities in the `messaging` schema. And the default
of `--queue` no longer depends on the container: `database` on Knex, Drizzle, Prisma and TypeORM
with tsyringe, Nest or a platform wired by hand, `memory` with a custom persistence or none. Until
now a project under Nest or wired by hand kept its jobs in memory unless it asked otherwise.

To move: nothing for an existing project, whose `stack.queue` is kept. A new project under Nest or
wired by hand that wants its jobs in memory passes `--queue memory`.

**The identity preset is written on Prisma: `init --orm prisma --preset identity`.** The context
comes with its Prisma adapters (the repositories of the five aggregates, the search reader of the
members, their mappers over the generated client, the declarations of the personal fields), and
its models and enums laid out in `prisma/schema.prisma` in place of the ones the generators start:
the closed vocabularies (the role of a member, the status of an account and of an invitation) are
enums of the schema, the token of an invitation is unique, and one current membership per account
and organisation is a partial unique index, `where: { removedAt: null }`, for which the preset
turns on the `partialIndexes` preview feature of the client generator: a preview feature, which
Prisma may change without a major version, so after an upgrade of Prisma check that
`generated/schema.sql` still ends `members_current_idx` with `WHERE ("removed_at" IS NULL)`. The tables belong to no
tenant, as on Knex and Drizzle. The preset is still refused on TypeORM, the explicit style and
NestJS.

To move: nothing for an existing project. A project on Prisma that wants the context runs
`ddd-ts-kit generate context identity --preset identity`, then `npm run db:client` and
`npm run db:generate identity`.

**A route is served as an oRPC procedure too, for a typed TypeScript client: `orpcRouter` of `@ddd-ts-kit/http/orpc`.**
`orpcRouter(routes, options)` turns each route into an oRPC procedure named by its `operationId`,
for `RPCHandler` of `@orpc/server` (1.15 or later, a new optional peer of `@ddd-ts-kit/http`),
mounted next to the routes under a prefix such as `/rpc`. Each call runs through `executeRoute`
with the options of the HTTP adapter: the same guards, principal, tenant, validation,
permissions, `onError` and `around`. A refusal is an `ORPCError` with the code and the status of
its problem document, which it carries as its data, and a code the route declares (its own, its
guards', `VALIDATION_FAILED`, the preconditions) is a defined error for the client. What only HTTP
carries stays with the routes: an answer has no headers (no `ETag`, no cache policy), JSON is the
only representation, a route that receives a file or a raw body is not a procedure, and a file or
a list streamed as it is read is refused with 406 and closed.

A list read as it comes and closed before its end now closes its cursor: the pipeline read its
first item in advance, and stopping the list, as a client that goes away does, left the cursor
open until it was collected.

**`init --rpc orpc` serves the routes of the contexts under `/rpc` as oRPC procedures, and `ddd-ts-kit sdk` gives each client its oRPC contract at `./orpc`.**
The new key `stack.rpc` (`none`, `orpc`) has `start-http-server.ts` mount `orpcRouter` of
`@ddd-ts-kit/http/orpc` under `/rpc` on Express, Fastify, Hono and NestJS, with the options of the
HTTP boundary, and adds `@orpc/server`; it needs an HTTP framework. `ddd-ts-kit sdk` then writes
`src/orpc.ts` in each client: the oRPC contract of its document (`contract`, `createRpcClient`),
each procedure named by its `operationId`, its input and answer the types of the HTTP client, its
refusals the codes of `x-error-codes` with their status, so that `isDefinedError` narrows them.
`@orpc/client` and `@orpc/contract` become the only dependencies of the client, whose root entry
still has none; setting the key back to `none` takes them and `src/orpc.ts` away. The kit no longer
documents oRPC as set aside: it is a second door to the routes, not a pair of the contract.

To move: a project that wants the procedures runs `init --force --rpc orpc` on a clean tree (it
records the key, rewrites `start-http-server.ts` and adds `@orpc/server`), then
`npx ddd-ts-kit sdk` when it has clients.

**The identity preset is written in the explicit style and under NestJS: `init --di manual --preset
identity` and `init --http nest --di nest --preset identity`.** The classes of the context are written
without the declarations of the kernel, a policy carrying its name and its permission, and the preset
lays out `identity.module.ts` whole once the generators ran: its adapters, its use cases with the
permission each requires, the publishers of its facts, the consumers that keep the identity provider
in line (each with its consumer name, the processed-event store and the unit of work), and its
routes, in short functions named after what they wire, the regions of the generators kept. Its
policies join `access-policies.ts` of the platform, and the world of its specs wires the fakes the
way the module wires the adapters; `test/unit/identity.module.spec.ts` holds the module itself to its
use cases, on the platform: each command and query has its handler and its permission, and each
route is mounted. Under NestJS the routes are mounted with those of the other
contexts by the app module of the platform. The explicit style stays refused on tsyringe, which
reads the declarations, and `--dependencies signature` is asked of the declared style only.

To move: nothing for an existing project.

**A project generated on Jest is green from its first minute, and the kit now runs it: Jest is
installed in the workspace and one Jest stack joins the stacks its end-to-end suite runs.** Running
it found what a type check could not: a Jest project listed `@vitest/coverage-v8`, which knip
refused as unused; knip entered its fakes and worlds through top-level patterns, reported as
matching nothing before the first context, instead of a `jest` section beside the `vitest` one of
a Vitest project; the extractability spec of `test/architecture/` gave `it.each` an empty table,
which Jest refuses, before the first context (it now waits with an `it.todo`); an import of a
directory (`@/contexts/<context>/published-language`) did not resolve, each alias now mapping to the
source then to the barrel of the directory; the modules of the Prisma client, written with `.js`,
did not resolve, now mapped back to their sources; and a hook opening the test database outlasted
the 5 seconds of Jest, now 60 as on Vitest. The identity preset is held green on NestJS,
class-validator, Prisma, shared tables and Jest, the stack of the spend management example.

To move: in `jest.config.js`, write each alias of `moduleNameMapper` as
`['<rootDir>/src/$1.ts', '<rootDir>/src/$1/index.ts']` (the check asks for it), add
`testTimeout: 60_000`, and on Prisma `'^(\\.{1,2}/.*)\\.js$': '$1'`; in `knip.json`, move the
entries of the fakes and the worlds into a `jest` section with `"config": ["jest.config.js",
"jest.e2e.config.js", "jest.mutation.config.js"]`; drop `@vitest/coverage-v8` from the dev
dependencies.

**A route is served as a tRPC procedure too: `trpcRouter` of `@ddd-ts-kit/http/trpc`.**
`trpcRouter(routes, options)` turns each route into a tRPC procedure named by its `operationId`, a
query for a `GET` route and a mutation for the other methods, for the adapters of `@trpc/server`
(11.10 or later, a new optional peer of `@ddd-ts-kit/http`), mounted next to the routes under an
endpoint such as `/trpc`. Each call runs through `executeRoute` with the options of the HTTP
adapter, as a call of `orpcRouter` does. A refusal is a `TRPCError` of the code tRPC has for its
status (`UNAUTHORIZED` for 401, `CONFLICT` for 409), with the problem document of the route in
`data.problem`, whose `code` is the one of the kit: tRPC has a fixed set of codes of its own. What
only HTTP carries stays with the routes, as over oRPC, and a binary body is refused with 406 too,
as tRPC answers JSON only.

Over oRPC, a file or a streamed list refused with 406 now carries its problem document as `data`,
as every other refusal does.

**`init --rpc trpc` serves the routes of the contexts under `/trpc` as tRPC procedures, and `ddd-ts-kit sdk` gives each client the type of their router at `./trpc`.**
`stack.rpc` takes a third value, `trpc`: `start-http-server.ts` mounts `trpcRouter` of
`@ddd-ts-kit/http/trpc` under `/trpc` on Express, Fastify, Hono and NestJS, with the options of
the HTTP boundary, and adds `@trpc/server`; it needs an HTTP framework, as `orpc` does. `ddd-ts-kit
sdk` then writes `src/trpc.ts` in each client: `AppRouter`, the type of the router written from
its document, a query for each `GET` operation and a mutation for the others, their input and
answer the types of the HTTP client, a refusal carrying its problem document in `data.problem`;
`createRpcClient` and `isRpcRefusal` call it. A front end imports the client, never the code of
the server. `@trpc/client` and `@trpc/server` become the only dependencies of the client; moving
to another value takes them and `src/trpc.ts` away.

To move: a project that wants the procedures runs `init --force --rpc trpc` on a clean tree (it
records the key, rewrites `start-http-server.ts` and adds `@trpc/server`), then
`npx ddd-ts-kit sdk` when it has clients. A project that served oRPC removes `@orpc/server` from
its `package.json`: `init` adds the dependencies of a stack, it does not take back those of the
previous one.

**`init` on an existing project names each dependency of its `package.json` the stack about to be written contradicts.** The first `init` of a project that already has a `package.json`, a dry run included, adds a note per key its direct dependencies answer otherwise than the flags (`package.json depends on fastify, and the project is written for --http express: pass --http fastify to keep it.`), for the HTTP framework, the validation library, the injection, the test runner, the ORM, the database, the broker, the authentication, the logger, the error reporter and the storage. Two dependencies that answer one key differently are left to the owner, and said; the rights model is never read from a dependency. Nothing is written by these notes, and an initialised project is not read again. The `bootstrap` skill puts them to the owner.

**The instances of the process managers are kept in the tenant of the work on Knex, Drizzle, Prisma and TypeORM alike, under a key that includes the tenant.**

`KnexProcessStore`, `DrizzleProcessStore`, `PrismaProcessStore` and `TypeOrmProcessStore` take `tenant` (the `ExecutionScope`): a step loads and changes the instances of its own tenant only, and work that names no tenant is refused with `NoCurrentTenantError`. The table of each package (`createProcessTable`, `processesTable`, the `ProcessInstance` model, `processEntity`) always has `tenant_id`, the empty text outside any tenant, and its primary key is `(tenant_id, name, id)`: two tenants may run an instance under the same correlation key, a month or an invoice number, where the first save of the second was refused before. `processStoreContract` proves it with `storeInTenant`, on the four packages. A project generated with `--tenancy` gives the scope to its process store: `Persistence.processes` is now `(scope) => ProcessStore`.

To move: drop `tenant: true` from `createProcessTable` (the option is gone, the column always there); `DrizzleProcessStore` takes its table as `{ table }`. A database created before needs a migration that adds `tenant_id` (`''` for the rows of no tenant, `addTenantColumn` of `@ddd-ts-kit/knex` for those of a tenant) and makes `(tenant_id, name, id)` the primary key; on Prisma, `prisma migrate dev` writes it from the model. In a generated project, `persistence.processes` is called with the execution scope (`persistence.processes(scope)`), as `init` now writes it.

**A renamed `operationId` is a breaking change of the API when the routes are served as procedures, and the architecture reviewer says so.**
With `stack.rpc` set to `orpc` or `trpc`, a procedure is named by the `operationId` of its route
and called at that name: renaming it, giving a `GET` route another method (a tRPC query becomes a
mutation) or having a route receive a file breaks a front end already deployed, which answers
404 or calls it the wrong way. The table "Breaking or not" of the `document` skill lists these
three changes, the client SDK guide says it, and the `architecture-reviewer` agent reports them
from the diff of `openapi/`, blocking unless the change says its consumers move with it.

**`generate property <context> <ValueObject>` writes the laws of a value object as a spec on generated values.** The spec lands beside the spec of the value object (`test/unit/<name>.vo.properties.spec.ts`), with an arbitrary built on its factory (`any<Name>()`), a first law (the value is equal to the one created again from its own value) and one planned rule per kind of law (an invariant after each operation, a symmetry, a round trip), under Vitest and Jest, for value objects that throw or return a `Result`. `fast-check` joins the development dependencies when the project does not have it yet; that write is a shared one, so a worker confined to its context runs the kind with `--local-only` once fast-check is there. The value object must exist: the refusal names the command that creates it.

**`ddd-ts-kit check --baseline write` records the errors an existing codebase already has, and `check` then reports only new ones.** The errors of the checker are counted by file and by rule in `ddd-ts-kit-baseline.json`, the shape of `eslint-suppressions.json`. While a file has no more errors of a rule than the baseline records, `check` and `check-file` (the hook of the agent) leave them quiet; once it has more, all of them are reported. A recorded count the project no longer reaches fails `check` until `check --baseline prune` lowers it, so the baseline only shrinks. Warnings are not recorded. Writing it is a decision of the project owner, who runs the command in a terminal: the guard of the plugin refuses `check --baseline write` and any direct edit of the file to an agent, under Claude Code, Codex and Copilot alike, and the permissions `init` writes ask before both for an agent without the plugin. `check --baseline prune` is free.

To move: in a project initialised before this version, run `npx ddd-ts-kit init` again: it adds the two permissions to `.claude/settings.json` and names them.

**`ddd-ts-kit check` refuses in a context the tools of Nest that the kit does its own way, and says which tool of the kit to use instead (`nest/no-parallel-pipeline`).**
The routes of the kit are mounted under Nest, not through its pipeline: a Nest guard, pipe,
exception filter or interceptor never sees them, and a Nest controller written in a context was
a route the checker let through, with no declared security, no problem codes and no place in the
contract (`authz/declared` judged the controllers of the kit only). The new rule, an error,
reports in `presentation/`, `infrastructure/` and the module file of a context, tests apart: a
controller and its decorators, a guard, a pipe, an exception filter or an `HttpException`, an
interceptor or the `Logger` of `@nestjs/common`, and `@nestjs/core`, `@nestjs/swagger`,
`@nestjs/cqrs`, `@nestjs/passport`, `@nestjs/jwt`, `@nestjs/schedule`, `@nestjs/bull(mq)`,
`@nestjs/config`, `@nestjs/throttler`, `@nestjs/cache-manager`, `@nestjs/event-emitter`, the ORM
modules of Nest and `@nestjs/terminus`. Each finding names the tool of the kit in its place. The
container of Nest (`@Injectable()`, `@Inject()` on an adapter bound as a provider), its WebSocket,
GraphQL, microservice and testing packages, and everything in the platform are left alone. The
HTTP frameworks guide gains "Where each tool of Nest goes", and the `wiring` skill `nest.md`.

To move: a project with Nest code in a context runs `npx ddd-ts-kit check` and replaces each
finding by the tool its message names (a Nest controller by `generate route`, a role guard by the
permission of the use case, an `HttpException` by a refusal of the code list), or moves what is
not a use case to the platform.

**A file that moves keeps the errors `ddd-ts-kit-baseline.json` records for it.** Adopting the kit is made of moving code into the canonical tree: `move-to-module`, `context-layout` and `platform-folders` now carry the entry of each file they move to its new path, and `check --baseline prune`, which an agent may run, follows the renames git sees since the baseline was committed (a `git mv`) before it lowers the counts. A count follows its file and is never raised, so a move silences nothing new. A file moved otherwise (a plain `mv` git does not see as a rename) still reports its errors at its new path, and its old entry fails until the owner writes the baseline again.

**A Nest controller is a route of the kit: `@KitRoute` on its method, `createControllersModule` of `@ddd-ts-kit/http/nest` to serve it.**
A project on NestJS writes its controllers as Nest does (`@Controller`, `@Get`, `@Post`,
`@Param`, `@Query`, `@Headers`, `@Body` with a DTO class, `@HttpCode`, injection by constructor),
and adds `@KitRoute({ operationId, summary, guards, errors, response })` to each method,
`@KitRoutes({ guards, tags, errors })` to the class for what its routes share. The kit, not Nest's
router, serves the method, through the pipeline of every route: guards, validation of the DTO
(`schemaOfClass: classSchema`), problem documents, tracing, the contract, and a procedure over
`/rpc` and `/trpc`. `@CurrentActor()` hands the method the caller the authentication resolved;
`@RouteContext()` the context of the request. `nestControllerRoutes` gives the same routes without
Nest's container, for the contract and the procedures. What the kit's pipeline would not run is
refused when the routes are built: `@UseGuards`, `@UsePipes`, `@UseInterceptors`, `@UseFilters`,
`@Header`, `@Redirect`, `@Render`, `@Sse`, `@Version`, pipes on a parameter, `@Req`, `@Res`; a
route with no guard is refused; a controller also among the `controllers` of a Nest module stops
the start. The metadata Nest's decorators record is read in one place, checked on each read, and
held by a test on the Nest the kit is released with.

**`nest/no-parallel-pipeline` lets a Nest controller the kit serves declare its routes with Nest's decorators, and refuses anywhere a controller Nest serves that reaches a use case.**
In a context, a file that imports `KitRoute` of `@ddd-ts-kit/http/nest` may use `@Controller`,
`@Get`, `@Post` and the other methods, `@Param`, `@Query`, `@Headers`, `@Body` and `@HttpCode` of
Nest: the kit reads them and serves the route through its own pipeline. The raw request and answer
(`@Req`, `@Res`, `@Header`, `@Redirect`, `@Render`, `@Sse`, uploads), guards, pipes, filters and
interceptors of Nest stay refused there. Outside the contexts, under the source root and outside
the tests, a file that imports `Controller` of `@nestjs/common`, not `KitRoute`, and names
`CommandBus` or `QueryBus` or imports a file of a context is reported: a controller Nest serves
that reaches a use case has no declared security, no problem codes and no place in the contract,
and moving it to the platform no longer hides it. A controller of the platform that reaches no
use case (health, metrics) is left alone.

To move: a Nest controller of the platform that sends commands or queries gets `@KitRoute` on each
method and moves to `createControllersModule`, or becomes a route of the context.

**A method of a Nest controller the kit serves that returns a value without `response.body` is refused, instead of answering an empty body.**
In Nest, what a method returns is the body of the answer; under `@KitRoute` the kit answers the
body its `response.body` declares, as the contract does, and dropped what an undeclared method
returned without a word. The routes are now refused when they are built if TypeScript recorded
that the method returns a value (`design:returntype`, under `emitDecoratorMetadata`), and an
`async` method, whose recorded type is only `Promise`, is refused at the call: a 500, the reason
told to `onError`.

To move: give `response: { body }` to each `@KitRoute` whose method returns what the caller reads,
or return nothing.

**The guard of the plugin finds the CLI a workspace hoisted to a parent directory.** It looked for `node_modules/.bin/ddd-ts-kit` in the project only, so in a project of an npm or pnpm workspace, whose install lands at the root of the monorepo, it found none and skipped, without a word, every check that needs the CLI: the check of each written file, the refusal to stop while errors remain, the gates of a story. It now looks where Node would, from the project up to the root of the filesystem.

To move: in a project of a workspace, the guard now runs those checks. Run `npx ddd-ts-kit check` before updating the plugin: an error it reports would otherwise first appear as a refusal to end a session.

**A project generated on an ORM holds the stores of the kit, as its platform wires them, to their contracts; and the test database of a Drizzle project has its unique indexes.**

`init` writes `src/platform/database/persistence.contract.spec.ts` on Knex, Drizzle, Prisma and TypeORM: the outbox, processed-event, job and process stores of `Persistence`, on the database of `open-test-database.ts`, run the contracts of `@ddd-ts-kit/testing` with what the stack turns on (`carriesTenant` and `storeInTenant` under `--tenancy`, the unit of work of a step with `--queue database`), and the event store with its snapshots, checkpoints and keys under `--event-sourcing on`. A store bound without the tenant the stack asks for now fails a spec of the project. On Drizzle, `table-statements.ts` creates the unique indexes and constraints of `schema.ts` too: the in-process database of the tests lacked the one of `background_jobs`, so a job enqueued in a spec failed with `there is no unique or exclusion constraint matching the ON CONFLICT specification`.

Run for real at night on Prisma (NestJS, Jest, Kafka, shared tables, the jobs in the database) and on TypeORM, installed from the packed kit, three more things came out, now fixed: under Jest, a port that a module file wiring by hand never loads counted as uncovered code and dropped the domain under its floor from the first use case, so the ports (abstract members only, `ports/abstract-class`) are no longer measured, under Vitest or Jest; knip reported `prisma/schema.prisma` as outside the project on Prisma, and `data-source.ts`, which only the TypeORM CLI loads, as unused on TypeORM.

To move: on a project generated before, `init --force` writes the spec and the new `table-statements.ts`; a Drizzle project that copied `table-statements.ts` by hand adds `uniqueIndexStatements` from the new template; `knip.json` gets `"prisma/**/*.prisma"` in `project` on Prisma, and the data source in `entry` on TypeORM.

**`init --routes nest` makes a Nest controller what `generate route` writes: Nest builds it with the bus it injects, the kit serves it.**
A new form of `stack.routes`, `nest`, for a project on `--http nest` with class-validator. `generate
route` writes `<use-case>.controller.ts` with Nest's `@Controller()`, `@Post` or `@Get`, `@Param`,
`@Body` typed by the DTO classes beside it, `@CurrentActor()` for the caller, the bus injected by
Nest (`@Inject(CommandBus)`), and `@KitRoute` and `@KitRoutes({ group })` of
`@ddd-ts-kit/http/nest`; the module of the context lists it under `controllers`, the application
composes its routes with the others (`nestControllers`), and the Nest module of the platform builds
it with the buses of the platform (`provideControllers`). The routes keep the guarantees of every
route: the guards of the group, validation, problem documents, the contract, and the procedures
over `/rpc` and `/trpc`. A search stays a controller of the kit (`generate controller`), and
`--mapper` and `--serializer` are left out: the method maps its input and its answer itself.

`@ddd-ts-kit/http/nest` gains `nestControllers`, `provideControllers` and `nestControllerRoute`,
and `@KitRoutes` a `group`, a route group of the kit whose prefix, tags, guards and codes come first.

To move: a new Nest project passes `--routes nest`; an existing one keeps its routes, and a context
that gets Nest controllers needs the `controllers` list of the module file and the composition of
the platform that `init --force --routes nest` writes.

**On trial, `"dependenciesBeforeWrite": true` has the guard of the plugin refuse, before the write, a new import that breaks a dependency rule.** The lines a session is about to add to a TypeScript file (the content of a `Write`, the replacements of an `Edit`, the added lines of a Codex patch), less those the file already held, are judged by `layer/domain-purity`, `layer/application-inward`, `layer/infrastructure-no-presentation`, `layer/presentation-no-infrastructure` and `context/published-language-only`, and the write is refused with the message of the checker, under Claude Code, Codex and Copilot; the file never reaches the disk with the import. The other rules stay after the write. The key is off by default. `ddd-ts-kit check-file` gains `--content-from <file>`, which judges a given text as the content of the path, and `--rule <id>`. Each judged write is recorded, on the machine only, in `.git/ddd-ts-kit/before-write.jsonl` of the repository (the file, the rules refused, the time the check took), so that the trial can be decided on what it did; the example application runs it.

**`@KitRoute` is optional: each method of a Nest controller the kit serves that carries a route decorator of Nest is a route, named after the method.**
`@Post`, `@Get` and the other route decorators of Nest are enough: the route is named by the
method (`issueInvoice`), summed up by its name as a sentence (`Issue invoice`), behind the guards
of `@KitRoutes` on the class. `@KitRoute` says only what Nest does not: another name, guards of its
own, the refusals it answers, the body it answers (a method that returns a value without it is
still refused, never answered empty). `generate route` under `"stack.routes": "nest"` no longer
writes the name and the summary, and `nest/no-parallel-pipeline` takes a file that imports
`KitRoutes` alone for a controller the kit serves. The docs say that a generated controller
injects the buses only, the providers the platform gives Nest.

**A project without a database (`--orm custom` or `none`) and with `--cache redis` compiles again: its outbox relay is woken by its own store alone.**

`main.ts` (and the `main.ts` of each extracted service) gave the relay two `wakeOn` keys, the signal of the in-memory persistence and the Redis signal, which TypeScript refuses (`An object literal cannot have multiple properties with the same name`). An outbox kept in the memory of the process is relayed by that process alone, so the Redis signal, which wakes the relay of another process, is no longer created there; with a database it stays. Found by the stacks that now meet every pair of capability values, generated and type-checked at night and before a release.

To move: on such a project, `init --force` writes `main.ts` and the Redis services again; by hand, remove `wakeOn: redis.relaySignal` from `main.ts`.

**A criterion of a story that states a law over every value of a value object becomes a property.** In the design review of the `story` skill, such a criterion ("never negative", "the total equals the sum of its lines", "overlaps the other in both directions or in none") gets a `Laws: <ValueObject>: <law>` line in the section of its row, and the build of the row states it with `generate property`, the law its title; the criterion keeps its scenarios in the acceptance. Measured on the example before its specs were hardened: the property of symmetry of `Range.overlaps` kills a mutant of a bound (`<` to `<=`) that its examples let through.

**What a method of a Nest controller answers is its signature: the kit reads it into a generated `<context>.controllers.ts`, and `@KitRoute` no longer says it.**
Under `"stack.routes": "nest"`, `ddd-ts-kit generate`, `docs` and the `dev` script write
`<context>.controllers.ts` at the root of each context: its Nest controllers, each with what its
route methods answer as their signatures say it (`Promise<IssuedInvoice>` a DTO class,
`Promise<Accepted>` an identifier, `Promise<void>` nothing), through `withAnswers` of
`@ddd-ts-kit/http/nest`. The module of the context lists them from that file, so `generate route`
no longer touches it, and the generated controller declares in `@KitRoute` its validation and its
refusal codes only, its status through `@HttpCode` of Nest when Nest would answer another. The
check `nest/controllers-current` keeps the file current and reports a route method whose answer
the kit cannot read into a schema (an array, an inline type, an interface, no type) and whose
`@KitRoute` declares no `response`. A DTO without a decorated field accepts the empty object
alone, as `whitelist` and `forbidNonWhitelisted` refuse any field.

To move: a project on `--routes nest` runs `npx ddd-ts-kit docs` once, and its context modules
list `<context>Controllers` from the generated file in place of their `controllers` list.

## 0.90.0

**A generated project forces qs `^6.16.0`, and multer `^2.5.0` on Nest, where its stack still pins the vulnerable versions; one on Fastify asks for `fastify` `^5.12.7`.** Stryker 10.1 asks for `typed-rest-client` 2.3, which asks for qs 6.15.1 exactly (three denials of service, moderate), and `@nestjs/platform-express`, up to 12.2.0, asks for multer 2.4.0 exactly (a denial of service through a pending `fileFilter`, high). `init` forces the fixed versions in `overrides` of `package.json` under npm, and of `pnpm-workspace.yaml` under pnpm, which reads nothing of `package.json`. An override the project already sets for one of them is kept, and said, unless `--force`. Fastify 5.12.2 to 5.12.5 let a request header go around the validation of a schema whose `propertyNames` reads it by case (low).

To move: `npx ddd-ts-kit init` adds the overrides (or write them by hand: `"overrides": { "qs": "^6.16.0", "multer": "^2.5.0" }` in `package.json` under npm, the same entries under `overrides:` of `pnpm-workspace.yaml` under pnpm, multer on Nest alone), then `npm install` (`pnpm install`). Check that `npm ls qs multer` (`pnpm why qs multer`) shows no qs below 6.16 and no multer below 2.5; a copy left older moves with `npm update qs multer`. In a project on Fastify, install `fastify@^5.12.7`.

**The background jobs and the process instances live in the database on Prisma too:
`PrismaJobStore` and `PrismaProcessStore`, and `init --orm prisma --queue database`.** The two
stores of `@ddd-ts-kit/prisma` are held to `jobStoreContract` and `processStoreContract`, on PGlite
and on PostgreSQL. A job enqueued by a command is written by the transaction of that command, so it
exists if and only if the command committed; a claim selects the due rows `FOR UPDATE SKIP LOCKED`,
the one raw statement of the store, and leases them in a short transaction; an idempotency key is
unique per job name and tenant. A step of a process manager saves its instance in the transaction
of its unit of work, refused with `ConcurrencyError` at a stale version. Their models ship in
`prisma/jobs-and-processes.postgresql.prisma`; the checkpoint of a job and the state of an
instance are JSON in a text field, since Prisma Client writes a SQL `NULL` to a `Json` field only
through the sentinel of the generated client. `init` writes the `BackgroundJob` and
`ProcessInstance` models in the `messaging` schema of `prisma/schema.prisma` and binds the stores in
`persistence-over.ts`; on Prisma with tsyringe `--queue` now defaults to `database`, as on Knex and
Drizzle, and with `--queue redis` the process instances stay in the database.

To move: a project on Prisma that keeps its jobs in memory and wants them in the database runs
`init --force --queue database` on a clean tree, then `npm run db:generate <name>` for the two new
tables.

**The four rules that read what a test says are errors: `test/title-states-a-rule`, `test/no-logic`, `test/assertion-present` and `test/refusal-by-code`.** They were warnings in 0.89, listed by `ddd-ts-kit lint` after its report without failing it; `recommended` of the ESLint plugin and `ddd-ts-kit rules` now give them `error`, as `strict` did, and the lint fails on them.

To move: before upgrading, run `npm run lint` on 0.89 and take up what it lists under these four rules: rename a title that says `should` or names a method, move a loop to an `it.each` and a decision to a builder or a fake, replace a `toThrow('message')` by the code of the refusal, and write `it.todo` where a test has no body. A project that keeps one of them a warning sets `"rules": { "test/no-logic": "warn" }` in `ddd-ts-kit.config.json`, rule by rule.

**`ddd-ts-kit doctor` says when an override `init` writes is missing, or no longer needed.** `init` forces qs `^6.16.0`, and multer `^2.5.0` on Nest, under a dependency that pins them below a security fix; nothing removed such an override from a project once that dependency was fixed, and it would hold the package back when a later major is asked for. `doctor` now reads, on what is installed, the range the parent asks for (`typed-rest-client` under `@stryker-mutator/core`, `@nestjs/platform-express`), found from the real place of each package under npm and under pnpm, against the overrides of `package.json` or of `pnpm-workspace.yaml`: `override <name>: missing` while the parent still pins the package below the fix and the project does not force it, which fails `--strict`; `override <name>: no longer needed` once the parent asks for the fixed version itself, said without failing it.

To move: run `npx ddd-ts-kit doctor` after an install; remove an override it says is no longer needed from the file it names, then install again.

## 0.89.0

**`clean/one-export-per-file` runs under the JS plugin API of Oxlint.** The rule walked the
tree of a file through a node a parser may leave null (the body of a declaration without one),
which the parser of ESLint never does and the one of Oxlint does: under Oxlint the rule stopped
on 2,494 of the files of the kit with `Cannot convert undefined or null to object`. The walker
now walks nothing for what is not a node. The plugin as a whole runs under
`oxlint --type-aware` with `jsPlugins` set to `@ddd-ts-kit/eslint-plugin`, which stays a trial:
the API is alpha, and `no-redeclare` of Oxlint contradicts the compiler on a class and an
interface of one name.

**`clean/stepdown` reports on a JavaScript file too.** The rule kept the references of a function
that the scope manager of typescript-eslint marks as values; the scope manager of the default
parser of ESLint, which lints a `.mjs`, `.cjs` or `.js` file, marks nothing, so on such a file the
rule found no caller and reported nothing. A reference the parser does not qualify is a value
now. The preset of the kit applies the rule to TypeScript sources only; a project that applies it
to its scripts as well sees what it reports there from this version on.

**`ddd-ts-kit lint` keeps the cache of ESLint, and the pipeline of a project restores it.** The
command lints with the cache of ESLint keyed by the content of each file (`.eslintcache/`, ignored
by git): a second run on a tree that did not change lints the files that changed since, in a
second or two instead of the whole project. The cache keys on the files and the config, not on the
rules as installed, so the command drops it when the lockfile, `eslint.config.mjs` or
`ddd-ts-kit.config.json` changed since it was written. The lint job of the pipeline `init` writes
restores, on a pull request or a merge request, the cache the default branch wrote last for the
same lockfile and config, and the default branch and the night lint everything and write it: a
type changed in another file is seen there. `ddd-ts-kit lint --no-cache` lints every file again.

To move, by hand, not with `init --force`, which rewrites far more than the pipeline: add
`.eslintcache/` to `.gitignore`; in `.github/workflows/ci.yml`, give the lint job the two steps of
the template (`actions/cache/restore` of `.eslintcache/` before the lint, on a pull request only,
keyed by the lockfile, `eslint.config.mjs` and `ddd-ts-kit.config.json` with a prefix fallback;
`actions/cache/save` after it, on the default branch and the night only), as
`node_modules/ddd-ts-kit/templates/pipeline/github/workflows/ci.yml.tpl` writes them; in
`.gitlab-ci.yml`, add the second `cache:` entry of the lint job (`.eslintcache/`, keyed by the
lockfile and `eslint.config.mjs`, `policy: $LINT_CACHE_POLICY`) and the `LINT_CACHE_POLICY` variable
of each workflow rule (`pull` on a merge request, `pull-push` on the default branch and the night),
as `templates/pipeline/gitlab/gitlab-ci.yml.tpl` writes them.

**A proposal page says what privacy by design asks of the kit beyond event sourcing, and the
pull requests that build it.** `docs/proposals/privacy-by-design.md` verifies what the kit
erases today (the personal values of stored events, by crypto-shredding, with a dated audit
entry) and what nothing of the kit erases, exports, retains or inventories: the aggregates kept
as rows on the four ORMs, the read models, the copies a person leaves in the contexts that
consumed its events, the masks of the audit trail. It designs one declaration of the personal
fields, read by ports with an adapter per ORM, by generators, by a generated register and by
`privacy/*` rules, nothing of it mandatory for a project without personal data; cuts the work
into pull requests in merge order, the example first; and says what a tool can never guarantee,
with the wording that follows for the README. The glossary of the translations gains the terms
of the page. Nothing of the code changes.

**The scheduling example erases a person from every copy the contexts keep, not from the sealed
words alone.** `npm run erase:patient` destroyed the key the words of a patient were sealed with
and rebuilt the projections, and left the person named and reachable in the tables: the person of
`identity` (name and address), the contact of `notification`, the notes the staff wrote on their
appointments, the reasons of their cancellations, the documents attached to those appointments and
the name the practitioner directory of `scheduling` copied. The erasure now reaches each of them,
network by network (`NETWORKS`), after the key and before the rebuilds: `identity` forgets the
person (`PersonRepository.erase`), `notification` deletes the contact, `scheduling` replaces the
notes and the reasons by `[erased]` and deletes the documents from the file storage
(`KnexPatientErasure`). The report of the script counts the rows each copy reached; a copy that
fails does not stop the others and running the script again completes the erasure; a run again
once nothing is left is refused and recorded. The README of the example says what an erasure does
not reach: the events published before it, the backups, the opaque ids of the audit trail. The
first part of the proposal [privacy by design](docs/proposals/privacy-by-design.md) built; the
hand-written steps are the specification of the erasure port the next parts bring to the kit.

**A proposal specifies a second example, spend management on the most popular stack.** `docs/proposals/spend-management-example.md` runs the stack NestJS, class-validator, Jest, Prisma, Kafka, Redis, S3, shared-table tenancy, Keycloak, ABAC, Winston, Scalar through `init --dry-run` and lists what the kit refuses today on it: the queue and the processes on `--di nest`, the shared-table tenancy, the jobs table and the SQL audit trail on Prisma, the identity preset on Nest, Prisma and the explicit style. It specifies those fixes first, then the example (seven bounded contexts on expense reports, corporate cards, approvals, budgets, reimbursements and the ledger), then what the repository gains; MySQL is left out with the list of what it would take. Nothing is built by this change.

**The kernel declares the personal fields of a table and erases a data subject end to end: the
key, every copy in every tenant, the rebuilds.** `personalFields(table, { subject, fields,
erasure, files? })` says, next to the mapper, which columns of a table are personal, whose they
are and how the rows of a subject are erased, `row` deleted or `pseudonymise` read as `[erased]`,
the files they name deleted from the storage. Two ports a context extends and names, as it extends
`Repository`: `PersonalDataErasure` (`erase(subject)` answers the rows reached, none the second
time) and `PersonalDataExport` (`exportOf(subject)` answers one `PersonalDataRecord` per row,
each personal column as plain data). `eraseDataSubject`, lifted from the scheduling example,
destroys the key, erases every copy in every tenant (`inEachTenant` runs a copy in the context of
the work given each tenant, since a write of tenant data is never widened), rebuilds the
projections fed by the store, and reports `{ erased, copies, rebuilt }`; a copy that fails does
not stop the others, and running the erasure again completes it; a subject that is not an opaque
identifier is refused before any key is touched, and an id nothing is left of is refused before
the rebuilds; `keys` may be left out, as in a project whose aggregates are rows and seal nothing:
the copies alone are erased, and the report says no key was destroyed. `InMemoryPersonalData` implements both ports over one declaration, and
`personalDataErasureContract` and `personalDataExportContract` of `@ddd-ts-kit/testing` hold it
and every adapter to the same behaviour. The adapters of the persistence packages, the platform
folder `init` writes and the register come with the next parts of
[privacy by design](docs/proposals/privacy-by-design.md). The persistence skill says it.

**The audit trail masks a personal value under the key of the person it belongs to, so that
erasing the person makes its masks meaningless.** `subjectMasker(keys)` of `@ddd-ts-kit/audit` is
an `AuditMasker` over the `SubjectKeyStore` of the kernel, the same keys that seal the personal
values of the stored events: each mask is an HMAC under a key derived from the key of the data
subject (HKDF, labelled for the trail), written `<keyId>:<hex>`; `SubjectKeyStore.erase` destroys
the key, and the masks made with it become tokens nobody can recompute while the entries and the
chain stay as they are. A masked field says whose its value is, `masked('patientEmail', { subject:
'patientId' })` or `subjectOf: (command) => ...`; `auditMiddleware` refuses, at wiring time, a
masked field that names none when the masker is keyed per data subject
(`MissingDataSubjectError`), and the masker refuses a subject that is not an opaque identifier
before any key is created (`MaskingSubjectNotAnIdError`): a name or an email named as the subject
would be written into the key store in clear. `hmacMasker` under one secret stays as it was.

What a masker or a declaration written by hand sees: `MaskingSubject` gains `dataSubject`, set
only for a masked field declared with `subject` or `subjectOf`; `AuditProjection` gains
`subjects`, the data subject of each masked value by field, which `auditedFields` fills and a
projection of your own may fill; `AuditedMessage` gains `subjectless`, optional, the masked fields
that name no subject, which `auditedFields` lists and a declaration of your own may leave out;
`AuditMasker` gains `requiresDataSubject`, optional, which a masker keyed per person sets so that
the middleware checks the declarations at wiring time. Nothing existing changes shape or meaning.
Part 2 of [privacy by design](docs/proposals/privacy-by-design.md).

**`init` writes `src/platform/privacy/` with `--privacy on`, the default with an ORM, and wires the
event store with `--event-sourcing on`: a generated project erases and exports a data subject from
its first minute, and pays no table it did not ask for.** Two choices of the stack, recorded as
`stack.privacy` and `stack.eventSourcing`, each changed later by `init --force`.

`--privacy on` writes `src/platform/privacy/`: a context that erases or exports what it keeps of a
person lists its port in `data-subject-copies.ts` or `data-subject-exports.ts`; `run-erasure.ts`
opens an execution context of origin `cli` with the operator as actor and runs `eraseDataSubject`
of the kernel over the copies, in every tenant with `--tenancy shared-table` (`inEachTenant`);
`run-export.ts` gathers every record. Two scripts answer the requests: `npm run privacy:erase --
<subject-id> [--operator <who-asks>]` and `npm run privacy:export -- <subject-id>`, on the sources
with the variables of `.env`, the tenants named by `TENANTS`. What they cannot reach is said where
they are written: backups, logs, exports and a copy no context declared. No HTTP command erases yet.
A project without personal data takes `--privacy off` and gets none of it.

`--event-sourcing on`, off unless asked, since keeping an aggregate as its events is a choice made
per aggregate: `Persistence` gains `eventSourcing` (`create<Orm>EventSourcing` in the `event_store`
schema, whose five tables the schema file of Knex, Drizzle, Prisma and TypeORM then declares; the
in-memory stores without a database), and `src/platform/event-sourcing/` holds the `SubjectKeyStore`
of that store, wrapped by `auditedSubjectKeys` of `@ddd-ts-kit/audit` when the audit trail is on, so
that every erasure leaves a dated entry, and the `PersonalDataCipher` over it; `event-sourcing.module.ts`
binds `EventStore`, `SnapshotStore`, `CheckpointStore`, `SubjectKeyStore` and `PersonalDataCipher`
on tsyringe, the hand-wired `Platform` carries them as `platform.eventSourcing`, and
`platform-test.module.ts` binds the in-memory stores, so a handler spec of an event-sourced
aggregate needs no fake. With both choices on, the erasure destroys the key first. The event store
of the kit runs on PostgreSQL through the four ORM packages: `--event-sourcing on` is refused with
`--orm custom`, with what to bind instead, and `generate aggregate --event-sourced` is refused
while the project has no event store, with the `init --force --event-sourcing on` to run. The
architecture reference (section 2), the CLI README, the config reference, the event sourcing page,
the persistence skill and the stack criteria say it.

To move: a project generated before this version keeps its platform as it is; `npx ddd-ts-kit init
--force --privacy on` writes the privacy folder and the two scripts, `npx ddd-ts-kit init --force
--event-sourcing on` the event store, then a migration creates the tables of the `event_store`
schema (`npm run db:generate event-store`).

**The erasure of a data subject from the tables of a context exists on the four ORMs, from the
`personalFields` declarations.** `KnexPersonalDataErasure`, `DrizzlePersonalDataErasure`,
`PrismaPersonalDataErasure` and `TypeOrmPersonalDataErasure` implement the `PersonalDataErasure`
port of the kernel over the unit of work of their package: the files the rows name are deleted
from the storage first, then the rows of the subject are deleted (`row`) or pseudonymised
(`pseudonymise`: a text column reads `[erased]`, a column of any other type nothing, a file column
nothing), and the rows reached are counted, none the second time. With the `tenant` option every
statement is confined to the tenant of the work and never widened by an elevation. A subject that
is not an opaque identifier is refused before any statement; a declaration that names file columns
without a file storage is refused when the adapter is built, and one that names a column or a
property the table does not have is refused before any file or row is touched. The types of the columns decide how a
column is pseudonymised (`pseudonymisedValueOf` of the kernel, the one rule the four follow), read
from the database on Knex and Prisma, from the table definition on Drizzle, from the entity on
TypeORM: a personal column that is not a text has to accept null, and a declaration that would
pseudonymise one that does not is refused before any file or row is touched
(`NotNullablePersonalColumnError`), so that an erasure never deletes the files of a person and
leaves their rows in clear. The four pass
`personalDataErasureContract` of `@ddd-ts-kit/testing`, on PGlite and PostgreSQL. Part 3 of
[privacy by design](docs/proposals/privacy-by-design.md); the generator writes the declarations
in part 5, and the example adopts the adapter in part 11.

**The background jobs and the process managers run on a platform wired by hand: NestJS and `--di manual` gain `--queue database|redis`, `generate background-job` and `generate process`.** The platform of a project whose contexts are wired in a module file gains `src/platform/jobs/create-background-work.ts`, which builds the queue a use case enqueues through (`platform.jobQueue`), the worker that consumes it (`platform.backgroundJobs`) and the runner of the process managers (`platform.processes`) on the store `stack.queue` names: the jobs table of Knex or Drizzle, the server of the cache with Redis, the memory of the process otherwise, each job traced and its failures reported as on tsyringe. `init --queue database` and `--queue redis` are accepted with every container (the default stays `database` on Knex or Drizzle with tsyringe, `memory` otherwise), the application starts and stops the worker with its jobs, and `generate background-job` and `generate process` register the job in `<context>.module.ts` (`platform.backgroundJobs.register(..)`) with a spec built on the test buses of `@ddd-ts-kit/testing`, where they were refused before. The generated matrix runs background work on every stack, Nest with the jobs in the database and on Redis among them.

To move: a project on Nest or wired by hand that initialised before this version keeps its queue in memory; `init --force --queue database` (Knex or Drizzle) or `--queue redis` (with `--cache redis`) writes `create-background-work.ts` and the stores, then `generate background-job` works as on tsyringe. `PlatformOptions` gains `queues` (concurrency per queue, polling interval, grace period of the worker).

**The shared-table tenancy reaches Prisma and TypeORM: `init --tenancy shared-table` and `generate repository --tenant-scoped` work on the four ORMs, and `tenancy/scoped-statement` judges their adapters.** `@ddd-ts-kit/prisma` and `@ddd-ts-kit/typeorm` gain `tenantWhere(scope)`, spread into the where of every read (the tenant of the work, or the tenants an elevation of platform staff reaches), and `ownTenantWhere(scope)`, spread into the where of every update and delete (the one tenant of the work, which an elevation never widens); an inserted row spreads `tenantScopeOf`. Their outbox keeps the tenant of each event so that its consumers run in that tenant: `tenant: true` on `PrismaOutboxStore`, with the `tenantId` field the shipped fragment leaves commented out, and `outboxEntity({ tenant: true })` on TypeORM. Their read model stores take the `tenant` option of the Knex and Drizzle ones: every row written in the tenant of the work, every read, search and write confined to it, the copy of a rebuild included. Both repositories pass `tenantIsolationContract` of `@ddd-ts-kit/testing`, both outboxes the outbox contract with the tenant. `init` accepts `--tenancy shared-table` with `--orm prisma` and `--orm typeorm`: the generated repositories read with `findFirst` or `findOneBy` and `tenantWhere`, write with `ownTenantWhere`, name the tenant on the insert, declare `tenant_id` and an index that starts with it (the Prisma model, `tenantColumn()` on TypeORM), and the generated outbox keeps the tenant. The rule `tenancy/scoped-statement` reads a Prisma statement on the client (a read without `tenantWhere`, a write without `ownTenantWhere`, a create without `tenantScopeOf`, `findUnique` and `upsert`, raw SQL, the client held in a variable) and a TypeORM statement on the manager (the same, `save` and `upsert`, a query builder without the condition, a row handed to `insertIgnoringConflict` that names no tenant, `query`), and a read model store of the four ORMs built without its `tenant`. The generated matrix gains a Prisma and a TypeORM stack on shared tables.

To move: a Prisma or TypeORM project that confined its statements by hand with `tenantScopeOf` keeps working; `tenantWhere` in the where of its reads lets an elevation of platform staff read across tenants, and the rule asks for it once the project records `"stack.tenancy": "shared-table"`. A multi-tenant project on Prisma adds `tenantId String? @map("tenant_id")` to its outbox model, migrates, and gives `PrismaOutboxStore` `tenant: true`; on TypeORM it builds its outbox with `outboxEntity({ schema, tenant: true })` and generates the migration that adds the column.

**`generate repository --personal <column>,...` declares what a table keeps of a person, and writes the
erasure of its context: one command, and `npm run privacy:erase` reaches the new copy.** The named
columns join the storage and the row type of the aggregate as nullable text (the mapper writes them
empty until the aggregate carries them), and `<aggregate>.personal-fields.ts` declares them next to
the mapper with `personalFields` of the kernel: the subject column, `id` unless `--subject` names the
column that holds the id of the person, the fields, and `pseudonymise` unless `--erasure row` asks for
the row to be deleted; the declaration is spelled as the erasure of the ORM reads it, SQL names on
Knex and Prisma, properties on Drizzle and TypeORM. The first table of a context that declares
personal data brings the erasure of the context: the port
`application/ports/<context>-personal-data-erasure.port.ts` (`extends PersonalDataErasure`), the
adapter `<orm>-<context>-personal-data-erasure.repository.ts` over `<Orm>PersonalDataErasure` of the
ORM package (confined to the tenant of the work on a tenant-scoped repository), its fake, a spec that
saves two people through the repository and proves the erasure on the test database, the binding
where the context binds its adapters (the decorator in the declared style, the module file otherwise,
the factory of the hand-wired platform wrapped like any other adapter) and its line in
`src/platform/privacy/data-subject-copies.ts`. A second table of the same context joins the
declarations of that adapter. `*.personal-fields.ts` is a file of `infrastructure/persistence/` the
`naming/suffix` rule knows. Refused before anything is written: a project whose `stack.privacy` is
off (`init --force --privacy on`), `--orm none` or `custom` (no erasure adapter of the kit reads the
declaration), a column that is not one, a column the table keeps for itself, a subject listed as
personal, a mode that does not exist, `--subject` or `--erasure` without `--personal`. The CLI README,
the scaffold and persistence skills, the architecture reference and the proposal say it; a projection
keeps its rows in a read model store, not in a table of its own, so its declaration waits for the
register.

Proven end to end on generated projects: through the composed application (the container of
tsyringe, the platform wired by hand under Nest), two contexts and three tables, one person erased
from all of them in one run, in every tenant of a multi-tenant project or in the tenants given, the
key of the event store first when the project has one. That run uncovered a fault of the Knex erasure
adapter the direct tests could not see: bound in an application, every method of an adapter is
wrapped by tracing and by the aspects, and a helper that answered a query builder was awaited and its
chain broken; the helper is a function now, and the Knex spec runs the adapter wrapped the way the
platform binds it. `init --force`, which rewrites `data-subject-copies.ts`, lists the erasure of each
context again, as the port or as the factory of the hand-wired platform. The new concept page
[Personal data in a generated project](docs/concepts/personal-data.md) draws the erasure end to
end, what stays out of reach and what the tool does not decide, in both languages.

**Mutation testing runs on a project of the kit, with Stryker 10.1.1 and its Vitest runner.** The
documentation said it did not: Stryker 10.0 executed no test per mutant under Vitest 5. Measured
on 2026-10-24 on the example application, 10.1.1 runs the tests per mutant and kills 1347 of the
1441 mutants of the domain layer of its four contexts in 8 minutes, a score of 94.5%; the
pipeline README holds the measure, the configuration to run it by hand (no checker, the unit
specs alone, the domain layer as `mutate`) and what shipping it as a scheduled job with a floor
per context would take. The kit ships no gate yet.

**The right of access and to portability comes built in: `KnexPersonalDataExport`,
`DrizzlePersonalDataExport`, `PrismaPersonalDataExport` and `TypeOrmPersonalDataExport` read the same
`personalFields` declarations as the erasure, `exportDataSubject` of the kernel gathers every export
into one dated document, `auditedPersonalDataExport` of the audit package leaves the entry of each
handover, and `generate repository --personal` writes the export of a context beside its erasure.**
Each adapter answers one `PersonalDataRecord` per row about the subject in every declared table, under
`<name>.<table>`, with the personal columns and the keys of the files as plain data, no other column
and nothing of anyone else; the same `tenant` option confines every statement to the tenant of the
work, a subject that is not an opaque identifier is refused before any statement, and each passes
`personalDataExportContract`, whose `source` now reads the name of the exporter alone or followed by
the table. `exportDataSubject(subject, { exports, inEveryTenant, clock, isKnown })` answers a
`PersonalDataExportDocument`: `format` (`ddd-ts-kit/personal-data-export@1`), `subject`, `exportedAt`,
`records`; the exports run in the order listed and one that fails stops the gathering, a mistyped id
is refused when `isKnown` denies it rather than answered with an empty document, and
`recordsInEachTenant(scope, tenants)` reaches every tenant as `inEachTenant` does for an erasure
(both over `eachTenant`). `auditedPersonalDataExport(port, trail, { scope, clock, ids })` wraps a
port so that every `exportOf` writes an entry of category `data-access` and action
`personal-data:export` (`PERSONAL_DATA_EXPORT_ACTION`), with the subject as resource, the context,
the number of records and never the values, before the records are handed over: when the entry
cannot be written, nothing is handed over. In a generated project, `src/platform/privacy/run-export.ts`
runs `exportDataSubject` over the exports, each wrapped when the trail is on, and
`scripts/privacy-export.ts` prints the document as JSON; `generate repository <ctx> <Aggregate>
--personal <column>,...` writes, once per context, the export port (`extends PersonalDataExport`),
the adapter over `<Orm>PersonalDataExport`, its fake and its line in `data-subject-exports.ts`, bound
where the context binds its adapters, and one spec `test/integration/<context>-personal-data.spec.ts`
proves the erasure and the export; a second table joins the declarations of both adapters, and
`init --force` lists the exports again. The concept page draws the export end to end with its
diagram, in both languages, and the kernel, audit, ORM and CLI READMEs, the audit trail page, the
proposal and the skills say it.

**Mutation testing of the domain layer runs every night, each context held to a floor.** `init`
writes `stryker.config.mjs`, which spreads `governedMutation()` of `@ddd-ts-kit/testing/mutation`:
the domain layer of every context mutated, at its level and in the modules of its model, the
texts of refusals left out by an ignorer the kit ships, since a refusal is asserted by its code and
never by its text, every other string measured, the static mutants ignored, those of code that runs
once when the module loads, the floor as
`thresholds`; and `vitest.mutation.config.ts`, the unit specs alone. `npm run test:mutation` runs
Stryker, then `ddd-ts-kit mutation`, a new command that reads `reports/mutation/mutation.json` and
holds the domain of each context to the `mutation` floor of `ddd-ts-kit.config.json`, 80 by the
reference (a lower floor is a recorded deviation, `"what": "mutation.domain"`), and exits 1 under
it; the ignored mutants of each context are shown beside its score, since a rule written as a
declaration is never mutated and its test is its only proof. The pipelines of GitHub and GitLab get a
`mutation` job that runs it when the schedule fires, never on a pull or merge request, and keeps
the report as an artifact. A new rule, `test/mutation-governed`, refuses a `mutate`,
`mutator`, `ignorers`, `ignoreStatic` or `thresholds` written by hand in a Stryker config, and a
Stryker config that does not read the kit. The example application and the pipeline of the kit run
the same job. On both runners: a project on Jest gets `jest.mutation.config.js` in place of the
Vitest one, and its Stryker config passes the ES modules flag to the processes that run the specs.

To move: `npm i -D @stryker-mutator/core @stryker-mutator/vitest-runner` (`jest-runner` on Jest),
copy `stryker.config.mjs` and `vitest.mutation.config.ts` or `jest.mutation.config.js` from a
freshly initialised project (or run `init --force` on a copy and take the two files and the
`test:mutation` script), add the
`mutation` job to your pipeline from `pipeline/github/workflows/ci.yml` or
`pipeline/gitlab/.gitlab-ci.yml`, list `vitest.mutation.config.ts` under `vitest.config` of
`knip.json`, and add `.stryker-tmp/` and `/reports/mutation/` to `.gitignore`. Run
`npm run test:mutation` once: a context under 80 names the rules its tests do not state.

**Six rules of `@ddd-ts-kit/eslint-plugin` hold the shape of a test.** The testing skill asked
for it and nothing checked it: a test is named after the rule it proves, holds no logic, asserts an
outcome, asserts a refusal by its code, never by a snapshot, and every test runs. Each is a rule
of the architecture reference now, on every test file of the project (`*.spec.ts`, `*.test.ts`,
the `test/` of a context), read by ESLint alone: `test/no-only-no-skip` (no `.only`, `.skip`, `fit`,
`xit`, `xdescribe`, no `.skipIf` or `.runIf` on a constant), `test/title-states-a-rule` (the title of an `it`
in lower case, what the subject does, after the rows and the criterion it cites, never `should`,
`test`, `works` nor a method or a class; a `describe` named after the unit),
`test/no-logic` (no `if`, `switch`, ternary, loop or `try` in a test), `test/assertion-present`
(an `expect`, an `expect...` or `assert...` helper, or `thenEvents`, `thenError`, `thenState` in
every test; `it('title')` without a body written `it.todo`), `test/refusal-by-code` (`toThrow`
with a message, a regular expression, a class or nothing reported in the specs of the model and of
the application, not in those of the adapters and of the platform; `thenError`, `expectRefusal`,
`rejects.toMatchObject({ code })` and `expectProblem` instead, and `rejects.toBe(outage)` for a
failure the test injected) and
`test/no-snapshot`. `ddd-ts-kit rules` lists them as checked by the plugin, `ddd-ts-kit explain`
explains each, the config sets their severity under `rules`. The `it.todo` left in a spec was
already a marker `ddd-ts-kit todo` lists and `story --gate close` refuses while it belongs to the
story: the testing strategy and the skill now say so. The example application and the templates
follow the six rules; the rules of the agents on tests (`.claude/rules/tests.md`,
`.github/instructions/tests.instructions.md`) name them.

To move: run `npm run lint`. `test/no-only-no-skip` and `test/no-snapshot` are errors, as nothing
legitimate trips them; the four rules that read what a test says, `test/title-states-a-rule`,
`test/no-logic`, `test/assertion-present` and `test/refusal-by-code`, are warnings until 0.90.0,
listed by `ddd-ts-kit lint` after its report without failing it. Rename a title that says
`should` or names a method, move a loop to an `it.each` and a decision to a builder or a fake,
replace a `toThrow('message')` by the code of the refusal, and write `it.todo` where a test has
no body. A project that wants none of a rule sets it to `off` under `rules` of
`ddd-ts-kit.config.json`.

**A pull request gets a reading of its mutation score, the night keeps the whole measure.** The
pipelines of GitHub and GitLab get a `mutation-changed` job on a pull or merge request: it reuses
the report of the last night for what the change leaves alone (Stryker's incremental mode, turned
on by `governedMutation()` when `DDD_TS_KIT_MUTATION_SINCE` names the merge base of the change,
the results kept in `reports/mutation/incremental.json` beside the report), runs everything again
when the change touches code the tests lean on and Stryker does not diff (a fake, a builder, a
world, the platform, a dependency), and lists the survivors of the files the change touched:
`ddd-ts-kit mutation` reads the same variable (`--changed <ref>` says it by hand) and exits 0
whatever the scores, a reading and never a gate, so that `npm run test:mutation` is the one script
of the night and of a pull request. `ddd-ts-kit mutation --survivors` lists every survivor of the
report, where, what mutator and what the code became. `test/mutation-governed` also refuses `incremental` and `force` written by
hand.

To move: add the `mutation-changed` job to your pipeline from `pipeline/github/workflows/ci.yml` or
`pipeline/gitlab/.gitlab-ci.yml`; nothing else changes, the Stryker config spreads
`governedMutation()` already.

**The invariants of a value object are stated as properties, with fast-check.** `fast-check` joins
the development dependencies with the first property (`npm i -D fast-check`, under Vitest as under
Jest: a project without a property carries no dead dependency); `fc.assert(fc.property(..))` is an
assertion for `test/assertion-present`; and the spec `generate value-object` writes ends with a
planned rule, `keeps its invariants for any value a generator can produce, as a property`, to remind
of it. A property states a law of the model once and checks it on generated values, the failing one
printed with its seed and shrunk to the smallest: two ranges overlap in both directions or in none,
a slot is held at least until it ends, a parse then a format gives the value back. The example
states four on its ranges and slots. A property is for a law, an invariant, a symmetry, a round trip,
an idempotence; the orchestration of a use case is stated by its scenarios. The testing skill and
the testing strategy say when and how.

To move: `npm i -D fast-check`, then state the first law a value object of yours holds for every
value.

**An erasure now reaches beyond the database the platform holds: `privacy:erase` announces
`privacy.data-subject.erased` through the outbox once every copy is erased, `generate
erasure-handler <context>` writes the idempotent handler of a context that erases its own copy, and
an integration event says which fields of its payload are personal, and whose.** The event is
`dataSubjectErasedV1` of `@ddd-ts-kit/kernel`, version 1, `{ subjectId, erasedAt }`:
the id of the person and nobody else, the operator staying in the audit trail that the correlation id
of the event leads to, a name or an email refused at `create` (`InvalidDataSubjectErasedError`). It lives
in the kernel because the application layer of every context handles it, and it is shaped as a
definition of `@ddd-ts-kit/events`, so that the registry, the catalog, AsyncAPI, `on`, `consume`,
`@IntegrationEventHandler` and the container take it as any other. A generated project with
`--privacy on` publishes it at the end of `runErasure`, once per tenant with shared tables, never
after a failed erasure, and lists it in its event catalog and AsyncAPI document with the contexts
that consume it. `generate erasure-handler <context>` writes
`application/integration/handlers/data-subject-erased.integration-handler.ts` over the
`<Context>PersonalDataErasure` of the context, its spec on the fake, and its subscription under the
consumer name `<context>.data-subject-erased`: the decorator in the declared style, the module file
of an explicit context, the hand-wired platform with the adapter wrapped as any other (in a
transaction behind a broker); it refuses a context that has no erasure yet. `defineIntegrationEvent`
takes `personal: { subject, fields }`, checked against the fields the payload schema documents (no
field, a field twice, a personal subject or an unknown path is refused), written by the catalog
under the payload and by AsyncAPI as `x-personal-data` on the message. The events, kernel and CLI
READMEs, the concept page and its diagram, the proposal and the persistence and integration event
skills say it, in English and in French.

**The mutation score holds the application layer too, at a floor of its own.** `governedMutation()`
mutates the application layer of every context beside its domain, at its level and in the modules
of its model, and `ddd-ts-kit mutation` scores each layer of each context against its floor: the
`mutation` key of `ddd-ts-kit.config.json` takes `"application"` beside `"domain"`, 75 by the
reference, five below the domain as the coverage reference steps down from one layer to the next,
and lowering it is a recorded deviation (`"what": "mutation.application"`). The use cases hold
rules the domain does not: the permission a command requires, the idempotence of a handler, the
event it publishes, the refusal it relays; a survivor there is a rule no test states as much as in
an aggregate. On the example the application layer scores 95.7, its lowest context 93.5, and the
run grows by twenty seconds: the initial test run is what the night pays for, not the mutants.

To move: nothing, unless a context sits under 75 on its application layer: `npm run test:mutation`
names the survivors to read, a test to write for each rule, or a deviation to record.

**The audit trail of a generated project on Prisma or TypeORM is kept in its database, no longer in
the memory of the process: `@ddd-ts-kit/audit/prisma` and `@ddd-ts-kit/audit/typeorm` give
`PrismaAuditTrail` and `TypeOrmAuditTrail`, held to the same contract as the Knex and Drizzle
stores.** Until now `--orm prisma` and `--orm typeorm` started on an `InMemoryAuditTrail` behind a
`TODO(platform)`, so the proof of every command, decision, erasure, export and purge was lost when
the process stopped. The four stores share one PostgreSQL implementation (the hash chain, the head
locked per chain, the entries written at the commit of the unit of work). `auditPrismaModels(schema)`
gives the two Prisma models and `auditEntities({ schema })` the two TypeORM entities; their specs
prove that, created by the migrations of a project, they give the columns, the keys and the
indexes of `createAuditTables`. On Prisma the statements are raw ones on the client of the unit of
work, an append inside a transaction takes a savepoint, a failure of the database comes back with
its SQLSTATE as `code`, and the reader asks PostgreSQL for the instant in UTC, since the adapter of
pg reads a `timestamptz` without the offset of the session (the shared reader does so for every
store). `init --audit on` with Prisma or TypeORM writes the models in `prisma/schema.prisma` (the
`audit` schema added to the datasource) or the entities in `schema.ts`, binds the store in
`create-audit.ts`, adds `npm run db:audit-guard` for the append-only guard to paste in a
migration, and the test databases install that guard and leave the trail out of `reset()`.

To move: a project on Prisma or TypeORM with `--audit on` runs `init --force` to get the store, then
generates a migration for the two tables and adds one holding what `npm run db:audit-guard`
prints.

**Each spec file is held to the time budget of its level.** The reporter of the test runner the kit
ships, `@ddd-ts-kit/testing/budget/vitest` and `@ddd-ts-kit/testing/budget/jest`, named in the runner
config `init` writes and passed with `--reporter` where the pipeline names its reporters, reads the
`budget` key of `ddd-ts-kit.config.json`, five seconds for a unit spec file and thirty for an
integration spec file by the reference, names the slowest spec of each level at the end of every run,
and warns when a spec file took more than its budget, its tests and hooks timed, the loading of its modules left out; `"enforce": true` under `budget` makes it fail the run, once the measures of a project are stable, since a duration depends on the load of the machine as much as on the spec. A unit
spec of a context runs the model and the use cases on fakes; an integration spec of a context, and a
spec of the platform, opens a database or reaches a server; the specs of the application outside the
contexts (end to end, acceptance, architecture) are not held. A slow spec hides a world rebuilt per
test, I/O behind a fake, or a wait: lowering a budget is free, raising one above the reference is a
recorded deviation (`"what": "budget.unit"`), and a budget that is no duration is reported by
`config/valid`. On the example, the slowest unit spec takes 1.6 seconds and the slowest integration
spec 11, under load.

To move: name the reporter in your runner config, `reporters: ['default', '@ddd-ts-kit/testing/budget/vitest']`
(or `budget/jest`), and in the commands of your pipeline that pass `--reporter`.

**The oldest entries of the audit trail leave the database for the file storage, verified and
anchored: `archiveBefore(date, { files, clock })` on the four SQL stores and on
`InMemoryAuditTrail`, and a generated project archives every month what is older than the twelve
whole months it keeps online.** Each entry keeps the identifiers of a person, and a trail grows
for as long as the system lives (GDPR article 5(1)(e)). For each chain, in one transaction
holding its head, the entries after the last archive and older than the date are verified from
the anchor of the archive before them, written to one file (`audit-archives/<chain>/<from>-<to>.ndjson`,
one canonical JSON per line), recorded in the new `audit_archives` table with their last hash
and the SHA-256 of the file, then deleted: the guard of the trail lets a `DELETE` through only
for entries an archive covers, and refuses any change to the archives. A chain that does not
verify is refused (`AuditArchiveRefusedError`) and keeps every entry. `archivesOf(chain)` lists
the archives, `verifyArchive(text, archive, previous)` checks a file again, and `verifyChain`
takes `after`, the anchor the entries left in the database start from. `ArchiveAuditEntries` is
the scheduled job; `init` registers it as `audit.archive` (first day of the month, 04:00 UTC,
`JOB_AUDIT_ARCHIVE_ENABLED=false` switches it off) when the trail is in a database and the
project keeps files in a storage, and declares the archives with the rest of the trail on the
four ORMs. Archiving moves, it does not erase: how long the files are kept is the controller's
decision.

To move: a trail created before this version adds the archives once, in a migration:
`addAuditArchives(knex, { schema: 'audit' })` on Knex; on Drizzle, Prisma and TypeORM, `init
--force` declares the table, the migration of the ORM creates it, and a migration of your own
runs the statements of `auditArchiveUpgradeStatements('audit')` (the guard that lets archived
entries go, and the guard of the archives). Until then, `archiveBefore` fails on the missing
table and the job reports the failed run.

**In a context wired by hand (`--di manual`, `--di nest`), `generate repository` no longer creates
the repository in the module file: the first `generate command --aggregate` that needs it does, and
the next one finds it there.** Until now the module file of a context with a repository and no
command yet held a constant nothing read, and its import, which the lint of the project refused
(`no-unused-vars`). `declarations/port-adapter-wired` agrees: an adapter whose port no class needs
yet (no file outside the infrastructure and the tests names it, but the one that declares it) is not
reported, since nothing misses it at run time.

To move: nothing. A module file written by an earlier version keeps its constant; the next command
on the same aggregate finds it and adds nothing.

**What a table keeps of a person can now be kept for a set time: `personalFields` takes a
`retention`, the erasure adapters of the four ORMs purge what outlived it, and a generated project
runs that purge every night, audited.** `retention: { after, days | months | years }` counts the
period from a date column of the row that is not personal data, one positive unit (refused
otherwise); a row whose date is empty never expires. The kernel adds the port
`PersonalDataRetention` (`purgeExpired(now)`), `purgeExpiredPersonalData(now, retentions)`, which
runs every copy at one instant and answers the rows each reached, `expiredBefore` and
`isPersonalDataRetention`; `InMemoryPersonalData` implements it, and
`personalDataRetentionContract` of `@ddd-ts-kit/testing` holds every adapter to it. The erasure
adapters of Knex, Drizzle, Prisma and TypeORM implement `purgeExpired` from the same declarations,
as the declaration says, files first, in the tenant of the work or in every tenant when the work
names none: the one write of the kit across tenants, chosen because a tenant left out of a list
would keep what it should not, bounded to an erasure by the date of the row, and written in the
multitenancy page. `auditedPersonalDataRetention` of `@ddd-ts-kit/audit` records each purge (`data-access`,
`personal-data:purge`, the context, `changes: { rows }`, no person). `generate repository ...
--personal ... --retention <column>:<n><d|m|y>` writes the retention in the declaration, adds a
column that dates the end of the relation to the storage as a nullable timestamp, empty while it
lasts (it refuses `registered_at` and the other columns the table keeps for itself: counted from the
registration, the purge would erase people who are still customers), and proves the purge in the
generated spec. `init --privacy on` writes `src/platform/privacy/run-purge.ts`, schedules
`privacy.purge-expired` every night at 03:00 UTC (the privacy module on tsyringe, the platform wired
by hand), switched off by `JOB_PRIVACY_PURGE_EXPIRED_ENABLED=false`, and the script `privacy:purge`.
The concept page, the kernel, audit, ORM and CLI READMEs, the proposal and the skills say it, in
English and in French.

To move: `init --force` on a project with `--privacy on` writes the purge runner, the job and the
script; a declaration without `retention` purges nothing.

**`ddd-ts-kit docs` writes the register of personal data from the code: a Personal data section in
each `CONTEXT.md`, and with `--privacy on` the file `docs/privacy/register.md`, held to the code by
`docs --check`.** It reads every `personalFields` call of `infrastructure/persistence/*.personal-fields.ts`,
the one `generate repository --personal` writes or one written by hand (several per file), and the
`personal` option of the integration events. Each table is one row: the column that names the
person, the personal columns and files, what an erasure does (`pseudonymised`, `row deleted`), how
long the rows are kept (`36 months after ended_at`, or `until erased`); the columns are named as the
database names them on the four ORMs, a Drizzle or TypeORM declaration read back through the table it
names. The register adds the integration events that carry personal data and the contexts
downstream of their producer. It is not the record of processing activities of GDPR article 30:
the purposes, the lawful basis, the recipients outside the system and what the code does not purge
are sections around the markers that the controller writes and `docs` keeps.

To move: nothing to do. The next `npx ddd-ts-kit docs` (or `generate`) of a project with
`stack.privacy: "on"` creates `docs/privacy/register.md`, and adds the Personal data section to the
`CONTEXT.md` of each context that declares personal data; commit both, `docs --check` holds them
from then on.

**`ddd-ts-kit check` holds a project whose `stack.privacy` is `on` to its declarations of personal
data, with five new rules, all warnings: `privacy/declared-field`, `privacy/event-payload-declared`,
`privacy/erasure-reaches-copies`, `privacy/subject-is-opaque` and `privacy/no-personal-data-in-logs`.**
The erasure, the export, the retention and the register read the `personalFields` declarations and
the `personal` option of the integration events, never the columns: a copy of a person nobody
declared is a copy nobody erases, and nothing failed until now.

- `privacy/declared-field`: a column of a table of a context (Knex, Drizzle, TypeORM, and the Prisma
  models in the schema of the context) whose name holds a word of the personal vocabulary and that
  no declaration of its context names.
- `privacy/event-payload-declared`: a field of the payload of an integration event named like
  personal data that its `personal` option does not list.
- `privacy/erasure-reaches-copies`: a context that consumes an event carrying personal data (a
  handler, a projection, a process manager) and declares no `PersonalDataErasure` and handles no
  `privacy.data-subject.erased`.
- `privacy/subject-is-opaque`: the subject of a declaration or of an event that is personal data
  itself, or one of its personal fields.
- `privacy/no-personal-data-in-logs`: a call to the logger or to the metrics that names a declared
  personal field.

The identity preset declares what it keeps of people when `stack.privacy` is `on`: the address and
the name of an account (pseudonymised when the person is erased) and the address an invitation was
sent to (the row deleted thirty days after the invitation expired, by the nightly purge), with the
erasure and the export of the context written and listed in the platform, not confined to a tenant
since its tables belong to none.

The vocabulary is the one of the kit (`email`, `phone`, `first_name`, `birth_date`, `address`,
`iban`, `ip_address` and the others listed in the configuration reference); the new config key
`privacy`, `{ "vocabulary": [...], "allow": [...] }`, adds the words of the business and removes a
word that never names a person in the project. A project with `stack.privacy` off, or whose config
predates the choice, is not judged.

To move: nothing blocks. `npx ddd-ts-kit check --rule privacy/declared-field` (and the four others)
lists what to take up: declare the column (`generate repository ... --personal`), list the field in
`personal: { subject, fields }`, erase the copy (`generate erasure-handler` for a service of its own),
or record a column that holds nothing of a person, `// ddd-ts-kit-disable-next-line
privacy/declared-field -- ADR-NNNN: <why>` or a word of `privacy.allow`. The rules stay warnings:
they read names, never contents, so a column `address` of a warehouse is reported as well as the
address of a person; no later version turns them into errors. A team that wants them blocking sets
`"rules": { "privacy/declared-field": "error" }` in ddd-ts-kit.config.json, rule by rule.

**The monthly archive of the audit trail runs by default only when the files of the project are in
an object store, and no entry leaves the database before its file reads back from the storage as it
was written.** An archive removes the entries from the database; with `--storage local`, the default
of `init`, the files are on the disk of the server, which a redeployment may wipe and a backup may
not reach, and the proof of who did what would be lost a year after going live. A generated project
with `--storage s3` keeps the job on (`JOB_AUDIT_ARCHIVE_ENABLED=false` switches it off); one with
`--storage local` writes it off, and `JOB_AUDIT_ARCHIVE_ENABLED=true` switches it on once that disk
is durable and backed up, which `job-settings.ts` says next to the line. `archiveBefore` of the
four SQL stores and of `InMemoryAuditTrail` reads each file back and checks its digest before the
entries are removed: a storage that did not keep it is refused with the new
`AuditArchiveNotStoredError`, and the trail keeps every entry.

To move: a project generated with `--storage local` by the previous version has the job on; change
its line of `src/platform/jobs/job-settings.ts` to
`'audit.archive': { enabled: environment['JOB_AUDIT_ARCHIVE_ENABLED'] === 'true' }`, or keep it on
where the files already land on a durable, backed-up disk.

**The scheduling example declares what it keeps of people and erases and exports it through the
ports of the kit: `personalFields` in each context, a `PersonalDataErasure` and a
`PersonalDataExport` per context over the adapters of `@ddd-ts-kit/knex`, `eraseDataSubject` and
`exportDataSubject` of the kernel, and the register and the privacy rules on.** The persons of
identity and the contacts of notification are deleted, the notes, the cancellation reasons, the
documents and the copied names of scheduling pseudonymised; notification keeps its own erasure,
which deletes a contact under a stamp so that a redelivered announcement does not bring the address
back. The hand-written erasure engine of the example is gone, its platform folder is
`src/platform/privacy/`, `npm run erase:patient` becomes `npm run privacy:erase`, and `npm run
privacy:export` hands over one dated document of what every context keeps of a person, every
handover audited. `identity.person.registered` and `identity.practice.member-added` declare their
personal fields, so the event catalog and AsyncAPI say so; `docs/privacy/register.md` is generated,
with the sections a controller writes filled in as an illustration.

To move: nothing for a project. For a reader of the example: run `npm run privacy:erase` where
`npm run erase:patient` was run; the report names each copy by its context (`identity`,
`notification`, `scheduling`) and counts the rows reached.

**The tests are read back as a document: `ddd-ts-kit docs` writes `docs/behaviour/`, one page per
context of what its tests state.** Each page lists, in the words of the test titles, the rules of
the context grouped as the specs group them (`describe` and `it`, a table of cases as one rule), with
the role of each spec (`slot (value object), in calendars`), a planned rule (`it.todo`) and a spec
put aside said so, and the counts; `docs/behaviour/application.md` does the same for the specs
outside the contexts (end to end, acceptance, architecture) and `docs/behaviour/README.md` indexes
them. `npm run docs:generate` writes them with the other generated documents, the pre-commit hook `init` writes regenerates and adds them when a spec is staged, with `ddd-ts-kit docs --behaviour`, which writes those pages alone, and `docs --check` holds them
current, so a spec whose title changed never reaches the trunk without its page. This
is the reading the business asks of Gherkin, without a second language to keep in step: the title of
a test, which `test/title-states-a-rule` makes a rule, is the sentence. Under `generate --local-only`
the pages are left to the trunk, as every shared file is.

To move: run `npm run docs:generate` once and commit `docs/behaviour/`; add the `behaviour pages`
job to the `pre-commit` of your `lefthook.yml` from `pipeline/lefthook.yml`.

## 0.88.0

**The code list and the permission set of a context sit at its root: `<context>.codes.ts` and `<context>.permissions.ts`.** They are one per context, whatever its modules, so they now sit next to `CONTEXT.md` and `<context>.declarations.ts` instead of `domain/errors/codes.ts` and `application/authorization/<context>.permissions.ts`. `domain/errors/` holds the refusal classes, `application/authorization/` the policies, and a folder that held the code list or the permission set alone is gone. In a context divided into modules, `domain/` and `application/` now hold nothing but their modules. Every rule reads the two files as it read them in their role folder: `<context>.codes.ts` is the code list of the domain for `errors/*`, `naming/suffix` and the layer rules, `<context>.permissions.ts` the permission set of the application for `authz/*`. `ddd-ts-kit check`, the ESLint plugin and the generated `.dependency-cruiser.cjs` follow (the domain may import the code list of its context, the application both files). The generators, the templates, the identity preset and `error-factories` write them at the root, and knip is told of the code types as `src/contexts/*/*.codes.ts`, and also where 0.86 and 0.87 kept them as long as one context still holds its list there (`init`, `generate` and `context-layout` keep the two patterns in step with the tree). `ddd-ts-kit context-layout [<context>...] [--dry-run]` is new: it moves the two files of every context, or of the ones named, from where 0.86 and 0.87 wrote them to the root, rewrites every import of them under the source root, `test/` and `scripts/`, removes a role folder the move leaves empty, writes again what derives from the tree (`.dependency-cruiser.cjs`, the generated declarations) and tells knip of the code lists where they now are; it says each file it wrote, `--dry-run` included.

To move: run `npx ddd-ts-kit context-layout`, then the formatter, the checks and the tests, and commit the result. The generated `.dependency-cruiser.cjs` changes with this version, and `npm run depcruise` checks it first: `npx ddd-ts-kit depcruise-config --write`, `context-layout` or any `generate` writes it again. Beyond that file, upgrading alone fails nothing: for one minor version, a code list or a permission set still where 0.86 and 0.87 wrote it is accepted. `ddd-ts-kit check` reports it as a warning of `tree/closed` (exit 0) that names the command, and the generators and `init --force` keep writing it where it is, the imports they write included. A file both at the root and in its earlier place is an error. A later minor version reports the earlier places as errors.

**A module of the model holds its own layers: `<module>/domain/`, `<module>/application/`, `<module>/infrastructure/`, `<module>/presentation/`, and its specs sit in `test/unit/<module>/`.** In a context divided into modules, everything about one part of the model, its model, its use cases, its adapters and its routes, is now under one folder, instead of `domain/<module>/` and `application/<module>/` with the adapters, routes and specs left organised by technique. What every module shares stays at the level of the context: `CONTEXT.md`, `<context>.codes.ts`, `<context>.permissions.ts`, the generated declarations, `published-language/`, the schema, tables and migrations of its database (the `*.schema.ts` of `infrastructure/persistence/` that are no row schema), its route groups with `guards/` and `shared/`, and `test/fakes/`, `test/builders/` and `test/worlds/`. `ddd-ts-kit check`, the ESLint plugin (its layer rules and the globs of its preset), the generated `.dependency-cruiser.cjs`, the coverage of `@ddd-ts-kit/testing` (each layer of each module held to its threshold), `discoverContext` of `@ddd-ts-kit/di`, the generated declarations (`<module>/<layer>/<layer>.declarations.ts`) and the guard of the plugin read the new layout; every rule reads a file of a module as the same file outside one. `generate ... --module <module>` writes the files of every layer into the module and each spec into the module of the file it is named after, and refuses a file of a layer without `--module` in a context that declares modules. `move-to-module` takes files of any layer and specs, and the specs named after a moved file follow it. `module/complete` reports a file of a layer outside every module and a spec left at the level of the context while its subject sits in a module. A folder at the root of a context that the config does not declare is reported by `tree/closed`, whose fix names `generate module`.

The coverage of `@ddd-ts-kit/testing` now holds each layer of each module to its floor on its own (`calendars/domain/`, `waitlist/domain/`), where 0.86 and 0.87 measured `domain/` of the context as one, so a module with few specs no longer hides behind a well tested one: a project whose pipeline passed may fail the coverage of one module right after `context-layout`. Run the coverage once after the move and write the specs of the layer it names; the floors themselves stay those of the `coverage` key of `ddd-ts-kit.config.json`, the same for every context and module (Jest sums a threshold over one folder, so a layer of a module cannot be summed with the same layer of the context).

To move: run `npx ddd-ts-kit context-layout`, then the formatter, the checks and the tests, and commit the result. The command moves each module from `domain/<module>/` and `application/<module>/` to its folder, and each adapter, route and spec left at the level of the context to the module of what it imports (a spec to the module of the file it is named after, a file that imports nothing of a module to the module of the files that import it), every import of them under the source root, `test/` and `scripts/` following; a file whose imports name two modules, or none, is listed and stays where it is. For one minor version, a module still where 0.86 and 0.87 put it is read and reported as a warning of `module/complete` that names the command, but the generators refuse to write in such a context until it is moved: a file written in the layout of today would sit apart from the rest of its module.

**A study of the velocity of the build, the checks and the tests, with its measures and its plan.**
The proposal page `docs/proposals/build-and-test-velocity.md` (and its French page) measures
where the time and the memory of this repository go, on a workstation and in the pipeline, tests
the levers of Vitest, ESLint, Oxlint, the native compiler and the package managers on this tree,
summarizes what other teams published about orchestrators, package managers, test selection and
GitHub Actions, and ends with a plan in order of gain per cost: fewer jobs per pipeline run and
the heavy families narrowed on a pull request, the compile matrix of five spec files in
parallel, half the cores and `related` tests before a push, the ESLint content cache, the type
check of the specs in parallel; Oxlint and arm64 runners to try; pnpm not now; no orchestrator.
Nothing of the pipeline or of the templates changes in this pull request.

## 0.87.0

**`S3FileStorage.put` stores a file larger than one part.** The SDK read the `size` of the
inspection the content streams through, the bytes counted so far, as the length of the whole
content: once every part was sent, a file larger than `partSize` (8 MiB by default) was refused
with `Expected 0 part(s) but uploaded 3 part(s)` and its upload aborted. A smaller file, sent in
one request, was not affected.

**The flush of `PinoLogger` resolves with the pretty format, in a process with nothing else pending.**
Pino does not let the worker thread of a transport (`pino-pretty`) keep a process alive, so its
answer to a flush did not either: at shutdown, once everything else had closed, the process exited
before `flush()` resolved, and what came after it never ran. `app.stop()` flushes the logger last,
so it never resolved, and a program that awaited it at the top level ended with exit code 13. A
flush now keeps the process alive while it runs, ten seconds at most. The JSON format was not
affected.

**In the declared style, the declarations of a context are written per layer: a role folder holds its role files and nothing else.** With `"stack.assembly": "barrel"`, `generate`, `docs` and `npm run dev` write one `<layer>.declarations.ts` directly in each layer of a context that holds a declared role file, `application/application.declarations.ts`, `infrastructure/infrastructure.declarations.ts` and `presentation/presentation.declarations.ts`, and the same in each module of the model (`application/<module>/application.declarations.ts`), instead of one `<folder>.declarations.ts` in every role folder. A folder that held one job, one adapter or two use cases no longer holds a generated file beside them, and a context reads as its role files. `<context>.declarations.ts` still re-exports these files, so the composition root, `contextModule(...)` and the worlds of the tests import it as before. Each file keeps the same content, for its whole layer: the imports, one `export *` per role file sorted by path, then the `injected(Class, [Tokens])` of the classes that take something. `declarations/barrel-current` compares the files of the layers and reports the `<folder>.declarations.ts` of a role folder left next to them; the guard of the plugin, `tree/closed`, `clean/one-export-per-file`, `clean/file-size` (of `ddd-ts-kit check` and of the ESLint plugin, which now leaves out every generated declarations file of a context), the commit size and `merge-trunk` treat the layer files as generated, like the others. Under `"stack.assembly": "discovery"` nothing changes.

To move: run `npx ddd-ts-kit docs` (or any `generate` without `--local-only`, or `npm run dev`), which writes the declarations of each layer, deletes the files of the role folders and rewrites `<context>.declarations.ts` as their summary, and commit the result. Upgrading alone fails nothing: for one minor version, a context still declared in one file per role folder, exactly as 0.85 and 0.86 would write them for the current role files and constructors, is accepted. `ddd-ts-kit check` reports it as a warning of `declarations/barrel-current` (exit 0) that says how to move, `docs --check` passes and prints the same warning, and `generate --local-only` keeps it in that layout, declaring there a role file it writes as 0.86 would, and says so in a note. The single `<context>.declarations.ts` of 0.84 is still accepted in the same way, and `generate --local-only` now keeps it as well when it writes a role file in its context, where it moved the context before. A later minor version reports both as errors.

## 0.86.0

**An erasure of a data subject leaves a dated entry in the audit trail.** `auditedSubjectKeys(keys, trail, { scope, clock, ids })` of `@ddd-ts-kit/audit` wraps a `SubjectKeyStore`: every `erase`, from a script, a command or a job, writes an entry with category `data-access`, action `personal-data:erase` (`SUBJECT_ERASURE_ACTION`), the subject as a `data-subject` resource, `keyDestroyed: true` or `false` in `changes`, and the actor and date of the execution scope; `keyFor` and `find` pass through. The key is destroyed first and the entry written after: an entry never states an erasure that did not happen, and when it cannot be written the erasure fails and is run again, which records that no key was left at a later date. An erasure outside an execution context is refused before any key is touched; a failure of the store is recorded as `failed`, with the `code` of a `DomainError` or `UNEXPECTED_ERROR`, and `onLostRecord` is told when that entry is lost too. The example binds the wrapped store and `npm run erase:patient -- <patientId> <operatorId>` writes the entry, with the operator as actor and the origin `cli`; the operator is required, so that the proof names a person, and an id that destroys no key and that no person of any network has is a mistyped one, refused before the rebuilds after a lookup under an elevation the trail records; the key comes first, the record after; a value that is not an opaque identifier (a name, an email) is refused before any key is touched or any entry written.

To move: bind the key store wrapped by `auditedSubjectKeys` where the platform binds `SubjectKeyStore`, and run a script that erases inside `ExecutionScope.run`, with the operator as actor.

**`generate module <context> <module>` declares a module of the model, and `--module <module>` makes every `generate` write into it.** `generate module` writes the module in `contexts.<context>.modules` of the config, its row in the `## Modules` section of `CONTEXT.md` (the section is created when absent) with `--purpose "<one sentence>"`, the `--term` rows of the glossary, and `--classification` when the subdomain it holds differs from its context; run again, it adds what is missing. With `--module`, the files a kind writes under `domain/` and `application/` land in the module, the files it reads (an existing aggregate, an event, a port) are found in whatever module holds them, a file of a use case already in a module is written with it, and the imports it writes name where they are; a `--module` that would split a use case between two modules is refused; the code list and the permission set stay at the level of the context. In a context that declares modules, a kind that would write a file of `domain/` or `application/` without `--module` writes nothing and answers with the list of the modules and the same command with `--module`.

To move: nothing for a context without modules. In a context that declares some, add `--module <module>` to the `generate` commands of scripts and slice plans.

**Two guides: a handler with many dependencies, and a cycle between two contexts.** `docs/guides/many-dependencies.md` reads constructor over-injection as a smell, not a rule (Seemann): an order of diagnosis where each remedy has its place in the tree (a bus middleware or a decorator, a domain event handler, a projection, a process manager, one port named in the language, a domain service, or two use cases), and why the kit adds neither a maximum of dependencies nor an `application/services/` role. `docs/guides/cycle-between-contexts.md` asks three questions before merging two contexts that need each other: one language (then one context divided into modules of the model), one direction as an integration event, a missing concept; it says that refusing the cycle is a choice of the kit and that Partnership is a relationship between teams. The `architecture-reviewer` agent walks both: for a constructor with many dependencies it names the remedy that applies, never a count, and in a context with modules it checks that each module is named in the language and holds no second one. The skills `bounded-contexts`, `context-map`, `scaffold`, `use-case` and `wiring` say when to divide a context into modules and how to generate into them.

**A bounded context can be divided into modules of the model: one folder directly under `domain/` and `application/`, declared in `contexts.<name>.modules`.** A context too large to read whose language stays one is divided into parts of one model (Evans, Modules), never into sub-contexts, which no reference publication defines. A module holds the role folders of the canonical tree, unchanged: `domain/<module>/aggregates/`, `application/<module>/commands/<use-case>/`; `infrastructure/`, `presentation/`, `test/` and `published-language/` keep their layout, and `domain/errors/codes.ts`, `application/authorization/<context>.permissions.ts`, the generated `<context>.declarations.ts` and `CONTEXT.md` stay at the level of the context. The config may give a module the classification of the subdomain it holds (`"modules": { "waitlist": { "classification": "supporting" } }`). `ddd-ts-kit check` and the ESLint plugin read a file of a declared module as the same file outside one, so every rule keeps its meaning; `tree/closed` still reports a folder that is neither a role folder nor a declared module, and its fix names `generate module`. Three rules join: `module/declared` (error: a module is named with terms of the glossary of its context, never a technical word, and has a row in a new `## Modules` section of `CONTEXT.md`), `module/complete` (warning: a file of `domain/` or `application/` left outside every module once a context declares some) and `module/no-cycle` (warning: the imports between the modules of one context form no cycle). `ddd-ts-kit docs`, `describe` and `error-factories` read the role folders of every declared module, as `check` does, the generated declarations get one `<folder>.declarations.ts` per role folder of a module, and `discoverContext` of `@ddd-ts-kit/di` reads the modules in the generated `<context>.dependencies.ts`, which names them under discovery. A context that declares no module sees no change. See `docs/concepts/modules.md`.

To move: nothing for a context without modules. To divide one, follow "Adopting modules, step by step" of `docs/concepts/modules.md`: `generate module`, then `move-to-module` one cluster per commit, and `npm run verify` after each.

**`ddd-ts-kit move-to-module <context> <module> <path>...` moves files of a context into a module of the model, with every import of them.** The paths are relative to the context, files or folders under `domain/` or `application/` (an aggregate, a use case folder); the module must be declared first (`generate module`, which the command names when it is not). Every import of a moved file is rewritten under the source root, `test/` and `scripts/`, by alias or relative path, the extension kept as written. `--dry-run` prints the plan, `--json` gives it as data, both with the generated files the move derived or deleted. The text of a moved file is carried as it is. The generated declarations are rewritten in the same run, every file of a folder moves (not only its sources), a path already in a module moves to the other one, and the folders the move empties go. Nothing is moved when a file of the same name is in the module already, when two files would land on one path, when another module holds a file of the same role and name, or when a file is not text. The checks and the tests come next.

To move: nothing; use it to divide a context into modules one cluster per commit, until `module/complete` warns no more.

**A guide closes the loop from a metric out of its band to the next story, and an incident
record becomes the origin of a fix.** `docs/guides/closing-the-loop.md` applies the last stage
of the AI-native SDLC playbook to a ddd-ts-kit project: the detection stays the team's
(deterministic, tested, outside the kit); the page gives the queries on the metrics the kit emits
for three breaches (the failure ratio of a use case per message from `use_case_total`, the age
of the oldest pending outbox record read from the `outbox` table, the absence of a successful run
of a job for two intervals from `scheduled_job_runs_total`), a `bands.yaml` on them with three
tiers (log; diagnose read-only with named tools; propose through an intent pull request or a
pre-approved runbook), what a stateless run needs, how a request from a chat channel enters the
loop, and what the kit does not do. A new template of the story skill, `incident-template.md`,
is written to `docs/architecture/incidents/<id>.md` (what was observed, the evidence, the cause
by business name, what was done, what is next); `story-scope <code> --kind fix --from` accepts
it as it is, and the locked regression spec of the fix story is the permanent test of the
incident.

**A story can write its specification without an owner, from an accepted intent, and a workflow
template runs it on the merge of the intent.** `/ddd-ts-kit:story <code> --headless <intent>`
runs phases 1 to 4 alone: every question that changes an artefact is written under
`## Open questions` of the story file with its recommended option taken provisionally and marked
`(provisional, headless)`, the rows, the design review and the acceptance are written and locked,
the build gate stays closed, and the pull request whose body is the list of questions is opened;
the owner answers in the review, and the build phase starts from the merged answers. A new
template, `pipeline/github/workflows/intent-to-spec.yml`, runs it on GitHub when a pull request
merged into the default branch turns an intent to `Status: accepted`: it installs the project,
Claude Code and the plugin, and runs `claude -p` with the `ANTHROPIC_API_KEY` secret, one story
per accepted intent. `init --ci-extras intent-to-spec` writes it (GitHub only, `ci.extras` of the config); the
team adds the secret. It was parsed, not executed on GitHub; opt-in and paid.

**An idea enters the kit as an intent, before any story.** A new skill, `/ddd-ts-kit:intent`,
brainstorms with whoever has the idea until it is concrete (the problem, the outcome, who and
what it touches, the constraints, what the author would observe), maps the affected systems on
`npx ddd-ts-kit list` when it runs inside the project, and writes
`docs/architecture/intents/<slug>.md` from a new template of the story skill
(`intent-template.md`) with `Status: draft`. It runs from Claude Code, Cowork or claude.ai with a
git connector, and the template is also filled by hand. The product owner accepts the intent by
setting `Status: accepted` in a pull request. The story skill reads it:
`story-scope <code> --from <intent>` records the origin, the `## Problem` and `## Proposed
outcome` of the intent seed `## Statement`, each constraint is listed as a question answered "by
the intent", the open questions join the owner's batch, and the acceptance lines are the first
draft of the criteria. The story workflow guide says where a story comes from, and the
methodology says it at step 7.

**A pull request is taken to green by `/ddd-ts-kit:pull-request <number>`.** From the worktree of
the story, the new skill sweeps the unresolved review comments and the failing checks of the
pull request, addresses each under the rules of the story (a change the design review did not
foresee becomes a `D<n>` decision, a request to weaken a check goes through the `deviation`
skill, a failing check is fixed in the code and never in the check, no force-push), replies to
each thread, pushes, waits for the checks, and repeats until the pull request is green and waits
only on the code owner; it then reports what was changed and what was declined and why. The
story skill names it as the step after `gh pr create`, when the owner asks for it.

**A review finding made twice becomes a line of `AGENTS.md`, at the close of a story.** The close
phase of the story skill applies the rule of two: a finding of the review of the branch that
repeats one already recorded for the project (the same rule id or the same remark in an earlier
file of `docs/architecture/reviews/`, or a `TODO(review)` marker) is written in the same branch as a
line under `## Mistakes seen here` of `AGENTS.md`, or as a rule of `ddd-ts-kit.config.json` when
the kit has one for it, so that the next session does not make it a third time.

**The findings of the review of a story are kept in its design review, and a commit made by an
agent can say so.** At the close of a story, the review of the branch is appended to
`docs/architecture/reviews/<code>.md` under `## Findings`, each finding with its pass, its
`file:line` and its outcome: fixed in `<commit>`, written as `TODO(review)`, or dismissed by
`ADR-<n>`. The record survives the pull request and a move between GitHub and GitLab, and the
rule of two reads it. A new key of the config, `commit.agentTrailer` (`false` by default): when
`true`, the story skill, the `context-builder` agent it briefs and the fix skill end each commit
they make with the trailer `Agent: <host> ddd-ts-kit@<plugin version> <agent name>`, and the
report of a story counts the commits made by an agent against those made by hand. Off by
default because many teams refuse attribution lines in commits; `config/valid` reports a value
that is not a boolean.

**A story records where it comes from and what built it, in `## Origin` of its file.** The story
template gains the block, three lines: `From:` (the intent, the ticket or the incident the story
comes from), `Built with:` (the version of the kit and of the plugin, the base and its commit) and
`Policies in force:` (the skills loaded at the design phase). The story skill fills it at phase 1
and repeats it at the top of the body of the pull request, so that the trunk links back to the
origin of each story. `npx ddd-ts-kit story <code> --gate close` has a new phase, `origin
recorded`: it exits 1 until the block holds its `From:` and `Built with:` lines.

To move: a story opened before this version adds `## Origin` to `docs/architecture/stories/<code>.md`
before its pull request; `npx ddd-ts-kit story <code>` says what the block lacks.

**The policies a story was designed under are named in its record.** At the design phase, the
story skill lists the policy skills it loaded (those of the plugin and the project's own under
`.claude/skills/`) on the `Policies in force:` line of `## Origin`, and writes in the section of a
row of the design review a line `Policies: <skill>: <what it imposed here>` when a policy changed
the design; two policies that contradict each other become a decision for the owner. The
`architecture-reviewer` agent reads those lines as part of its design review. Nothing new runs:
the skills already load; the record now says which ones did.

**The report of a story carries the evidence of its verification.** The story template gains
`### Verification` under `## Report`: the story skill pastes there the last lines of
`npm run verify`, of the acceptance run and of `story-check`, and writes `not verified:` for what
it could not run (a broker, a provider, a platform), so that the pull request shows what the
toolchain said and not only that it was run. `npx ddd-ts-kit story <code> --gate close` reads it:
the `report` phase is met only when the block names `npm run verify`.

To move: a story opened before this version adds `### Verification` under `## Report` before its
pull request; `npx ddd-ts-kit story <code>` says when it is missing.

**`story-scope` records what a story is and where it comes from.** `npx ddd-ts-kit story-scope
<code> --kind story|fix --from <file>`: `--kind` is `story` by default, or `fix` for a story built
behind the regression specs listed under `## Regression` of its file (the `fix` skill); `--from`
names an intent, `docs/architecture/intents/<slug>.md`, refused unless its header says
`Status: accepted`, or an incident record, `docs/architecture/incidents/<id>.md`, accepted as it
is. `.ddd-ts-kit/story.json` gains `kind` and, when given, `from` (relative to the project root),
both kept when the story resumes without them; while the story file does not exist, the `Next:`
line says that the story skill seeds its statement from the origin. `npx ddd-ts-kit story <code>`
reads a fix as one: its rows and their design are optional, its acceptance phase reads
`## Regression` (each spec listed must exist) instead of `test/acceptance/`, and no passing phase
is read.

**A fresh context verifies the behaviour of a story at its close.** A sixth agent,
`story-verifier`, read-only, is launched by the story skill at its close phase, after the
`architecture-reviewer`: it reads the design review and the report of the story, starts the
application the way the end-to-end tests do (the acceptance of the story, then the end-to-end
specs of the two nearest flows), calls the routes the specs leave unexercised when the project
starts without a service, and reports what it ran, what it saw, and every behaviour that does not
match the design or a `D<n>` decision. It fixes nothing: the session settles each mismatch before
the report. A host without the agents of the plugin skips it, and the report says so.

**`AGENTS.md` gains `## Verifying your work` and `## Mistakes seen here`, and the reviewer applies the rule of two.** The first section gives each verification command of the project with the lines it prints when it passes (`npm run verify` prints no line of its own; `0 errors, 0 warnings, 0 suppressions in N files.`; `Test Files N passed (N)`; `gate passing: met`; what prints nothing and exits 0), to run before reporting a task done, their last lines pasted, a failing check fixed in the code and never in the check, the threshold or the test. The second is the team's: a review finding or a `TODO(review)` made twice becomes one line there, or a rule of `ddd-ts-kit.config.json` when the kit has one. The `architecture-reviewer` agent reports a finding already recorded for the project (the same rule id, or the same remark on the same layer, in an earlier design review or as a marker) with the exact line to add there, or the config change; the `quality-gate` skill says the same. After the AI-native SDLC playbook of Anthropic.

To move: `npx ddd-ts-kit init --force` rewrites `AGENTS.md` from its template; or copy the two sections from a new project.

**An agent asks before editing a migration, the `Dockerfile`, `docker-compose.yml` or `docker/`.** The `ask` list `init` writes in `.claude/settings.json` gains the migrations of the ORM of the project (`Edit(./migrations/**)` with drizzle, knex and typeorm, `Edit(./prisma/migrations/**)` with prisma, nothing with a custom persistence or without one), `Edit(./Dockerfile)`, `Edit(./docker-compose.yml)` and `Edit(./docker/**)`: what reaches production otherwise than through the code is a decision of the project owner, the weak form of the change ticket the AI-native SDLC playbook of Anthropic asks for on a migration. The compose file reads `.env` at the root, which the deny list already covers, so no rule on `docker/.env*` is written. `ddd-ts-kit doctor` reports the missing ones as it does the others.

To move: `npx ddd-ts-kit init` adds them to an existing `.claude/settings.json`.

**`ddd-ts-kit docs` writes `CODEOWNERS` from the owners of the config.** `contexts.<name>.owners` names the owners of a context and `owners.platform` the platform owners in `ddd-ts-kit.config.json`; once one is set, `docs` writes `CODEOWNERS` at the root of the project (GitHub and GitLab both read it there) between `# ddd-ts-kit:code-owners` markers, from the ownership table of the team workflow guide: each context's tree and its `published-language/` to its owners, the consumers of that language named in a comment to ask as reviewers, `src/shared-kernel/` to the owners of every context that imports it, `src/platform/`, `src/main.ts`, the config, the pipeline files, `REVIEW.md`, `AGENTS.md` and `docs/adr/` to the platform owners. `docs --check` reports a stale file; a file the team wrote keeps its lines, the block appended after them; without any owner nothing is written. The separation of duties of the AI-native SDLC playbook of Anthropic, with the branch protection the pipeline documents.

To move: add the owners to the config, then `npx ddd-ts-kit docs` and commit `CODEOWNERS`.

**The regulated profile writes two hooks: a production gate and a change reference.** With `init --agent-profile regulated`, two small Node scripts under `.claude/hooks/`, registered under `hooks.PreToolUse` of `.claude/settings.json` and owned by the team: `production-gate.mjs` blocks, before it runs, a shell command that names the production environment of the project (`production`, a list at the top of the file) with a release action (`deploy`, `migrate`, `rollback`), exit code 2 with the reason to the agent, unless `RELEASE_APPROVAL="<approver> <change id>"` names who approved the release and the change it belongs to; `change-reference.mjs` asks, without blocking, before an edit of a migration (`migrations/`, `prisma/migrations/`) or of the containers (`docker/`, `Dockerfile`, `docker-compose.yml`), for a change reference the session then records as the trailer `Change: <id>` of the commit. Both explain themselves; `doctor` reports a missing file or registration. The trailer is read by people in the history; no command of the kit reads it yet. The two gates the AI-native SDLC playbook of Anthropic names for a regulated build, following the hooks reference of Claude Code read on 2026-10-23.

To move: `npx ddd-ts-kit init --agent-profile regulated` writes and registers them; edit the lists at the top of each file to your environments.

**`ddd-ts-kit init --agent-profile regulated` writes the permission profile of a regulated organisation.** Recorded as `agents.profile` in `ddd-ts-kit.config.json` (with or without `--force`; `--agent-profile none` removes it), the profile adds to `.claude/settings.json` the `sandbox` block of Claude Code: enabled, failing when the sandbox is unavailable, no unsandboxed retry, the npm registry and the git host of the project (read from `repository` of `package.json`, else from the `origin` remote) as the only hosts, the credential files (`~/.ssh`, `~/.aws`, `~/.config/gcloud`, `~/.azure`) and the usual secret variables denied to every sandboxed command; a key the project set is kept. `init` prints the block of managed settings a project file cannot set (`allowManagedHooksOnly`, `allowManagedPermissionRulesOnly`, `permissions.disableBypassPermissionsMode`, `strictKnownMarketplaces` with the marketplace of the kit, `requiredMinimumVersion`), for the platform team to paste, and `ddd-ts-kit doctor` reports a line of the block the settings lack. The key names were verified against the Claude Code documentation on 2026-10-23; the sandbox guide says what each line buys, in control terms, after the worked example of the AI-native SDLC playbook of Anthropic, and which lines Codex and Copilot have an equivalent for.

To move: `npx ddd-ts-kit init --agent-profile regulated`, then paste the printed block in the managed settings of Claude Code.

**`ddd-ts-kit init` writes `REVIEW.md`, the review policy every reviewer reads.** At the root of the project: the passes of a review (bugs, security with the kit's own list, compliance against the design review of the row, the acceptance of the story, the records of `docs/adr/` and the rules), what Important means, at most five nits (a recurring one becomes a line of `AGENTS.md` or a rule of the config), what is not reported (generated files, what `npm run verify` refuses). Written once, for the team to edit: `init --force` leaves it alone, `Edit(./REVIEW.md)` joins the `ask` list of `.claude/settings.json`, and `ddd-ts-kit doctor` reports a project without it (`guidance REVIEW.md: missing`, which `--strict` fails on). The `architecture-reviewer` agent reads it on top of its method and tags each finding with its pass. The file is the review policy of the AI-native SDLC playbook of Anthropic, with the kit's lists.

To move: `npx ddd-ts-kit init` writes `REVIEW.md` and adds the permission; edit the file to your policy.

**The pre-commit hook scans the staged changes for a secret.** The `lefthook.yml` of a project gains a `secrets` job: `gitleaks git --pre-commit --staged --redact --no-banner` when the `gitleaks` binary is on the path (`gitleaks protect --staged` before 8.19), so a credential is refused before the commit exists; without the binary the job prints one line saying the staged changes are not scanned here, and passes, the `secrets` job of the pipeline scanning the whole history anyway. `ddd-ts-kit doctor` reports a `lefthook.yml` without the job (`hook lefthook.yml secrets: missing`, which `--strict` fails on). The kit's own hooks run the same job. After the AI-native SDLC playbook of Anthropic.

To move: add the job to the pre-commit jobs of `lefthook.yml`, or `npx ddd-ts-kit init --force` writes the kit's file; install gitleaks on the machines that commit.

**The relationship schema reads as sentences, and a decision explains itself.** A type declares its stored `relations` and its `derived` relations: one way (`'owner'`, `via('parent', 'edit')`) or several (`anyOf`, `allOf`, `butNot`), the words of the modelling language of OpenFGA, without nesting. A derived relation named after a permission id (`[docsPermissions['document.edit'].id]: 'edit'`) grants that permission on its type: the permission mapping is gone, from `RelationBasedAuthorizer`, from `OpenFgaAuthorizer` and from the platform of a generated project. A tuple names its subject alone (`group:eng`): the relation that accepts `'group#member'` says what a group stands for, and `OpenFgaRelationTupleStore` adds the userset on the server. `explain` replaces `expand`: the decision and a trace in words, one line per question asked, laid out by `traceText`, for a refusal as for an allowed decision. The evaluator reads the same way: one class, `Question`, whose methods are named after what they ask.

To move: in `defineSchema`, rename `permissions` to `derived`; write `union(a, b)` as `{ anyOf: [a, b] }`, `intersection(a, b)` as `{ allOf: [a, b] }`, `exclusion(base, subtract)` as `{ anyOf: [base], butNot: [subtract] }` and `from(relation, name)` as `via(relation, name)`; move each entry of the mapping into the `derived` of its type, keyed by the permission id (`[docsPermissions['document.edit'].id]: 'edit'`), delete `permission-mapping.ts` of the platform and drop the `mapping` option of `RelationBasedAuthorizer` and `OpenFgaAuthorizer`, which takes `schema` instead. Write `group:eng` where a tuple said `group:eng#member`, in the adapters and in the stored tuples (`UPDATE relation_tuples SET subject = split_part(subject, '#', 1) WHERE subject LIKE '%#%'`); the tuples of an OpenFGA store stay as they are. Replace `expand` by `explain` and `ExpandNode` by `TraceStep`; `parseSubject` and `SubjectRef` are gone, a subject is parsed by `parseObject`. In the model of an OpenFGA store, a derived relation named after a permission is called `docs_document_edit` (`relationNameOf`): `ensureAuthorizationModel` writes the new model, and a `Check` or `Expand` run by hand names the relation that way.

**A defect is repaired with its proof first: `/ddd-ts-kit:fix <code>` writes the spec that reproduces it, locks it with `ddd-ts-kit acceptance <code> --lock`, and the guard holds that spec while the fix is built.** A fix is a story file whose `## Regression` section lists the spec files that prove it, one path per item (`- test/unit/appointment.aggregate.spec.ts`, or the spec next to the code): `ddd-ts-kit acceptance <code>` reads them, fingerprints each `it` or `test` of them as it fingerprints the scenarios of an acceptance, holds `--gate written` to each listed file existing with at least one test, `--lock` records them in `test/acceptance/<code>.acceptance.lock.json` under `regression`, a locked test changed or removed is a drift that only a verdict of the `acceptance-judge` agent lets through (subject `test "<title>" of <file>`, the `## Statement` of the fix being the criterion), and `--gate passing` holds each locked test present, unchanged and no longer pending; the command still runs no test. In a worktree whose `.ddd-ts-kit/story.json` says `"kind": "fix"`, the guard opens the code of the contexts once the lock exists (no row, no design review), lets the specs of a context be written before it, and refuses every edit of a locked spec, by the editor tools and by the shell (a runner may run it, git may version it), to the session and to its sub-agents, saying that the spec is the proof of the fix and that a wrong spec goes to the judge. The new skill `fix` runs the four phases, reproduce, lock, fix, close; the `testing` skill points at it. From the AI-native SDLC playbook of Anthropic (the failing test first, committed, and a hook that stops the agent editing it).

To move: nothing; a story without a `## Regression` section is read as before.

**The guard of the plugin lays out each written file with the Biome of the project before it checks it, when the config says `"formatOnWrite": true`.** The `PostToolUse` hook runs `node_modules/.bin/biome format --write <file>` on the file a session just wrote (TypeScript, JavaScript, JSON; the binary of the project only, never `npx biome` nor another formatter), then the per-file check as before, so that the layout is settled at the write and the lint findings that follow a wrapped line come back in the same hook output. A Biome that is not installed, or that fails, changes nothing. The key is read as `true` only; absent, the hook formats nothing, as before (`docs/CONFIG.md`, "Working agreements"); `init` writes it as `true` in the config of a new project. From the AI-native SDLC playbook of Anthropic (hooks as build-time guardrails).

To move: nothing for a project `init` creates from this version; set `"formatOnWrite": true` in `ddd-ts-kit.config.json` of an existing project whose `format` script runs Biome.

**`ddd-ts-kit story-check <code>` holds each done row to its design review: a name its section cites that the code does not have blocks, unless the report lists it as a compromise.** For each row `done`, every name the `## #<id>` section of `docs/architecture/reviews/<code>.md` cites as inline code, read as `cited` reads them (a path under the source root or relative to the context, a PascalCase name, a `Class.member`; a name whose sentence records its removal is history), must exist in the tree: the path exists, the class or type is declared by a source under the source root or imported by one, the member is named in a file declaring the class. A name that does not is listed under `### Compromises` of `## Report` in `docs/architecture/stories/<code>.md`, as inline code, with why; a name neither there nor listed is a blocker with its `file:line` in the review, under "Departed from its design" of the output and `design` of `--json`, and `canClose` is false while one remains. `--strict` is unchanged, and the tree is read only when a section of a done row cites a name. In the worktree of a story, the guard of the plugin says it once at the stop of a session, without blocking: "a row departed from its design: update its review section or list the compromise". From the AI-native SDLC playbook of Anthropic (the merged diff checked against the committed plan).

To move: nothing; a story whose review file has no section for a done row, or whose sections cite nothing, closes as before.

**`init --ci-extras claude-review` and `claude-triage` put Claude Code in the pipeline, on request.**
Two opt-in extras, on both platforms and never installed by default, as the AI-native SDLC
playbook of Anthropic places them: `claude-review` writes `.github/workflows/claude-review.yml`
(`anthropics/claude-code-action` on `pull_request`, pinned to a commit) or a `claude-review` job
of `.gitlab/claude-review.gitlab-ci.yml` (`claude -p`, a note posted through the API), which reads
`REVIEW.md` at the root when it exists and the story file the branch `story/<code>` names, and
posts its findings as one comment that neither approves nor blocks; `claude-triage` writes
`.github/workflows/claude-triage.yml` (on `workflow_run` of `CI` ended in failure) or a
`claude-triage` job `when: on_failure`, which reads the logs of the failed jobs with read-only
tools and writes a three-line triage (the most likely cause, flaky or real, what to do) to the job
summary and on the pull or merge request. Both spend API tokens on every run, through
`ANTHROPIC_API_KEY` or Amazon Bedrock, Google Vertex AI or Microsoft Foundry, and the `gate` job
never needs them: a person still approves. The list is recorded in `ci.extras`; the workflows
were parsed, not executed on the platforms (`pipeline/README.md`).

**A guide says how a ddd-ts-kit project is deployed and rolled back.** `docs/guides/deploy-and-rollback.md`
names what a project ships beyond the image the pipeline builds (the migrations, the API with its
outbox relay, the worker, a context as a service, the readiness route written with `--cache redis`
only, the OpenTelemetry export), the order of a release (migrate forward compatibly, deploy, relay),
what a rollback of each piece means, the three tiers of autonomy of an agent mapped on the
environments with the production gate of the regulated profile, deploy, status and rollback as one
script each reached through an MCP server of the platform team or through the `allow` list and
never both, the rollback rehearsed in staging, and what the kit does not do: no deployment tool, no
MCP server. Indexed in `docs/README.md`.

**The plugin has an eval suite, off by default.** `plugin/evals/` holds twelve cases for
`claude plugin eval`, one per promise of the skills, the agents and the guard (the generator rather
than the hand, the glossary before a name, a deviation refused, a worker that stays in its context,
the reviewer that finds planted violations with `file:line`, wiring without a token, cross-cutting
out of the handler, `describe` instead of a tree walk, no code before the design review and the
lock of a story, an acceptance scenario never rewritten, commits split by context, a violation
fixed at the root cause): each a prompt on the scheduling example and graders that read what the
session did, as the AI-native SDLC playbook of Anthropic asks of agent configuration. Nothing runs
by default: each case is a full Claude Code session in two arms (24 sessions for a run of the
suite with `--runs 1`, 72 with the default of 3). A maintainer runs it by hand from the Actions tab
(`agent-evals.yml`, `workflow_dispatch` only, green and idle until the secret `ANTHROPIC_API_KEY`
exists, a ceiling of 10 USD, threshold 0.8), or one case locally on their own credential with
`claude plugin eval plugin --runs 1 --no-publish --max-cost-usd <n> --case <name>`. `CONTRIBUTING.md`
says how a case is written, that every reported regression becomes a case before its fix, and what
a run costs; the coding-agents guide says a project can hold its own skills to the same test.

**`ddd-ts-kit measures` reads what the loop of each story cost and left.** From the git history of
the current branch and the files of `docs/architecture/` and `test/acceptance/`, per story and as
medians over the period: design time (the first commit of the story file to its acceptance lock),
build time (the lock to the report), lead time (to the commit that carries the branch of the story,
else open), the requirements changed after the build started and the amendments and refusals of the
lock, the provisional decisions, the compromises, the `TODO(review)` markers settled and the
findings of the review file by pass with the repeats across stories, the verification block of the
report, the stories built at the same time, the origin (an intent, a ticket, an incident) and the
incidents repeated: the indicators of the AI-native SDLC playbook of Anthropic in the terms of the
kit. `--since <date>`, `--story <code>`, `--format text|json`; `--by-author` is off by default and
the README says why. Nothing is sent anywhere, and the measures that come from the platform (time to
first review, first-run CI status) are named as not computed.

**The guide of the plugin says what holds each skill.** A new section of
`docs/guides/coding-agents.md`, "What holds each skill", names for each of the twenty-three skills
the deterministic control behind it (the rule ids of `ddd-ts-kit rules`, the gates of the guard,
the checks of the pipeline) and the gap where there is one, as the AI-native SDLC playbook of
Anthropic asks of advisory skills. A test of the plugin, `node --test plugin/skills/controls.test.mjs`
(run by `npm run ci:arch`), fails when a rule id of the table is unknown to the CLI or when a skill
has no row, so the table cannot drift.

**`ddd-ts-kit init --ci-extras intent-to-spec` writes the workflow that runs the headless design pass of the story skill on each intent a merge accepts.** GitHub only (`.github/workflows/intent-to-spec.yml`, recorded in `ci.extras` of the config): on a pull request merged into the default branch that turns an intent of `docs/architecture/intents/` to `Status: accepted`, it installs the project, Claude Code and the plugin, and runs `/ddd-ts-kit:story <code> --headless` with the `ANTHROPIC_API_KEY` secret, one story per accepted intent, whose specification is opened as a pull request. Opt-in and paid: API tokens per accepted intent; nothing runs without the secret. The template was parsed and not executed on GitHub.

To move: nothing; add `intent-to-spec` to `--ci-extras` (or to `ci.extras` of the config, then `init --force`) and the secret to turn it on.

**`ddd-ts-kit story-check <code>` lists each commit of the story that changes a migration or a container file without a `Change: <id>` trailer, and blocks on it under the regulated profile or with `--strict`.** A commit of the current branch belongs to the story as a marker does (its `Slice: <row id>` trailer, else its message naming a row of it, else its subject naming the story); one that changes a file the `change-reference` hook of the regulated profile watches (`migrations/`, `prisma/migrations/`, `docker/`, `Dockerfile`, `docker-compose.yml`, the same list, kept aligned in the kit) without the trailer is listed with its short sha, its subject and the files, under "Without a change reference" of the output and `unreferenced` of `--json` (`{ sha, subject, files, rows, fix }`, with `regulated` saying whether the config holds the story to it). It blocks the story when `agents.profile` is `regulated` or with `--strict`, and is listed without blocking otherwise, like an unattributed marker. The fix: add the trailer before the pull request, `git commit --amend` for the last commit, an interactive rebase of the branch for an earlier one, with the id the change process of the team gives. Three git calls at most, on the commits that touch such a file.

To move: nothing; a project without the regulated profile sees the list and closes as before.

**Every authorizer of the kit explains its decision.** `explain`, which the relationship model answered alone, is now a method of the `Authorizer` port, optional like `listAccessible`, and `RoleBasedAuthorizer`, `PolicyBasedAuthorizer` and `SignedInGrantsAuthorizer` answer it: the same decision as `check`, with a trace in words, one line per question the model asked. Roles: the roles of the actor, what each one grants and through which included role, then where the request may act when tenants are checked. Attribute policies: what is known of the element (by attribute name, never by value), then each policy that bears on the permission and whether it held. Signed-in grants: the grant that covers the permission, or the lines of the model one level deeper. `traceText`, `Explanation`, `TraceStep` and the `Trace` writer are exported from `@ddd-ts-kit/auth` (`@ddd-ts-kit/auth/rebac` still exports the first three), so an authorizer of a project explains itself the same way: the custom authorizer `init` writes does, and so does the combined authorizer of the example. The authorizer contract suite checks that an authorizer that explains decides as it checks. Inside `RoleBasedAuthorizer`, the resolved hierarchy of roles is a class of its own, `RoleGrants`, and the tenant check a function of its own, each answering in one sentence.

To move: nothing. An authorizer of your own may add `explain`; the port does not require it.

**The configured scheduler of a platform wired by hand reads as its two steps.** `jobs/configured-job-scheduler.ts` registers a job in two named moves: the run is wrapped in what observes it (`ObserveRun`, the span named after the job and its context, `contextOf`), and the settings of `job-settings.ts` are laid over what the context registered (`overridesOf`, with the sentence of the runtime: a key the configuration left undefined does not erase what the job declared). `jobSettings` says what filtering by context prevents, in the words of the wiring (`UNKNOWN_JOB`), instead of describing it backwards.

To move: nothing; a project that keeps its `configured-job-scheduler.ts` behaves the same.

**The French reference and CLI README hold again what three pull requests had added.** `docs/ARCHITECTURE.fr.md` lost the modules of the model (#213) and `packages/cli/README.fr.md` the regulated profile, `REVIEW.md` and the verification sections (#215) when later merges resolved their translation stamp by taking one whole side of the page; both pages translate their English page in full again.

**The events folder of a platform says why it does what it does.** With Kafka, `events/aggregate-key-of.ts` reads as two steps: the field that names the aggregate (`aggregateIdFieldOf`, `scheduling.time-slot.booked` names it in `timeSlotId`) and the id read from the payload, and its comment keeps the two reasons, the order of the events of one aggregate and the relay given the same key. The hook of a broker provider says why it writes a JSON line by hand: the provider is built before the application has a logger. In the example, the erasure of a data subject moves to `platform/erasure/` and the catch-up of the projections fed by the event store to `platform/event-store/`: `platform/events/` keeps the provider, the in-process events and the relay, what a reader opens to change the broker.

To move: nothing in a generated project. In the example, the imports follow the files; a project that copied `erase-data-subject.ts` or `start-catch-up.ts` keeps them where they are.

**The configuration of a generated project reads as sentences.** `platform/config/environment.ts` is new: `Environment`, the reader of the variables of the process, `env.url('DATABASE_URL')`, `env.text('KEYCLOAK_REALM')`, `env.integer('PORT', { fallback: 3000, min: 0, max: 65535 })`, `env.flag('RUN_JOBS', true)`, `env.oneOf('LOG_LEVEL', LOG_LEVELS, 'info')`, `env.optional`, `env.optionalUrl`. It keeps every problem by variable name and `env.assertValid()` reports them at once, as `loadConfig` always did; the `problems` array that every reader took as a parameter is gone, and so are the private `readInteger`, `readFlag`, `readUrl` and `readText` of `load-config.ts`. `readTracing`, `readFiles` and `tracing.ts` read through it; a reader of the project (`readNetworks` of the example) takes the `Environment` and says its problem with `env.problem(...)`. A blank variable counts as left out everywhere, and a value is trimmed.

To move: nothing for a project that keeps its `config/`. To adopt the reader, write `environment.ts` from a fresh `init` (the file has no marker and no variant), replace `(env: Variables, problems: string[])` by `(env: Environment)` in the readers of the project, `problems.push(text)` by `env.problem(text)`, and the readers of `load-config.ts` by the methods of `Environment`.

**The platform wired by hand has the same map as the one on tsyringe.** With `--di manual` or `nest`, `composition/create-platform.ts` held everything in one file: the foundations, the chains of both buses, the event ports, the purges and what wraps every adapter, through eight helpers and five local types. It is now the assembly alone, and each part lives where the tsyringe family keeps it: `composition/lay-foundations.ts` (`layFoundations`, one execution scope, clock and generator, the logger, the metrics, the cache, the lock, the scheduler, the instrumentation, and the log of the decisions or the audit sources), `buses/create-command-bus.ts` and `buses/create-query-bus.ts` (each chain written as the list of what it puts around a handler, outermost first, given the guard and the storage), `events/platform-events.ts` (the publisher, the subscribers, the event bus and, behind Varnish, the purges), and `composition/platform-options.ts` (`PlatformOptions`, which `compose-application.ts` extends). A helper that returned an empty list when nothing applied is no longer written.

To move: nothing for a project that keeps its `create-platform.ts`. To adopt the map, generate the five files from a fresh `init` of the same stack and move into them what your `create-platform.ts` had added to `lay`, `observing`, `beforeTheTransaction` and `eventsOn`; `createPlatform(persistence, options)` and `Platform` do not change, nor does `compose-application.ts` beyond importing `PlatformOptions` from `platform-options.ts`.

**The observability files of a generated project keep their reasons and drop their narration.** `tracing.ts` and `errors.ts` said in which order they were evaluated, which `main.ts` already states where it decides it; they now say why they do what they do: `tracing.ts` cannot use `loadConfig` without loading modules an instrumentation patches, so it reads `OTEL_SERVICE_NAME` and `NODE_ENV` itself with the same defaults; `errors.ts` loads the configuration before `main.ts` does, so an invalid one fails there first, reported nowhere but stderr. The winston logger says once that its final flush drops what is logged after `stop()`.

To move: nothing.

**The database folder of a generated project tells the same story in every ORM.** `persistenceOver` takes one argument in every variant, the handle that knows how to close itself (`DatabaseConnection` with knex and drizzle, as the client of Prisma and the data source of TypeORM already were), so `openPersistence` reads `persistenceOver(connectToDatabase(url))`. `schema.ts` names its schema `MESSAGING_SCHEMA` and says what it holds, with drizzle and TypeORM as with knex; the test database empties its tables with `emptyTables` and starts the in-process cluster with `inProcessPostgres`, with the same words in the four variants; `inertPersistence` names its address `NO_DATABASE` and says who composes the application without serving it; the `Persistence` interface says that the composition root binds its members. With drizzle, the SQL the in-process database of the tests runs lives in `database/table-statements.ts` (`TableStatements`, `creating()` and `emptying()`), out of `open-test-database.ts`, which now reads like the other three. The example follows, and its migration `keep-the-network-of-every-row` reads as four named steps.

To move: nothing for a project that keeps its `database/`. To adopt the vocabulary, rename `MESSAGING` to `MESSAGING_SCHEMA` in `schema.ts` and its importers, and give `persistenceOver` of knex or drizzle the connection (`persistenceOver(connection)`, `persistenceOver({ db, close })`) instead of `(db, close)`.

**The HTTP server of a generated project says what it serves, in which order, and the Hono server serves the signed file links.** `startHttpServer` opens with the order it serves in: the readiness probe and the limit of each caller, the signed file links before any body parser, the routes of the contexts, then the pages of the contract. What guarded the door under a metaphor is two functions named after what they do, `answerReadiness` and `limitEachCaller` (`answeringReadiness` and `limitingEachCaller` on NestJS, which return the middleware, so its `Door` and `Exchange` are gone), in the four frameworks alike. The refusal of a caller over the limit is `http/too-many-requests-for.ts`, `tooManyRequestsFor`, since the kit already says refusal of a business rule, of a guard and of the audit trail: it answers the status, the headers and the body the server writes as they are. On NestJS the routes are named once before the module is created. With Hono and a storage the application serves itself (`--storage local`), the server mounts `fileRoutes`, which Express, Fastify and NestJS already did: the signed links of the files answered 404 there.

To move: a project that keeps its `start-http-server.ts` behaves the same, Hono with local files apart: mount `served.fileRoutes` before the routes, as the new template does. `refusal-for.ts` keeps working; to adopt the name, rename it and its import.

**The endpoint of the audit trail starts with the endpoint.** `search-audit-entries.controller.ts` and `search-audit-entries.route.ts` held, before the endpoint, a hundred lines of schema: the query string, the view of an entry written four times (its interface, the required fields, the properties, the mapping), and the same lines in both variants. What the endpoint receives and answers now lives next to it, in files named after it: `audit-entries-parameters.ts` (the query string and the page limits), `audit-entries-filter-of.ts` (the filter of the query, from what a reader wrote), `audit-entry-view.ts` (the view and its schema, which says why its check is partial), `audit-entry-view-of.ts` (an entry as the endpoint answers it) and `audit-outcomes.ts` (the outcomes, held to the `AuditOutcome` of the kit). The controller and the route are thirty lines each and read as the endpoint; the example, which adds the network of practices to the filter and the impersonator to the view, follows. On tsyringe, `compose-application.ts` no longer rebuilds the hook that writes the refusals of the guards to the trail: `running` receives what the application is assembled from (`Composed`: the container, the foundations, the options, the contexts) and gives the HTTP boundary `foundations.audit.refusals`, the hook `create-audit.ts` already built.

To move: nothing; a project that keeps its endpoint in one file behaves the same.

**The resilience folder of a generated project speaks of the default policy and the own policy.** `resilience/default-policy.ts` (`defaultPolicy`, once `adapter-aspects.ts`) is what goes around every adapter that leaves the process and states no policy of its own; `default-resilience-settings.ts` holds its settings; `own-policy.ts` keeps its name; and the set the default policy leaves alone is `adapters-with-own-policy.ts` (`adaptersWithOwnPolicy`, once `self-governed.ts`), whose comment says who fills it, who reads it and why the order of the two policies makes it work. The composition root and the example call them by these names.

To move: nothing for a project that keeps its files. To adopt the names, rename the three files and their imports: `adapterAspects` to `defaultPolicy`, `defaultResilience` to `defaultResilienceSettings`, `selfGoverned` to `adaptersWithOwnPolicy`.

**The Jest configuration of a generated project passes its own lint.** `jest.config.js` read `process.env.CI` without importing `process`, which the lint of the project (`no-undef`, since a JavaScript file has no type information) reported as soon as the file was linted; `knexfile.js` already imported it from `node:process`. The configuration now imports it the same way.

To move: add `import process from 'node:process';` at the top of `jest.config.js`, or run `ddd-ts-kit init --force`.

**An import names a directory as itself: `@/contexts/billing/published-language`, no `/index`.** Under `importExtension: "none"` the generators write the alias of a published language without `/index`, `ddd-ts-kit check` (`imports/extension`) no longer reports an alias that names a directory, and `ddd-ts-kit build-aliases` completes it with `/index.js` in the compiled output (a file `x.ts` next to a directory `x/` still wins, as for the compiler). Under `js` the import still ends with `/index.js`. The sources of the kit itself import files without `.js` and folders without `/index`: the packages are compiled with `moduleResolution: Bundler`, then `pipeline/monorepo/add-extensions.mjs` writes the extension the emitted `.js` and `.d.ts` files need, so a published package still runs on Node and resolves its types under `NodeNext`.

To move: nothing is required, an import written with `/index` keeps compiling. Drop the `/index` of the aliases that end with `published-language/index` to match what the generators write now.

## 0.85.0

**The `biome.json` that `init` writes leaves out `.ddd-ts-kit/`, so `npm run format:check` and `verify` pass while the guard keeps its state there.** The guard and the workers write their state in `.ddd-ts-kit/` (git-ignored) as JSON on one line, and the formatter, which formats every `.json` file, reported each of them: `verify` failed in a project where an agent had run. The template now has `"!**/.ddd-ts-kit"` in `files.includes`, as the kit has.

To move: add `"!**/.ddd-ts-kit"` to `files.includes` of `biome.json`, next to `"!**/.worktrees"`. `doctor` does not judge `biome.json`: the line is added by hand.

**`plan-waves` gives the status of every row a row waits for, and lists apart the rows of another story that the plan waits for.** A row of the waves names what it waits for with its status, `after #US1.02 (todo)`, and with its context and its story when that row belongs to another story or to a context not shown: `after #US1.04 (todo, billing, story US1)`. After the waves, `Rows another story waits for, not done` lists each row of one story that a row of another story depends on, with its owner, its status, the batch that holds it (or the `plan-waves <context>` that shows it) and the rows that wait for it, so that a conductor sees before launching a wave that it waits on work of another story, and whether anyone carries it. `--json` adds `story` and `waitingForRows` (`{ id, context, story, status }`) to each row, and `otherStories` to the plan; `waitingFor` is unchanged.

**`InMemoryEventBus` can rethrow the failure of a single handler as it is, and new projects ask for it.** `new InMemoryEventBus({ failures: 'as-thrown' })` still runs every handler of an event when one fails; when exactly one failed, `publish` rejects with that error itself instead of an `AggregateError` holding it, so its class and its `code` reach the caller; several failures still come together in an `AggregateError`. The default, `failures: 'aggregated'`, keeps the behaviour of the previous version: nothing changes until a project opts in. The same choice is given to the buses the kit builds: `eventBusFailures` of `kernelModule()`, of `createTestApplication()` (`@ddd-ts-kit/di`) and of `createTestBuses()` (`@ddd-ts-kit/testing`).

What `as-thrown` changes where events are delivered in the process: a refusal (`DomainError`) or a lost update raised in a handler reaches the caller with its own class and code. An HTTP request whose events are handled in the process is answered with the status mapped to that code (409 for `CONCURRENCY_CONFLICT`) instead of 500; a refusal is no longer reported to the error reporter as an unexpected failure, and the dead-letter reports give it the severity `warning` instead of `error`; the outbox relay records its code as `lastErrorCode` instead of `AggregateError`, and the logs describe the error of the handler. A spec that asserted the `AggregateError` of a single failure receives the error of the handler.

A project created by `ddd-ts-kit init` gets it: `src/platform/events/in-process-events.ts` and the stub `custom-event-bus.ts` build the bus with `{ failures: 'as-thrown' }`, and the worlds written by `generate test-world` (and the worlds of the identity preset) pass `eventBusFailures: 'as-thrown'`.

To move: nothing is required in this version. To opt in, build the bus with `new InMemoryEventBus({ failures: 'as-thrown' })` (in `src/platform/events/in-process-events.ts`, and in a custom bus that delivers through one), give `kernelModule({ eventBusFailures: 'as-thrown' })` when it builds the default bus, and add `eventBusFailures: 'as-thrown'` to the options of `createTestApplication(...)` and `createTestBuses(...)` in the worlds and specs. Then update the assertions on a single failure: `rejects.toThrow(AggregateError)`, `rejects.toBeInstanceOf(AggregateError)` and `rejects.toThrow('1 event handler(s) failed')` become an assertion on the error of the handler (`rejects.toThrow('the message')`, `rejects.toBeInstanceOf(ItsClass)`), and `rejects.toMatchObject({ errors: [{ code: 'X' }] })` becomes `rejects.toMatchObject({ code: 'X' })`. The default becomes `as-thrown` in a later minor version.

**`generate e2e` writes the end-to-end spec of a use case no route reaches, started by an integration event of an upstream.** Until now it refused a use case without a route. When an integration event handler of the context sends the command of the use case, the spec publishes the event of the upstream, built from its declaration in the published language, through the running application (`await application.publish([event])`), awaits `application.settled()`, and leaves `it.todo` entries for what a client or another context observes: the `GET` routes of the context, or the integration events it publishes (`collectEvents(application.events, [...])`). `--event <eventType>` names the event when handlers of several events send the command, or when the handler does not send it yet; without a route or such a handler, the refusal names both. `RunningApplication` of `test/e2e/support/start-application.ts` gains `publish(events)`, which hands the events to the handlers of the application as the relay of the upstream would. `describe` also names the event a handler receives when the module file of its context subscribes it with `consume(...)` behind a broker, where it named none.

To move (when a spec publishes an event): `generate e2e` notes a `start-application.ts` without `publish`. Add `import type { IntegrationEvent } from '@ddd-ts-kit/kernel';` (or add `type IntegrationEvent` to the import of `@ddd-ts-kit/kernel` already there), then `publish(events: readonly IntegrationEvent[]): Promise<void>;` to the interface `RunningApplication` (and to `Started`, when the file has it), `publish: (events) => application.eventBus.publish(events),` to the object `start` returns next to `events: application.eventSubscriber`, and `publish: (events) => current.publish(events),` (`started.publish(events)` in the database variant) to the object `startApplication` returns. Do not run `init --force` for this: it writes every file of the platform again from the templates, losing what the generators and the team added there.

**The guard lets a long end-to-end spec be split into parts named after it, and a context worker keep the support of its end-to-end specs in `test/e2e/support/<context>/`.** `clean/file-size` asks to split a spec past 350 lines by behaviour, but the guard refused every new `*.e2e.spec.ts` but a journey, and `generate e2e` writes one name per use case: the split could not be written. The guard now accepts `test/e2e/<use-case>-<behaviour>.e2e.spec.ts` when `test/e2e/<use-case>.e2e.spec.ts` exists, beside `test/e2e/journey-<name>.e2e.spec.ts` as before, and its refusal of any other new end-to-end spec names both forms; the fix of `clean/file-size` on an end-to-end spec says the same. A `context-builder` worker may now write `test/e2e/support/<its context>/`, the helpers and worlds its own end-to-end specs share, instead of copying them into each spec; the rest of `test/e2e/support/` stays the conductor's. The briefing `worker-scope` prints, the `context-builder` agent and the `parallel-work` and `testing` skills say so.

**`merge-trunk` keeps the higher version of a generated client when both sides changed its `package.json`.** Everything under `clients/` is derived, so on a conflict `merge-trunk` took the trunk's side, and `npm run regenerate` keeps the version it finds: a branch that raised the version of `clients/<document>/package.json` lost it, without a word, whenever the trunk changed that file too. A conflict on that file now keeps the trunk's file at the higher of the two versions, by the precedence of Semantic Versioning, and the report of `merge-trunk` says which version it kept and why (`client package.json: trunk side, version 1.3.0 kept, the higher of 1.3.0 on this branch and 1.2.1 on the trunk`). When the version of either side is not a semantic version, the file is left to you as a conflict to resolve.

**In the declared style, the declarations of a context are written per role folder: `<context>.declarations.ts` only re-exports them.** With `"stack.assembly": "barrel"`, `generate`, `docs` and `npm run dev` write a `<folder>.declarations.ts` in every role folder of a context that holds a declared role file, next to the classes it registers: `application/commands/commands.declarations.ts`, `application/queries/queries.declarations.ts`, `infrastructure/persistence/persistence.declarations.ts`, `presentation/http/http.declarations.ts`. A role folder is the folder at `<layer>/<folder>/` under the context: the files of a use case or of a route roll up to it, and a role file sitting directly in its layer goes to `<layer>/<layer>.declarations.ts`. Each file holds the imports it needs, one `export *` per role file of its folder, then the `injected(Class, [Tokens])` of the classes of that folder. `<context>.declarations.ts` stays at the root of the context and holds one `export *` per folder file, nothing else, so the composition root, `contextModule(...)` and the worlds of the tests import it as before. Following one handler no longer means reading three distant places of one long file, and two use cases of different folders no longer touch the same generated file. The declarations of a folder that holds no role file any more are deleted by the next `generate`, `docs` or `npm run dev`, and listed under `deleted` in their output. `declarations/barrel-current` compares every generated file and reports one that is missing, stale or left in an emptied folder; `tree/closed`, `naming/suffix`, `clean/one-export-per-file`, `clean/file-size`, the commit size, `merge-trunk` and the guard of the plugin treat the folder files as generated, like the root one. The coverage of `governedCoverage()` and `governedJestCoverage()` (`@ddd-ts-kit/testing/coverage`) leaves them out of the measure (`exclude`, a negated `collectCoverageFrom`): they sit in the layers it measures, and a spec of an adapter does not load them. Under `"stack.assembly": "discovery"` nothing changes: `<context>.dependencies.ts` still holds the lists. There is no option: the layout is derived from the tree.

To move: run `npx ddd-ts-kit docs` (or any `generate` without `--local-only`, or `npm run dev`), which writes the folder files and rewrites `<context>.declarations.ts` as their summary, and commit the result. Upgrading alone fails nothing: for one minor version, a context still declared in the single `<context>.declarations.ts` of 0.84 is accepted, as long as that file is exactly what 0.84 would write for the current role files and constructors and no role folder holds a declarations file yet. `ddd-ts-kit check` reports it as a warning of `declarations/barrel-current` (exit 0) that says how to move, `docs --check` and `docs:check` pass and print the same warning, and `generate --local-only` leaves it as it is and says so in a note; the move removes the warning. A later minor version reports the single file as an error. A single file that is itself stale (a role file added or a constructor changed since it was written) or a context half moved (the single file next to the declarations of a role folder) is an error now, as any stale generated file. A branch open during the move regenerates them as for any derived file: `merge-trunk` takes the trunk side and `npm run regenerate` writes them again. A project that formats at another width than 120 and left `**/*.declarations.ts` out of its formatter needs nothing more: the pattern matches the folder files too.

**The GitHub pipeline `init` writes runs on the newest patch of its Node release line.** `setup-node`
used the Node the runner image already holds, which lags behind a security release of Node: on
2026-10-22 the runners still held 24.21.0, two days after 24.22.1 fixed CVE-2026-111497 (remote
code execution in the Brotli decoder) and nine other vulnerabilities. The setup action now asks for
`check-latest: true`, and each run installs the newest 22.x or 24.x. The GitLab pipeline already
followed the image tag, which carries the newest patch, and the image builds of both pipelines
read the `node` base image from the registry at each run.

An image already built keeps the Node it was built with, and `docker build` reuses the base image
the machine already holds: the guide of the commands now ships with `docker build --pull .`.

To move: in `.github/actions/setup/action.yml`, add `check-latest: true` under the `node-version`
of the `actions/setup-node` step. Rebuild with `docker build --pull .` (or
`docker compose build --pull`) every image built before 2026-10-21 that runs somewhere, and update
the Node of each machine to 22.23.4, 24.22.1 or 26.12.1.

## 0.84.1

**The GitHub workflows `init` writes run on `ubuntu-26.04`, pinned instead of `ubuntu-latest`.** GitHub moves `ubuntu-latest` from Ubuntu 24.04 to 26.04 between 2026-10-19 and 2026-11-19; the whole pipeline of the kit, generated projects on npm and pnpm included, was run on 26.04 first. With the label pinned, a new image of GitHub reaches a project when its team changes the label, not on a day GitHub chooses. The kit runs its own workflows on the same label.

To move: replace `runs-on: ubuntu-latest` by `runs-on: ubuntu-26.04` in `.github/workflows/`. Do not run `init --force` for this: it writes every file of the platform again from the templates, losing what the generators added there (a grant of a role, the settings of a job, a policy), and replaces a workflow the team changed.

## 0.84.0

**`src/platform/auth/` holds one folder per question, and `ddd-ts-kit platform-folders` moves a project there.** A new project writes its authentication in `auth/authentication/` (the authenticator, the session of a request, the HTTP boundary), what a caller may do whatever the model in `auth/authorization/` (the authorizer behind the port, the guard of the buses, the access policies, `role.ts`, `permissions.ts`, `signed-in-grants.ts`, `log-decisions.ts`), and its model in the one folder `stack.authz` names: `roles/`, `attributes/`, `relationships/` or `custom/`. The names of the files do not change. A project generated before keeps working as it is: the generators, the presets, `init --force` and the rules `authz/granted` and `authz/scope-narrows` read and write its files flat, and `ddd-ts-kit doctor` reports `folder src/platform: flat` without failing `--strict`. `ddd-ts-kit platform-folders` moves the files the kit writes and rewrites every import of them under the source root, `test/` and `scripts/`, by alias or relative path, keeping the extension as written; it names the files of the team it leaves flat, and `--place <file>=<folder>` moves those too; `--dry-run` shows the plan.

To move (when the team wants the folders): `npx ddd-ts-kit platform-folders --dry-run`, then `npx ddd-ts-kit platform-folders`, with one `--place <file>=<folder>` per file of yours it lists, then `npm run format` and `npm run verify`.

**`src/platform/` keeps no file at its root: `composition/`, `observability/` and `jobs/`, and the read side of the audit trail in `audit/search-audit-entries/`.** A new project writes `compose-application.ts`, `platform.module.ts`, `platform-test.module.ts` and `lay-foundations.ts` (or `platform.ts` and `create-platform.ts` wired by hand) in `composition/`, `tracing.ts` and `errors.ts` in `observability/` next to the logger and the metrics, `job-settings.ts` in `jobs/`, and the query, the handler and the route or controller of `GET /audit/entries` in `audit/search-audit-entries/`. The names of the files do not change; `main.ts` still imports `tracing.ts` first, and `dev` preloads it from its folder. A project generated before keeps working as it is: the generators write imports of its flat files (a handler spec imports `platform-test.module.ts` where the project keeps it), `init --force` rewrites them flat with the `dev` script, the dependency rules accept `tracing.ts` at either place, and `ddd-ts-kit doctor` reports `folder src/platform: flat` (with `auth/`) without failing `--strict`. `ddd-ts-kit platform-folders` now moves the whole platform, rewrites the paths the scripts of `package.json` name, and names the files of the team left at the root of the platform or of `auth/`; `--place` takes both paths from the platform: `--place auth/role-grants.ts=auth/roles`.

To move (when the team wants the folders): `npx ddd-ts-kit platform-folders --dry-run`, then `npx ddd-ts-kit platform-folders`, with one `--place <file>=<folder>` per file of yours it lists, then `npm run format`, `npm run regenerate` (the dependency rules) and `npm run verify`.

## 0.83.4

**`KafkaEventBus` takes the KafkaJS client it builds its clients from: `cluster`.** The bus made a `KafkaJS.Kafka` of `brokers` and `client` and built its producer, consumers and admin from it, so an application could neither instrument that client nor give the bus another one. The new option `cluster?: KafkaJS.Kafka` is that client: when it is given, the bus reads neither `brokers` nor `client`, builds its clients from it, and disconnects the clients it builds, never `cluster` itself. Without it nothing changes. The specs of `@ddd-ts-kit/kafka` use it to run every suite of the bus on a cluster held in memory, and again against a real broker in the integration job.

**The skill `access-control` and the README of `@ddd-ts-kit/auth` say how a search across many elements is authorized under relationships, and why the signed-in grants never let it past the bus.** Under ReBAC a requirement always names a resource, so a search names an enclosing one: the context the generator writes (`{ type: 'context', id: '<context>' }`), or the tenant of the actor with a `from(...)` permission when an actor who reaches no element must get 403 instead of an empty page, at the cost of a check that reads the elements of the tenant for an actor who holds none. Its handler asks `Access.scope` on the permission of one element, which the relationships answer with `ids`. A permission in the signed-in grants lists `all` whatever the model: granting it there to let the search through lets every signed-in person read every element, so the search gets a permission of its own and the scope stays on the permission of the element. The skill lists the specs that prove a search lists nothing it should not, run with the real authorizer.

To move: a search whose scope is asked on a permission of `signed-in-grants.ts` lists everything to every signed-in person; give the search its own permission there, or move the requirement to an enclosing resource, and ask the scope on the permission of the element.

**`ddd-ts-kit check` warns when a search narrows by a permission every signed-in person holds (`authz/scope-narrows`).** `SignedInGrantsAuthorizer` answers the permissions of `platform/auth/signed-in-grants.ts` before the model, and lists them `all`: a handler that asks `Access.scope` about one of them reads every element for every person who signed in, while its tests stay green. The new rule reports the `.scope(` call whose permission a signed-in grant covers (its entry, its id, the wildcard of its context or `*`), with the way out: under relationships, the requirement names an enclosing resource (the context, or the tenant) and the scope answers the ids. It reads the grants of `platform/auth/signed-in-grants.ts` and those given to any `new SignedInGrantsAuthorizer({ grants })` as an array or a constant, and the permission written in the call or held in a constant or a field of the handler; grants or a permission it cannot read are reported, never taken as safe. A permission every person holds through the model itself (a role every account has) stays for the specs of the search to prove. Default severity `warn`.

Two messages say more. `generate error <ctx> <Concept> <refusal> --code <CODE>` refused with a code that says something else now names the refusal the code would go with (`Invoice billingFailed` for `BILLING_FAILED`). `verify-slice`, when every change is left out of the slice, no longer says `nothing to commit`: it says that nothing of the slice is to commit and that the files left out are the conductor's or another worker's.

To move: run `npx ddd-ts-kit check --rule authz/scope-narrows`. For each report, take the permission out of the signed-in grants and let the model decide it; under relationships, name an enclosing resource in its `@Requires`.

**Before a push, a project runs the unit specs of the contexts its branch reaches, and its test runner takes half of the cores of a developer machine.** The pre-push hook ran every unit spec with its coverage at each push: on a project that grows, with several coding agents and their worktrees, that load stalled the machine. `ddd-ts-kit affected` takes `--run <script>`: it runs that script of the project on the selection, as the pipeline does on a pull request (`DDD_TS_KIT_AFFECTED` set to the contexts the change reaches and the ones downstream of them, `--passWithNoTests` on a partial run), runs nothing when only documents changed, everything when a shared path changed or git cannot tell, and answers the exit code of the script. The `lefthook.yml` that `init` writes runs `npx --no -- ddd-ts-kit affected --base origin/HEAD --run ci:test:unit` before a push; the pipeline still runs everything on the trunk and every night. The generated `vitest.config.ts` and `jest.config.js` give the specs `maxWorkers: '50%'` when no `CI` variable is set; `VITEST_MAX_WORKERS` sets another number. A new guide, [Sandboxing coding agents](docs/guides/agent-sandbox.md), says what loads a machine, how to cap a session, and how to run one in NVIDIA OpenShell when its security matters: the guard of the plugin fails open and is no security boundary.

To move: in `lefthook.yml`, replace `run: npm run ci:test:unit` of the job `unit tests` with `run: npx --no -- ddd-ts-kit affected --base origin/HEAD --run ci:test:unit` (`pnpm exec ddd-ts-kit ...` under pnpm); a clone without `origin/HEAD` runs everything until `git remote set-head origin --auto`. In `vitest.config.ts`, add `const WORKERS = process.env.CI ? {} : { maxWorkers: '50%' };` and `...WORKERS,` at the top of `test`; in `jest.config.js`, `...(process.env.CI ? {} : { maxWorkers: '50%' }),`.

## 0.83.3

**A guard that decides on the caller alone refuses it before the request is read: an anonymous caller of an `Authenticated` route gets 401, never the validation issues of its input, and its upload is never received.** The guards of a controller route ran inside `handle`, after the pipeline had received the upload, read the body and validated the request. A caller with no credential (`resolvePrincipal` answering the anonymous actor, as `principalResolver` does without an `Authorization` header) that sent a malformed input to a guarded route got `422 VALIDATION_FAILED` with the issues, which describe the input the route expects, instead of `401`, and its multipart upload was received and parsed before it was refused. `Guard` gains `admit?(admission: GuardAdmission)`, the part of its decision that reads the route, the raw headers, the actor and the session, and `Route` gains `admit?(admission: RouteAdmission)`, which `executeRoute` calls right after `resolvePrincipal`, before the upload, the body, the negotiation and the validation. `controllerRoutes` gives a route the admissions of its guards, in their order; their checks still run in order after validation, so a guard that reads the path reads validated parameters. `Authenticated`, `HasRole` and `HasScope` decide there (401 to the anonymous caller, 403 without the role or the scope), and `TenantMember` refuses the anonymous caller there, the tenant of the request being checked after validation as before. A refusal at the admission is reported to `onGuardRefusal`, and audited by `auditGuardRefusals`, as a refusal of a guard; `guards: 'skip'` leaves it out with the checks. A caller with a valid credential and a malformed input still gets 422. The JSON parser of a framework (`express.json()`, the body parser of Fastify or NestJS) still runs before the pipeline.

To move: nothing for the guards of the kit. A guard of the project that decides on the caller alone (a role, a claim, a header) declares `admit` with that decision to refuse before the request is read; one that reads the path keeps deciding in `check`.

## 0.83.2

**A project written with `init --preset identity` passes its whole `verify` right after the install, with no step of its own.** Two of its steps failed on a project just initialised. `test:coverage`: the branches of `identity/presentation` stood at 66.66% under their floor of 70%, as the controller of `PUT /accounts/me` was never called by a token without an address, nor without a display name in the body; its spec now covers that case. `docs:check`: `openapi/openapi.yaml`, `docs/integration/asyncapi.yaml` and `docs/integration/event-catalog.md` held none of the routes and events of the preset, as the contracts are written from the running application, which `init` cannot build. `init --preset` now marks them with `x-ddd-ts-kit-pending`, and the first check of `scripts/openapi.ts` and `scripts/events.ts` (in `verify` or `docs:check`) writes them, saying `<file> is written for the first time, ...: commit it.`; where `CI` is set, a contract still marked fails instead (`<file> was never generated: run the script docs:generate and commit it.`), so that a pipeline never passes on a contract nobody wrote. The `bootstrap` skill runs `docs:generate` after `generate context --preset` in a project that exists, whose contracts are already written.

To move: a project written from the preset by 0.83.1 or earlier runs `npm run docs:generate` once and commits the contracts; its `verify` then fails only on the coverage of `presentation`, which the case `names the person after their username when the body names nothing, and sends no address the token lacks` of `provision-account.controller.spec.ts` covers. Projects initialised with 0.83.1 or earlier keep their `scripts/openapi.ts` and `scripts/events.ts`, which know no mark and need none.

## 0.83.1

0.83.0 was set but never published: four fixes reached `main` before its version did, and 0.83.1 holds them with the rest. No version 0.83.0 is on the registry.

**`DomainRefusal` in the kernel: one class per refusal, named after it, built by static factories named after what it is about.**
`class InsufficientFunds extends DomainRefusal { readonly code = BankingCodes.InsufficientFunds; static forAccountId(..) { return InsufficientFunds.refusal(message, facts) } }`,
thrown as `InsufficientFunds.forAccountId(account.id, missing)`. The class sets the code, read from a
closed list of the codes of the context; `refusal(message, facts?)` types the facts of each factory,
`.exposing(..)` and `.causedBy(..)` work as on `ConceptError`, and `InsufficientFunds.is(error)` narrows
with those facts. `ConceptError` and `DomainRefusal` now share `FactualRefusal`, which `@ddd-ts-kit/http`
reads to write the exposed facts of either form in the problem document. `isRefusal(error, SchedulingCodes)`
takes the closed list of the codes of a context and narrows to one of them, so that a `switch` on the code
is exhaustive. Nothing changes for a project that writes `ConceptError`.

**`init` writes `"stack.refusals": "named"`: a refusal is a class of its own, named after what is refused, built by static factories named after what it is about, its code read from the closed list of its context.**
`throw SlotTaken.forCalendar(calendar.id, slot.startsAt)`, where `SlotTaken` extends `DomainRefusal` in
`domain/errors/slot-taken.error.ts` and reads `readonly code = SchedulingCodes.SlotTaken` from
`domain/errors/codes.ts`, the list `SchedulingCodes` of every code of the context and its union type
`SchedulingCode`. `ddd-ts-kit generate error <context> <Refusal> <factory> [--code CODE]`
(`generate error banking InsufficientFunds forAccountId`) writes the class, its entry in `codes.ts`, the
factory and its spec case, each when absent; run again, it changes nothing. A factory starts with `for`,
`with`, `because`, `on` or `at` (`forCalendar`, `withNotice`, `becauseOf`); the code defaults to the refusal
in constant case and is unique in the context. Under `named`, `errors/through-factory`,
`errors/constructor-not-public`, `errors/code-unique` and `errors/known-code` judge the classes of
`DomainRefusal` and the values of `codes.ts`; `errors/factory-name` refuses a class named `...Error` and a
factory without one of the five prefixes; the new `errors/code-listed` of `ddd-ts-kit check` holds the list
(each refusal class reads its code under its own name, `codes.ts` exists as soon as one does, every key is a
refusal class of the context, every value a string literal in constant case, the list is `as const`);
`language/glossary-term` judges every class of `domain/errors/` under `named` as it judges an aggregate,
each word of its name a term of the glossary of its context, a refusal class allowed the qualifiers
`invalid`, `unknown`, `already`, `too`, `no`, `missing` and `required` besides (`SlotTaken`, `BookingTooLate`
and `InvalidAppointment` pass with `Slot`, `Take`, `Booking`, `Late` and `Appointment` in the glossary);
`codes.ts` is not judged. `generate error` refuses a refusal named with a word the glossary does not define,
and `--term "<Term>=<meaning>"` adds it in the same command. `generate domain-error` is refused under
`named`, pointing to `generate error`. The two earlier
forms keep working as they are: a project that says `"factories"` (one `ConceptError` class per concept)
is judged by the rules of that form, and a config without the key is still `classes`.
`ddd-ts-kit error-factories` now moves a project to `named` (`--to named`, the default), from either form: `--plan`
proposes, per refusal, a class (the PascalCase of its code, which it keeps) and a factory (`for<Concept>`),
both editable; `--apply` writes `codes.ts` in each context, one class file per refusal and its spec,
rewrites every usage (`AppointmentError.ended(a, b)` becomes `AppointmentEnded.forAppointment(a, b)`,
`AppointmentError.is(error, 'APPOINTMENT_ENDED')` becomes `AppointmentEnded.is(error)`, imports included),
removes the concept classes left empty, sets the key, and lists what it cannot rewrite (a bare
`AppointmentError.is(error)`, `CodeOf<typeof AppointmentError>`); `--plan` and `--apply` both list each class
whose name uses words the glossary of its context does not define. `--to factories` keeps the earlier move
from one class per error to concept classes.

To move: nothing is required, a project keeps its form. To adopt named refusals, run
`npx ddd-ts-kit error-factories --plan`, edit the class and factory names in `error-factories.plan.json`,
then `npx ddd-ts-kit error-factories --apply`, run the formatter and `npx ddd-ts-kit check`, and settle
the lines it lists as left to you.

**`event-sourcing/upcaster-required` sees a change inside the type arguments of a stored shape.** The fingerprint of a stored event read a member such as `totals: Record<string, number>` as two pieces split at its comma, and sorted them with the other members: `{ a: Record<string, number>; b: Record<number, string> }` and `{ a: Record<string, string>; b: Record<number, number> }` had one fingerprint, so a stored event could change in place unseen. A member is now read whole, an arrow `=>` inside its type arguments included. A version recorded by 0.82.0 or earlier for such a type is still taken for the same shape, `docs --stored-events` records it again as the kit reads it now, and `docs --check` reports it (`formerly recorded <event> version <n> in stored-events.lock.json`, `formerlyRecorded` in JSON) until it is.

To move: in a project whose stored events hold a type argument list with a comma, a semicolon or a line break (`Record<string, number>`, `Map<K, V>`), `docs --check` fails right after the upgrade, and with it the generated pipeline (`npm run docs:check`), until the lock is recorded again: run `npx ddd-ts-kit docs --stored-events` once, with the codecs as they are, and commit `stored-events.lock.json` in the same pull request as the upgrade. It rewrites only the versions `docs --check` lists as formerly recorded. Any other shape keeps its fingerprint, and its project sees no change.

**`signedDownloadUrl` and `signedUploadUrl` of `LocalFileStorage` and `InMemoryFileStorage` reject the promise they return for a key or an expiry they refuse.** They threw at the call, before any promise, so a `.catch(...)` chained on the call missed the `FileError` (`INVALID_FILE_KEY`, `INVALID_FILE_URL_EXPIRY`). They now behave as `S3FileStorage` always did; code that awaits the call sees no difference.

**`authz/policy-asked` reads the permission of `definePolicy` from the object written as its first argument only.** It took the first `{` anywhere after `definePolicy(`: in a file holding `definePolicy(options)` and, further on, any object with a `permission` entry, that permission counted as refined by a policy, and every handler of a use case requiring it was reported as never asking it. A policy whose options are not written in the call refines no permission the rule can see, as before.

**The `decorators()` plugin of `@ddd-ts-kit/testing/vitest` compiles again a cache entry that lost its output or its map, and replaces it.** An entry whose directory was left without its emitted file or its source map failed every compile of its file with `ENOENT` until the cache directory was removed by hand.

**`config/valid` no longer says the contracts are written in YAML only.** An unknown `openapi.format` was reported with "the contracts are written in YAML" although `json` is accepted too; it now reads "a format the contracts are not written in", its fix listing `yaml` and `json`. A document of `openapi.documents` with a wrong name is told its file is `openapi/<name>.json` when the contracts are written in JSON, instead of `.yaml` whatever the format.

**`InMemoryReadModelTable` refuses to insert an entry without a `row`, as the Knex, Prisma, Drizzle and TypeORM tables do.** Its `insert` stored such an entry as the trace of a deleted row and answered `true`, where every ORM adapter answers `false` and writes nothing, so a test over the fake could pass where the real table did not. `TableReadModelStore` never inserts such an entry, so a read model written through it sees no difference. `readModelStoreContract` of `@ddd-ts-kit/testing` now holds every adapter of `ReadModelTable` to it.

**`@ddd-ts-kit/audit`: inside a unit of work, `KnexAuditTrail` and `DrizzleAuditTrail` write the entries at its commit, so an append no longer ends in a PostgreSQL deadlock (`40P01`).**
An append used to lock the head of its chain at the call to `record` and hold it until the commit. A
unit of work that recorded (an authorization decision, an entry by hand) and then locked a row could
deadlock with another unit of work of the same tenant that held the row and appended to the same chain,
the head being created or not: PostgreSQL killed one of them with `40P01`, which reached the caller as an
error 500. The same happened between two units of work that appended to two chains in opposite orders.
The records of a unit of work now wait for its commit (`atCommit` of the kernel): they are written last,
after the work and its `before-commit` handlers, each chain once, the chains in the order of their names.
The head is the last lock a transaction takes, every transaction takes the heads in one order, and a unit
of work still at its work no longer makes the other writers of its tenant wait. Outside a unit of work an
entry is written at once, as before. Nothing changes in the tables, the hashes or the chains already
written.

To move: nothing for most projects. An entry recorded inside a unit of work is no longer visible inside it
before the commit, and a refusal of the store (an `id` written twice) now fails the commit instead of the
call to `record`: a test or a handler that read the trail back inside the same unit of work reads it after
the commit.

**A deadlock or a serialization failure anywhere in the transaction of a unit of work rejects it with `TransactionConflictError`, a `ConcurrencyError`, instead of the raw error of the driver, and `@ddd-ts-kit/http` answers `CONCURRENCY_CONFLICT` with 409.**
When two transactions take the same locks in opposite orders, PostgreSQL gives up one statement of the
cycle with `40P01`, the one it chooses: an append of the event store or of the audit trail, which the
store already turned into a `ConcurrencyError`, but just as well the update of a row of the other
transaction, which reached the caller as an unexpected error (a 500 through `@ddd-ts-kit/http`). The same
went for a serialization failure (`40001`) under REPEATABLE READ or SERIALIZABLE. `withinUnitOfWork`, which
the units of work of `@ddd-ts-kit/knex`, `@ddd-ts-kit/drizzle`, `@ddd-ts-kit/prisma` and
`@ddd-ts-kit/typeorm` are built on, now rejects the outermost unit of work with `TransactionConflictError`
(code `CONCURRENCY_CONFLICT`, the error of the driver as `cause`) for `40P01` and `40001` of PostgreSQL,
the `40001` of a MySQL deadlock and `P2034` of Prisma, whatever wraps them. Nothing of the transaction
committed, so the command can run again. `ConcurrencyError` takes an optional `cause`. `DEFAULT_ERROR_MAPPING`
of `@ddd-ts-kit/http` now maps `CONCURRENCY_CONFLICT`, a lost update included, to 409 Conflict: it fell
back on 422, which a client reads as a request to correct, not to send again.

To move: a project that recognised `40P01` or `40001` itself, around a command or in its error mapping,
reads `ConcurrencyError` (or the code `CONCURRENCY_CONFLICT`) instead. A client or a test that expected 422
for `CONCURRENCY_CONFLICT` expects 409; a project that wants 422 back passes `{ CONCURRENCY_CONFLICT: 422 }`
to `createErrorMapper`.

## 0.82.0

**`drizzle-generate --replay` replays only what forks, and refuses to lose a migration edited by
hand.** The replay first reads the history on disk: when the journal lists every migration in
order, each snapshot from the one before, the branch's already follow the trunk, and nothing is
generated again (a name that changes, `working-` dropped, is renamed in place). Otherwise it
deletes the branch's migrations and generates them again on top as before, then compares each
generated one with what the branch had: when drizzle-kit now writes other statements (its SQL was
edited by hand, or the trunk changed what it changes), it puts the migrations folder back as it
found it and refuses, naming the statement that differs; the fix is to generate that migration on
top by hand and write the edit again, after which a replay, or `merge-trunk --continue`, finds
nothing forked. Several migrations of a branch that change the schema and fork are still
refused rather than joined: drizzle-kit diffs the final schema and cannot split them again, and
one migration in their place would join steps planned apart (a table, then a constraint once it
is filled, fails on a database that holds rows). Its fix said to generate them as one; it now
says to generate them again one at a time, in their order. Measured with the real drizzle-kit
0.31.11: the replayed history is applied by `drizzle-kit migrate`.

**`persistence/primary-key-order` (a warning).** Under drizzle-kit, a migration that adds the new
primary key of a table before its old one is dropped, or drops a column before the key that holds
it, is reported on the line of the statement that runs too early: PostgreSQL refuses it when it
runs. `drizzle-generate` already warned once when it wrote one; the rule keeps reporting it. Fix:
drop the old key first, in that migration while it is still unapplied, or write it with
`--custom`. `ddd-ts-kit check --rule persistence/primary-key-order` lists the migrations to take
up; the rule stays a warning in this version.

**Two migrations kept apart.** The `persistence` skill and the persistence page say how: change
the schema in two steps, with a `db:generate` after each, since one `db:generate` writes every
change since the last migration as one.

**A cron accepts the shorthands `@hourly`, `@daily`, `@weekly`, `@monthly` and `@yearly`.**
`@Scheduled` and `ddd-ts-kit generate job --cron` read `@yearly` and `@annually` as `0 0 1 1 *`,
`@monthly` as `0 0 1 * *`, `@weekly` as `0 0 * * 0`, `@daily` and `@midnight` as `0 0 * * *` and
`@hourly` as `0 * * * *`, in any case, and fire on the occurrences of those five fields (`@hourly`
keeps its rhythm when clocks change, as `0 * * * *` does). A diagnostic and `ddd-ts-kit docs` show
the shorthand as written. `@reboot` and any other `@word` are refused by both with the same
message, which lists the shorthands accepted: a scheduled job has no occurrence at start.

**A lint warning fails the lint of a generated project.** `lint` and `ci:lint` ran `eslint .`,
which exits 0 on warnings: `verify` and the pipeline passed them, a new one as well, and they
piled up. `init` now writes `ddd-ts-kit lint` for both, and the example application runs the
same: the ESLint of the project, through its API (its paths, `--format` and `--fix` as ESLint
takes them), failing on an error and on a warning alike, but on a warning of a rule of the kit in
transition. A rule a version adds, or what a rule judges more, is a warning for one minor version
and an error at the next; its documentation names that version (`transition`), and `ddd-ts-kit
lint` shows its warnings and lists them after the report, one line per rule with the version that
makes it an error, without failing on them. An upgrade of the kit therefore never turns a green
lint red, which a plain `eslint . --max-warnings 0` would. The preset keeps its warnings as warnings (`complexity`, `max-depth`,
`clean/function-size`, `clean/no-flag-argument`, ...) and `init` writes no suppressions file: a
new project has no warning, so the first one fails `npm run lint`, `verify` and the lint job on
GitHub and GitLab. The hook before a commit is unchanged: it shows a warning without stopping the
commit. The quality-gate skill says so; the workflow is in
[Quality baseline](docs/tools/quality-baseline.md#warnings-fail-the-lint).

To move: nothing changes until the project acts. `npx ddd-ts-kit init` keeps an existing `lint`
and `ci:lint` and notes what the kit expects; `doctor` lists them as written otherwise, which
`doctor --strict` does not fail on. To take the limit, run `npx eslint .` and settle each
warning: fix it, or raise its rule to `error` (its id in the `rules` key of
`ddd-ts-kit.config.json` for a rule of the kit, a block after the preset in `eslint.config.mjs`
for `complexity` or `max-depth`) and record the existing findings with
`npx eslint . --suppress-rule <rule>` (or `--suppress-all`) in `eslint-suppressions.json`,
committed; once one is fixed, `npx eslint . --prune-suppressions` removes its entry, and the lint
fails until it does. Then set the two scripts to `ddd-ts-kit lint`, or run
`npx ddd-ts-kit init --force`, which also writes every other file and script of the kit over the
project's. Update the plugin.

**`check --explain` follows the violations with the reason of each rule they report.** A reviewer
of a pull request ran `ddd-ts-kit explain <rule-id>` for each rule `check --changed-since` named.
`--explain` prints, after the violations, one block per rule reported, however many times: its
id, its description and why it exists, as `explain` gives it without the examples; for a rule
another tool decides, where it is checked. `--format json` adds an `explanations` array.
`--format github` and `--format gitlab` keep one annotation per violation and end the message of
each with `Why: <reason>`, since a pull request shows an annotation alone on its line and a Code
Quality report has no place for text beside its issues; the fingerprints do not change. It
combines with paths, `--rule`, `--changed-since` and `--clean-only`. Without it, the output is
the same as before.

**`doctor` checks the environment of a checkout.** A new worktree starts from nothing, and what
goes wrong there is its environment: `verify` failed late, on a symptom. After what an upgrade
left to do, `npx ddd-ts-kit doctor` now says what this checkout lacks to run the project, read
from its files without network: the running Node against `engines.node` (`node engines.node:
unsupported`) and the version `.nvmrc` names; `node_modules` missing or installed before the
lockfile last changed (`install node_modules: missing`, `outdated`); `ddd-ts-kit` and every
`@ddd-ts-kit/*` package installed at the version of the running CLI (`install <package>: not
installed`, `other version`), where the package findings read the ranges of `package.json`, in
the install of its workspace for a project inside one; and,
with a `.gitmodules`, every submodule initialised (`submodule <path>: not initialised`). Each comes
with its fix (`nvm use`, `npm ci` in the dialect of the project, `git submodule update --init
--recursive`). `--strict` now also exits 1 while the checkout cannot run the project: a Node
outside `engines.node`, no `node_modules`, a package of the kit not installed or at another
version, a submodule not initialised. A Node `.nvmrc` does not name and a lockfile changed since
the install are said without failing it. A project or a pipeline that runs `doctor --strict` where
no dependencies are installed fails from this version: install first. `--json` gains the areas
`node`, `install` and `submodule`. The `parallel-work` skill runs it in a worktree made otherwise.

**`init` records the version that wrote the files of the platform.** `ddd-ts-kit.config.json`
now starts with `"initVersion"`, the version of the CLI whose `init` wrote the files it owns;
`init --force` rewrites it, and `init` run again to add a context leaves it. Nothing reads it yet:
it is the first step of an `init` that tells, after an upgrade, a change of its templates from an
adaptation of the team. A config without the key stays valid.

To move: nothing; `init --force` adds the key to a project initialised before it existed.

**An adapter that nothing wires is reported.** `declarations/port-adapter-wired`
(`ddd-ts-kit check`, a warning) reports a class of `infrastructure/` that implements a port of
`domain/repositories/` or `application/ports/` and that nothing wires: in the declared style it
carries no `@Repository`, `@Gateway` or `@Adapter`, and in both styles no file of the composition
root (`<context>.module.ts`, `main.ts`, `apps/<context>/main.ts`, the platform directory) imports
it. `declarations/role-declared` reads a role file by its suffix, so such a class in a file without
one was reported by no rule and only showed at run time as a missing binding. A file that still
carries a `TODO(domain)` or `TODO(platform)` is not judged yet: an adapter the generator wrote
before the outside system is ready is listed by `ddd-ts-kit todo` until it is wired. To move, run
`ddd-ts-kit check --rule declarations/port-adapter-wired`, then declare each reported class
(`@Gateway(Port)` in a `*.gateway.ts`, for example) or bind it in the module file; one kept
unwired on purpose gets its decision record in `docs/adr/` and
`// ddd-ts-kit-disable-next-line declarations/port-adapter-wired -- ADR-NNNN: <why>` above the class.
It becomes an error in the next minor version.

**The plugin and the packages share one version: 0.82.0.** The plugin numbered itself apart
(0.81.0 while the packages were at 0.27.0), so one agent showed a version and another the other.
From this release on, the release sets the version of the plugin with the version of the
packages; the version its skills describe already was that of the packages. The packages jump
from 0.27.0 to 0.82.0, above the last version of the plugin, so that an installed plugin is still
updated; no version between them was published. The plugin now changes with each release of the
kit, and an urgent fix of it is a patch release of the kit.

To move: upgrade the packages of the kit to 0.82.0 together, as at every release, and update the
plugin; from now on its version is the version of the kit.

## 0.27.0

**The worktrees of a project live inside it, and a new project writes its code in a worktree.**
`worker-scope`, `story-scope` and the new `ddd-ts-kit worktree <name>` (any other piece of work,
on `work/<name>`, cut from `origin/main` when run from the trunk, installed) open their worktree
in `.worktrees/` of the main checkout, whichever worktree they run from, instead of a sibling
folder `../<project>-<name>`; `plan-waves` names `.worktrees/<context>-<batch>`. `init` lists
`.worktrees/` in `.gitignore`, the formatter, ESLint, the checker and the Docker context leave it
out. A new project gets `"worktrees": "required"`: the guard of the plugin refuses the code of a
context and the generators that write it (`context`, `adr` and `acceptance` aside) in the main
checkout of the trunk, and says so at session start with the command that opens a worktree; the
conductor of a parallel build writes its contracts and skeletons in a worktree of its own and
lands them as a pull request. In a worktree of `.worktrees/` without its own `node_modules`,
whose Node would resolve the packages of the main checkout above it, the guard refuses that code
until it is installed. `story-scope` and `worktree` take the remote branch of the trunk as their
base only from the trunk itself: any other branch is its own base.

To move: nothing is required. A project started before has no `worktrees` key, read as
`"advised"`: the guard only says where the code goes. Run `npx ddd-ts-kit init` once to add
`.worktrees/` to `.gitignore` (until then the commands open their worktrees next to the project,
as before, with a note), commit it, and set `"worktrees": "required"` when the team works in
worktrees. Update the plugin, and `@ddd-ts-kit/eslint-plugin` for its ignore of `.worktrees/`;
add `"!**/.worktrees"` to the `files.includes` of `biome.json`. A worktree opened before keeps its
place: `git worktree move <path> .worktrees/<name>` moves it.

**Where the open stories meet, while they are built.** The new command `ddd-ts-kit stories`
lists the stories open in the worktrees of the repository and, for each pair that meets, the
contexts the rows of both name, the files both worktrees change (committed or not, those
`merge-trunk` settles by their kind aside), and what merging the branch of one into the other
would leave to settle by hand and what `merge-trunk` settles alone, computed with
`git merge-tree` without writing anything; for each story, how far it is behind its trunk and
what bringing the trunk in would leave to a person. From the worktree of a story it names the
stories that one meets. The guard of the plugin says it at session start in the worktree of a
story, with the trunk that moved and a last fetch more than an hour old, and says once per file
when the session writes a file another open story changes. `story --gate close` now also waits
for the trunk merged in (the phase `trunk`), and `story-scope` cuts a story from the branch the
current one follows (`origin/main` for `main`) when it has one, so that a `git fetch` is enough
to see the trunk move: nothing of the kit goes to the network. The skill `story` reads
`stories` before cutting the rows and before each row, and fetches before closing.

To move: `npx ddd-ts-kit init` adds the permission of `npx ddd-ts-kit stories`; update the
plugin. A story opened before this version keeps its base: `story-scope` resumes it as it was.

**One session takes one user story to its pull request, one story per terminal.** The new skill
`/ddd-ts-kit:story <code>` (run by the owner) works in the worktree of the story: it asks every
question at once, then without stopping writes `docs/architecture/stories/<code>.md` (statement,
questions and answers, acceptance criteria, decisions), the rows of the story, a design review
section per row in `docs/architecture/reviews/<code>.md` read by `architecture-reviewer`, the
acceptance written and locked; it builds row by row with one `context-builder` agent confined to
one context, merges the trunk in, reviews, verifies, writes `## Report` (each provisional
decision, compromise and amendment) and opens the pull request. New commands:
`ddd-ts-kit story-scope <code>` opens the worktree of a story on `story/<code>` (or finds it
again), refuses a story open in another worktree and names the other open stories with the
contexts they change; `ddd-ts-kit story [<code>] [--gate build|close]` says where a story stands,
phase by phase, and its next step; `worker-scope <context> --here` briefs the next agent inside
the worktree of a story, without a worktree of its own. In the worktree of a story, the guard of
the plugin refuses any code of a context until `story --gate build` passes, says the phase at
session start, and refuses once to end the session before the report. New guide:
[story workflow](docs/guides/story-workflow.md).

To move: update the plugin; `npx ddd-ts-kit init` adds the permissions of `story` and
`story-scope`.

**A story's acceptance tests are written, locked and run before its code, and a locked scenario
changes only with its criterion.** A story states its acceptance criteria in
`docs/architecture/stories/<story>.md` (`- AC1: ...` under `## Acceptance criteria`).
`ddd-ts-kit generate acceptance <story>` writes `test/acceptance/<story>.acceptance.spec.ts`, an
`it.todo` per criterion (per slice row when the story states none), on the support of
`test/e2e/`. Each scenario names the rows that make it pass and the criterion it proves
(`'#US5.02 AC1 ...'`) and runs wrapped in the new `pending(...)` of `@ddd-ts-kit/testing/e2e`:
it passes while an assertion fails, and fails once the scenario passes (the slice removes the
wrapper) or stops on anything but an assertion (the scenario is broken). The new command
`ddd-ts-kit acceptance [<story>]` reads the scenarios against the rows of `slices.md` and the
criteria: `--gate written` before the code (every slice row and criterion covered, nothing left
to write, the acceptance locked), `--gate passing` before the story closes. `--lock` writes
`test/acceptance/<story>.acceptance.lock.json`, the fingerprint of each criterion and scenario
(the wrapper, the layout and the comments aside). Afterwards a criterion changed, or a scenario
changed or removed while its criteria were not, is reported whatever the gate, and locking again
takes a verdict `amend` on that very version from the new `acceptance-judge` agent, which compares
the locked version, the new one, the criterion and the owner's answers
(`test/acceptance/verdicts/*.md`); a refusal wins, and the verdicts become amendments the command
lists for the owner to validate. The guard of the plugin lets a sub-agent only remove
`pending(...)` in an acceptance spec, refuses it `acceptance --lock`, lets the judge alone write a
verdict and nothing else, refuses the lock and the verdicts to any hand edit or shell write, and
refuses an acceptance spec written by hand instead of generated. `verify-slice` stages the
acceptance spec with the slice. The new rule `test/acceptance-black-box` (a warning) refuses an
acceptance spec that imports from the source root anything but the builders and the published
language of a context. The skills `testing`, `use-case`, `plan-slices`, `quality-gate`,
`parallel-work` and the `context-builder` agent follow.

To move: a new project runs its acceptance specs with `npm run test:e2e`; in an existing one, add
`'test/acceptance/**/*.acceptance.spec.ts'` to the `include` of `vitest.e2e.config.ts` (the
`testMatch` of `jest.e2e.config.js`). `npx ddd-ts-kit init` adds the permission of
`npx ddd-ts-kit acceptance *` and the refusal to edit a lock; update the plugin.
`ddd-ts-kit check --rule test/acceptance-black-box` lists the acceptance specs to take up.

## 0.26.0

**The guard recognises the CLI of the kit however it is launched.** The refusal of
`worker-scope` to a sub-agent (without `--dry-run` or `--resume`) and the refusal to a worker of a
generator that writes shared files or another context read the command word by word: the
`ddd-ts-kit` binary (`npx`, `npm exec`, `pnpm exec`, `bunx`, `node_modules/.bin`), the entry file
of the CLI run by node (`node .../dist/bin.js`) and the kit script of a project
(`node scripts/kit.mjs`) are held alike; until now only `ddd-ts-kit <command>` was.

**A context-builder is warned before its turn limit, and the conductor resumes a stopped worker
from `worker-scope --resume`.** An agent cannot count its turns, and one that stopped at its limit
left the conductor to inspect the worktree by hand to write the next message. The guard of the
plugin now counts the tool calls of a `context-builder` inside the hooks that already run on its
shell commands and its writes (no hook on every tool call: an ordinary session starts no more
processes) and adds two notices, once a run: finish the slice under way, then stop changing code,
commit what passed and end with the report. It records the agent's runs in its worktree
(`.ddd-ts-kit/agent.json`), restarts the count at each launch or resume (`SubagentStart`), and,
when the agent ends on its own (`SubagentStop`), keeps it going once to commit a slice that passed
`verify-slice` or to rewrite a stale report; both hooks are filtered by the agent. In a worker's
worktree, `verify-slice` prints the exact commit command with the trailer `Slice: <row>` and keeps
its result in `.ddd-ts-kit/verification.json`. `status --workers` adds a `state:` line per worker
(`progress` in JSON), and `worker-scope <context> --resume` reads where a stopped worker stands
and prints the `SendMessage` text for its agent, or the briefing of a new agent holding the row
under way only and the files left. A session start names the workers to resume. `worker-scope`
without `--rows` now briefs the first batch `plan-waves` cuts for the context (one or two rows),
with a note naming the next, and the briefing carries the turn budget. The parallel-work skill
says what to do on each kind of stop, with a limit of two stops on one row.

To move: update the plugin; the conductor's skill may now use `SendMessage`. A worker briefed
before this version commits without the trailer: its rows are matched in order with its
`feat(<context>)` commits and shown `(by order)`.

**`story-check` says whether a story or a milestone can close.** The kit said that a slice may
merge with `TODO(review)` markers while a story closes only once none of its own is left; nothing
checked it. `npx ddd-ts-kit story-check <code>` (`M1` for the rows `M1.01`, `M1.02`: the id
without its last `.<number>`) exits 0 when every row of the story is `done` in
`docs/architecture/slices.md` and no marker of its own is left, 1 listing the rows not done with
their status and each marker that keeps it open, with why it is the story's, its `file:line` and
its fix (handle it, or dismiss it by a decision record with `generate adr`, then delete the
marker), and 2 on a code no row carries or without a slices table. Since several stories often
build one context at once, a `TODO(domain)`, `TODO(platform)`, `it.todo` or `TODO(review)` is
attributed before it blocks: to the rows its text names (`#M1.03` or `M1.03`), else to the rows
the commit that wrote its line names (`git blame`, once per file: its `Slice: <id>` trailer, else
the ids its message names), else, not committed in a worker's worktree, to the rows of
`.ddd-ts-kit/worker.json`. A marker of a context that belongs to no row blocks only when no other
open story has a row in that context, and is listed without blocking otherwise; `--strict` blocks
on every marker of the story's contexts. `status` adds a line for a story whose rows are all done
while markers of its own keep it open (`story M1: every row done, 3 markers left: npx ddd-ts-kit
story-check M1`, `slices.unclosed` in `--json`), and `init` allows `story-check` to the agent. The
plan-slices, quality-gate and parallel-work skills and the architecture-reviewer agent run it
before a story or a milestone is declared closed, and the review now writes each non-blocking
remark as `TODO(review): #<row id> <remark>`.

To move: `npx ddd-ts-kit init` adds the permission to `.claude/settings.json` (`doctor` names it
while it is missing). Name the row in the `TODO(review)` markers already written
(`TODO(review): #M1.03 <remark>`) so that each is held against its own story.

**`language/declared-vocabulary` accepts a word of another language when its type says so.**
A context that reads a published payload or an outside record meets words that spell a value of
its own vocabulary (catalog publishes a `state` of `'draft' | 'issued'`, billing declares
`InvoiceStatus` with the same strings); the checker and ESLint reported them, and the only way out
was to write `InvoiceStatus.Issued` for a word of catalog. Outside `domain/`, such a word is no
longer judged when its type says which language it belongs to: a key of a table typed
`Record<T, ..>`, a value of one typed `Record<.., T>` (by an annotation or `satisfies`), or a
literal written `'issued' satisfies T`, `T` being one type imported from a published language,
imported as a type from a package, or imported from or declared in
`infrastructure/anti-corruption/` or `infrastructure/external/`; there, the literal types of an
interface or a type alias that describe an outside record are not judged either. The compiler
holds the spelling of such a word. A key of a table typed by the vocabulary of the context, a
comparison or a `case` without `satisfies` and a value of the context in a translation table are
still reported, and in a file that reads another language the fix names the types it reads from
there and how to type the literal by one (ESLint message `rawBesideOtherLanguage`).

Nothing to move: the rule only reports less. A workaround such as
`[InvoiceStatus.Issued]: InvoiceStatus.Issued` in a table keyed by a foreign type can be written
with the foreign word again, `'issued': InvoiceStatus.Issued`.

**The git hooks run in every worktree, and fail loudly where they cannot.** The `lefthook.yml`
that `init` writes starts with `lefthook: node_modules/.bin/lefthook`. The hooks of a repository
are shared by all its worktrees; until now the hook script held the absolute path of the lefthook
of whichever checkout installed it last, then fell back to other launchers. Once that checkout was
removed, a worktree without its dependencies skipped every check silently, or had pnpm install
the project inside it. Now each checkout runs its own lefthook, and one without its dependencies
fails the commit with `node_modules/.bin/lefthook: not found`. The repository of the kit does the
same.

**`worker-scope` installs the dependencies of the worktree it creates.** It runs the clean install
of the package manager of the project there (`npm ci`, `pnpm install --frozen-lockfile`),
quietly, and its notes say how long it took. When the install fails, the note gives the end of
its output and what to run; `--no-install` leaves the install out, with the same note.
`--dry-run` and a worktree it keeps install nothing.

**`doctor` checks the git hooks.** Under a new area, `hook`: a `lefthook.yml` without the
`lefthook:` line (missing, fails `--strict`), and a pre-commit hook this clone has not installed,
or that lefthook did not write (said, never failing `--strict`: it is a state of one clone).
Outside a git repository only the file is judged.

**`status --workers` says which worktree lacks its dependencies.** `dependencies not installed`
in the line of a worker whose copy of the project has no `node_modules`; `installed` in `--json`.

**The guard holds the shell of a worker to its scope.** For a `context-builder` agent with its
`.ddd-ts-kit/worker.json`, a file the shell writes by name is judged as a write of the Edit and
Write tools: an in-place edit (`sed -i`, `perl -i`), a redirection (`>`, `>>`, `&>`) or `tee`
pass inside the scope of the worker and are refused outside it (a shared file, another context,
a generated file, another checkout) or on a path only the shell knows (`"$FILE"`); so are `cp`,
`mv`, `rm`, `touch`, `truncate`, `dd`, `install`, `ln`, `find -delete`, `git checkout -- <path>`,
`git restore`, `git rm`, `git mv` and `git clean` outside its scope, and `git apply` and `patch`
always. Inline code given to an interpreter (`node -e`, `python3 -c`, `-` or a heredoc) cannot be
read in advance: it runs, the guard notes the files outside the scope before it, and at the next
command or write of that worker a file it changed there stops the worker until it is put back,
with the `git restore` or `rm` the refusal names, allowed for those files only. Commands nested
in `bash -c`, `eval`, `$(...)`, `xargs` and `find -exec` are read the same way. Output to
`/dev/null`, a descriptor (`2>&1`) or a path out of any project (the system temp directory)
stays free, and so does a heredoc fed to git (`git commit -F - <<EOF`). The conductor and the
other agents are not held to it.

**The guard refuses a worker another formatter.** `npx prettier` in a project whose `format`
script runs Biome, and a bare `npx biome` (without `--no`: it can run an unrelated package of the
registry named biome, which formats nothing), are refused with "format with `npm run format`
only, then `npm run lint:fix`".

**The guard reads a dependency change wherever its flags stand.** `npm i -D zod`,
`npm install --save-dev zod`, `pnpm add -D zod`, `yarn add --dev zod`, `npm i zod@1 --save-exact`
are refused to a worker like `npm i zod`; `npm ci`, `npm install` and
`pnpm install --frozen-lockfile` stay free. At session start, a worktree whose `package.json`
already lists the kit but has no `node_modules` is told to run the clean install, not to install
the kit.

**Format, then lint.** The briefing of a worker, the `context-builder` agent and the `quality-gate`
and `clean-code` skills say `npm run format`, then `npm run lint:fix`: when Biome wraps a long
line, the lint then asks for a blank line around it, and that finding is expected.

**A new project has no warning on its first commit.** The `vitest.config.ts` that `init` writes
declared its two projects inside the function of `defineConfig`, 32 lines long against the limit
of 30 of `clean/function-size`. They are constants of the file now.

To move:

- add `lefthook: node_modules/.bin/lefthook` at the top of `lefthook.yml` (or
  `npx ddd-ts-kit init --force` writes the kit's file over yours), then `npm run hooks:install`
  once per clone; `npx ddd-ts-kit doctor` says whether it is done;
- `worker-scope` now installs the dependencies of a new worktree: drop an `npm ci` you ran after
  it, or pass `--no-install` to keep doing it yourself;
- optional: the `vitest.config.ts` of a project generated before can take the same shape
  (`npm run lint` warns `ddd-ts-kit/clean-function-size` on it while it is over the limit).

**`cited` reports the names of a row's design that the trunk removed or renamed.** The design of
a row is its `Slice` and `Start with` cells and its rule lines in `slices.md`, the section of a
document of `docs/architecture/` whose heading names the row, and a document that names it or that
its rule line links to (by convention a design review in `docs/architecture/reviews/<topic>.md`,
one `## #<id> <slice>` heading per row). `npx ddd-ts-kit cited [<context>] [--rows <id,...>]
[--base <ref>]` reads the names it cites as code (paths, classes, `Class.member`) against the
ref, from git, and reports only what has evidence: a name its history removed, with the commit and
what replaced it (the file it was renamed to, a file the same commit added); a place the canonical
tree refuses; a name never there when a close name of the same part (a port for a service) arrived
after the line was written. A planned name stays silent, and so does a name whose sentence says
it was removed. `--removed-since <ref>` lists instead the names a change removes that such a
design still cites. It reads only and exits 0; `init` allows `npx ddd-ts-kit cited *` to agents.

**`worker-scope` and `verify-slice` read the design of the rows.** The briefing names, under each
row, the documents of its design, then the names the base does not have (eight lines at most,
the rest in `--json` under `citations`), and the conductor gets a note naming the lines to correct
on the trunk; a local base behind its upstream and a shallow clone are noted. `verify-slice` ends
with the names the slice removes that the design of a row not done still cites, the worker's own
rows left out: informational, it never fails on them.

**`tree/documented-paths` judges paths written relative to a context.** A path of
`docs/architecture/` that starts with `domain/`, `application/`, `infrastructure/`,
`presentation/` or `published-language/` is judged in every declared context, their extra
directories considered, and reported when every one of them refuses it. The rule stays a warning.

To move: `npx ddd-ts-kit check --rule tree/documented-paths` lists the paths of
`docs/architecture/` the canonical tree refuses, the context-relative ones included: write the
place the code has now. Before building a row designed in a document, run
`npx ddd-ts-kit cited --rows <id> --base origin/main`, and correct the names it reports on the
trunk. `npx ddd-ts-kit init` (or `doctor`) adds the permission of `cited` to the agent settings.

**`verify-merge` reports the lines, rows and tests a merge lost.** `npx ddd-ts-kit verify-merge`
reads git only and checks every merge commit since the trunk (the base of
`.ddd-ts-kit/worker.json`, then `origin/HEAD`, then `origin/main`, or `--since`) and the merge in
progress, or one named commit; a squash commit takes `--theirs <branch head>`. It reports as
errors a line one side added (or both kept) that the result lacks, a file neither side deleted
gone from the result, a row of `slices.md` done on one side and no longer done, a test or spec
file of one side gone, a migration whose description the result lacks, a conflict marker. As
warnings: a line one side removed and the merge brought back; a line one side wrote where the
other side changed the same lines, inside a block it deleted or in a file it deleted (the merge
chose between them); a line the merge replaced by lines of its own. A line laid out again, moved
to another file or an import merged into one statement is not a loss; derived files, files a
tool says it wrote, migrations and lockfiles are left out of the lines. The base is `--base`,
else a `Merge-Base:` trailer, else `git merge-base`; a `Lost-Accepted: <file:line>,...` trailer
records a removal decided on purpose, listed without failing, and a loss a later commit restored
is listed as repaired. Silent and exit 0 without a merge, exit 1 on an error, `--json` for data.

**`verify-merge` reaches projects as a warning first.** It is an estimate: on 150 merges that
resolved conflicts in three public projects, one in five still reported an error, most of them a
change of one branch dropped on purpose because the other branch had replaced the feature. So in
this version `--warn` prints the same report and exits 0, the pre-push hook of `init` runs
`npx --no -- ddd-ts-kit verify-merge --warn` (lefthook shows its output), and `verify-slice`
reports the merges since `--since` in a step of their own, `merges since <since>`, without
failing the slice. A later minor version makes the hook and `verify-slice` block on an error;
`verify-merge` run alone already exits 1 on one.

**`.ddd-ts-kit/worker.json` records the commit of the base.** `worker-scope` writes `baseCommit`,
the commit the base names when it creates or keeps the worktree, next to `base`, a moving name.
Readers accept a file without it.

**The guard refuses to a sub-agent the commands that take one side of a merge.** `git merge` or
`git pull` with `-X theirs`, `-X ours` or `-s ours`, and `git checkout` or `git restore` with
`--theirs` or `--ours` on a path under the source root or the tests, are refused to a sub-agent
with the way to resolve each hunk and `verify-merge`. A derived file outside the sources
(`openapi/`, the context map) is not judged by this rule: the conductor takes either side and
regenerates, and a worker leaves it to the conductor, its scope ending at its context. The
briefing of `worker-scope`, the parallel-work skill and the `context-builder` agent say the same.

To move: `npx ddd-ts-kit init --force` writes the pre-push job into `lefthook.yml` and the agent
permissions `Bash(npx ddd-ts-kit verify-merge)` and `Bash(npx ddd-ts-kit verify-merge *)`
(`npx ddd-ts-kit doctor` lists what is missing). Read what the hook prints after a merge of the
trunk: each error is a loss to restore, or a decision to record in the merge commit with
`Lost-Accepted:`, before a later version blocks the push on it. A worktree prepared by an older
version has no `baseCommit` until `worker-scope` runs again for it; nothing reads it yet.

**`merge-trunk` brings the trunk into a branch from its own diff, settles what a kit derives and
checks that no line was lost.** `npx ddd-ts-kit merge-trunk` makes one merge commit, never a
rebase. It finds the newest commit of the branch the trunk already holds: a squash merge is
recognised by patch id (derived files, migrations, `slices.md`, `plan.md` and lockfiles left out),
on the branch, on the branch it was stacked on, or on a local branch sharing commits with it;
else the base worker-scope recorded, when its lines are on the trunk; else `git merge-base`
(`--since <commit>` overrides). From there `git merge-tree` computes the merge, so a branch reused
after its first row landed, or stacked on a branch squash-merged since, no longer conflicts on
what landed nor keeps a working migration next to the real one. Derived files, the generated
regions of `CONTEXT.md` and of the context map, conflicts inside generated registries, the rows
of `slices.md`, the drizzle-kit journal, the lockfile and the stored-events lock are settled
without a person; the rest stays a merge in progress git understands, with what each side did in
each hunk (exit 1), and `--continue` goes on. Then the drizzle migrations of both sides are
replayed, decision records renumbered, `regenerate` runs, `verify-merge` checks the uncommitted
result (an error stops it; `--accept-lost` records a `Lost-Accepted:` trailer), and the paths of
the merge alone are committed with the trailers `Merge-Base:`, `Trunk:` and `Landed:`.
`--dry-run` previews, `--abort` undoes. The report says how many files a plain `git merge` would
leave conflicted against the branch's own diff; `--json` gives the same.

**`merge-trunk --to-land` gives the migrations of a branch their real names before its squash
merge.** Under drizzle-kit the replay drops `working-` even in the worktree of a worker; under
knex, Prisma and TypeORM each migration of the branch the trunk does not have is renamed after the
trunk's last, its content kept (TypeORM's class and `name`, Prisma's folder), and the merge stops
when a migration the trunk gained and one of the branch change the same table. The guard of the
plugin refuses `--to-land` to a sub-agent, however it launches the CLI: it is the conductor's step. `plan-waves` ends with what
runs before each merge.

**`status` counts a worker's branch from where it landed.** Once a branch was squash-merged into
its base, `status --workers` shows the commit that took it in (`landed`), counts its commits ahead
and its files from there (no stale count, no false overlap with what landed), and adds its commits
behind and what `merge-trunk` would leave conflicted now (`behind`, `mergePreview`). A row that
landed with a branch is no longer counted on its way, and `status` names a landed row the slices
file of the trunk does not mark done.

**A worker brings the trunk in with `merge-trunk`, never with `git merge` alone.** The briefing of
`worker-scope`, the parallel-work skill, the briefing template and the `context-builder` agent say
so; the guard's refusal of `-X theirs` and `checkout --theirs` points to `merge-trunk --continue`,
and `worker-scope` refusing a worktree that does not contain its base gives the `merge-trunk` that
brings it in.

To move: `npx ddd-ts-kit init --force` (or `doctor`) adds the agent permissions
`Bash(npx ddd-ts-kit merge-trunk)` and `Bash(npx ddd-ts-kit merge-trunk *)`. Bring the trunk into a
branch with `npx ddd-ts-kit merge-trunk` from now on, and run `merge-trunk --to-land --cwd
<worktree>` before each squash merge of a worker's branch. It needs git 2.40; an older git merges
only from `git merge-base`.

## 0.25.1

**The places that teach how a spec builds its test application point to worlds.** The command
handler specs `generate` writes say, in their `TODO(domain)`, that `generate test-world <context>`
writes the arrangement once in `test/worlds/` when several specs of the context share it; the
`wiring` and `use-case` skills, `docs/tools/dependency-injection.md` and the README of
`@ddd-ts-kit/di` say the same where a reader writes that arrangement.

**The example application arranges through worlds.** `identity` and `notification` get their
world, and 42 handler, projection and integration handler specs take their test application from
the world of their context, their starting data in `given`. A spec keeps its own setup when it
builds what a world does not: a database wired by hand, a handler built by hand, a fake with
constructor arguments, a platform port.

Nothing to move: specs already written keep working; a project takes a world when its specs
repeat the same arrangement.

## 0.25.0

**`generate test-world` gives the shared arrangement of a context its place, `test/worlds/`.**
`npx ddd-ts-kit generate test-world <context> [Name]` writes `test/worlds/<name>.world.ts`, the
name defaulting to the context: `a<Name>World({ now, idPrefix, given })` reads the fakes of
`test/fakes/` and the port each one implements, builds them, hands them to `given` so that a spec
stores what it starts from, then to the test application (`modules` adds the authorization of the
spec) or, wired by hand, to the buses of `createTestBuses`, each repository wrapped by
`dispatching`; it returns every fake under the name of its port. A fake that needs constructor
arguments, or, under a container, the fake of a port nothing binds or depends on yet, is left out
with a note. `test/worlds/` (`*.world.ts`) joins the canonical tree; `list` and `describe` name
the worlds of each context, and the import graph (rewritten by the next `generate`) and the knip
config of a new project keep a world no spec imports yet, as they keep a fake.
The identity preset writes its shared arrangement in `test/worlds/<context>.world.ts`, and three
handler specs of the example application use the world of `scheduling`.

**`test/helper-placed` (a warning).** A `.ts` file of a context's `test/unit/` or
`test/integration/` that is not a spec (`*.spec.ts`, `*.test.ts`) is reported: an arrangement
several specs share goes to `test/worlds/`, test data to `test/builders/`, an in-memory port to
`test/fakes/`.

To move: `npx ddd-ts-kit check --rule test/helper-placed` lists the helpers written among the
specs; move each to its place, or replace a shared arrange function by the world `generate
test-world` writes. A project created by the identity preset moves
`test/unit/identity-application.ts` to `test/worlds/<context>.world.ts` and updates the imports of
its specs.

## 0.24.0

**`plan-waves` orders the work, and `status` says when a row can start.** `npx ddd-ts-kit
plan-waves [<context>]` reads the rows of `slices.md` not done and gives waves (the rows whose
dependencies are done, then the rows waiting only for earlier waves), batches of one or two rows
per owner, the batches of one context and one wave that touch the same aggregate, the
`worker-scope` command that briefs each batch, and a merge order. A cycle, an unknown dependency,
a row without owner or an id used twice is reported alone. `status` gives each row not done its
readiness: on the trunk, on a branch (its dependencies are rows of a worker whose worktree has
commits), or waiting, with what it waits for.

**`drizzle-generate` formats, warns and replays.** After a migration, it formats the files it wrote
under `meta/` with the formatter the `format` script names (Biome or Prettier), and warns when the
SQL changes a primary key in an order PostgreSQL refuses. `npx ddd-ts-kit drizzle-generate --replay
[--base <ref>]`, run on a branch after merging the trunk, deletes the branch's migrations the base
does not have and generates them again on top of the trunk's last snapshot, with their names; the
`persistence` and `parallel-work` skills use it at the merge. It is Drizzle's only.

**Each spec opens a copy of a started test database.** With Vitest on an ORM, a global setup starts
PGlite once and saves it; every integration spec opens a copy and creates its tables there, so the
slow start is paid once per run and the code that creates the tables still counts in the coverage
of each context. `settled()` of `@ddd-ts-kit/testing/e2e`,
and `application.settled()` of the generated end-to-end support, wait until the outbox has nothing
pending instead of a fixed delay, and fail with what is still pending.

**`tree/documented-paths` (a warning).** A path of a context cited as code in a Markdown file of
`docs/architecture/` is judged as `tree/closed` judges a file: a plan, a design note or a review
that names a directory the canonical tree refuses describes a design the code no longer has. A path
that does not exist yet is not reported.

To move: `npx ddd-ts-kit check` reports, as a warning, the paths of `docs/architecture/` the tree
refuses: write the place the code has now. To take the test database template in an existing
project, regenerate `vitest.config.ts`, `vitest.e2e.config.ts`,
`src/platform/database/open-test-database.ts` and `test/e2e/support/start-application.ts`
(`npx ddd-ts-kit init --force`, which rewrites every file of the platform); plain `npx ddd-ts-kit
init` adds the setup file and the rest keeps working as before.

## 0.23.1

**`verify-slice` proposes to stage the paths of the slice only.** In 0.23.0 it listed every path
`git status` reported in the repository as the paths to commit: a file of another context or of
the platform, an editor's folder, notes or a document left at the root of a shared checkout. The
list is now closed: the files of the context, an end-to-end spec of `test/e2e/`, a working
migration with its snapshot and the journal, and the derived files `regenerate` rewrites when git
already tracks them. Every other changed path is listed as left out, never to stage with the
slice; `--json` gives `toStage` and `leftOut`. The briefing and the `context-builder` agent say
that a path left out is never staged nor deleted. Upgrade from 0.23.0 now.

**`doctor` lists what an upgrade left to do.** `npx ddd-ts-kit doctor` compares the project with
what the installed version writes: the scripts of `package.json` (missing, or written otherwise),
the packages of the kit (missing, or at another range) and the permissions of
`.claude/settings.json` (missing). `npx ddd-ts-kit init` adds what is missing and leaves what the
project wrote. `--strict` exits 1 while something is missing. The version gap the plugin says at
session start points to it.

**`clean/function-size` does not count one parameter typed `Actor` or `Date`.** Who acts and when
are the context of an intention rather than its input: `invoice.issue(lines, customer, actor,
now)` counts three. The rule reports less, never more.

## 0.23.0

**A domain event declares its name once, with `NamedDomainEvent`.** `export class InvoiceIssued
extends NamedDomainEvent('billing.invoice.issued') { .. }` gives the class `eventName` and each
instance `name`, both typed with the literal, in place of the two lines `static readonly eventName`
and `readonly name = X.eventName`. The generators and the identity preset write it; the rules and
generators that read an event's name recognise it. The former form stays accepted.

**`verify-slice` closes a slice in one run.** `npx ddd-ts-kit verify-slice <context> --since
<trunk>` runs the `regenerate` script, the architecture rules on the files changed since the trunk
(new files included) and the `test` script for the context, then names the changed files past 300
of the 350 lines and the paths to stage, one by one. Every step runs, so one answer says all that is
left; it exits 1 while a step fails. The briefing of `worker-scope` and the `context-builder` agent
use it in place of three commands. It needs the `regenerate` script of 0.21: run
`npx ddd-ts-kit init --force` if it is missing.

**`status --workers` shows who builds what.** For each git worktree that `worker-scope` prepared:
its branch, context, rows, base, commits ahead, the files it changed and its report; then the files
more than one worker changed, where the second merge will conflict. `worker-scope` now writes the
rows, the base and the branch in `.ddd-ts-kit/worker.json`. `parallel-work` has the conductor run
it before briefing a second worker in a context and before each merge, and says how a stacked
branch moves its own commits onto the trunk after a squash merge.

**A non-blocking review remark is a `TODO(review)` marker.** `architecture-reviewer` sorts its
findings into blocking and non-blocking, and gives each non-blocking one its `file:line` and the
marker line to write there. `todo` lists `TODO(review)`, `status` counts it per context. A slice
may merge with such markers; a story or a milestone is closed when none is left, each handled or
dismissed by a decision record.

**Slices are numbered within their story.** `plan-slices` gives each row the code of its story or
milestone and a number within it (`US5.03`, `M2.07`), never one sequence across stories, and an id
is never renumbered. `status` names a bare number. A rule line under the slices tables may omit the
`#` (`- 5.01: ..`): `worker-scope` reads it. A slice that changes a behaviour already delivered
adapts its tests in the same row. The example application numbers its rows `M1.01` to `M1.39`.

**The briefing of a worker says what blocks.** A worker marks each need of its report blocking (a
migration, a contract field, a shared file, a dependency) or a note for the merge, and the run goes
on for a note. It records a decision of its own slices with `generate adr` (without `--deviation`,
which stays the conductor's), formats with `npm run format` only, and is done when `npm run verify`
passes on the whole tree. The conductor merges the trunk into a branch before its review and
`verify`. Only the conductor prepares a worktree: the guard refuses `worker-scope` without
`--dry-run` to a sub-agent.

**`check --changed-since` judges the new files.** A file git does not track yet, as a generator
just wrote it, was left out until it was staged; it is judged now.

**`clean/file-size` judges `test/` and `scripts/`, and tells an aggregate how to shrink.**
`ddd-ts-kit check` now holds the end-to-end specs and the scripts to the 350 lines, as the ESLint
rule already did in the lint gate. For an aggregate past the limit, the fix names a domain service
that returns the new state and its events, which the aggregate applies, or a value object; never a
public setter.

**`language/declared-vocabulary` leaves the storage names alone.** In `infrastructure/persistence/`,
the name of a column, a table or a schema (the first argument of a call, `name`, `tableName`,
`schema`) is no longer taken for a value of a vocabulary; a stored value (`.default(..)`, a value
compared in a query) still is.

To move: run `npx ddd-ts-kit init --force`, which adds the `regenerate` script when it is missing
and allows `verify-slice` to agents in `.claude/settings.json`; run
`npx ddd-ts-kit check` once and split each file of `test/` or `scripts/` it reports past 350 lines
(the lint gate already refused them).

## 0.22.0

**A context builder keeps its report current and regenerates with each slice.** The
`context-builder` agent has 150 turns instead of 80, and after each step of a slice it rewrites
`.ddd-ts-kit/report.md` in its worktree, in the form of its final report: an agent that stops
early leaves its state there, and `parallel-work` tells the conductor to read it. The guard lets a
worker write that one file. After each slice the worker runs `npm run regenerate` and commits the
derived files with it, as the briefing of `worker-scope` now says: they were left to the conductor,
so a worker stopped on "regenerate" and the run stopped with it. The agent never shortens a
comment, a test or a written rule to stay under a size limit: it extracts instead.

**`generate event-handler` and `generate integration-handler` take `--name <Name>`.** A reaction
was named after the event it handles; when the design names it after what it does in its context,
`--name` gives that name to the file, the class, the spec and the registration, and for an
integration handler to its consumer name and its system actor. The name passes the same checks
as any concept of the context (`--term`, `--allow-name`). Without it, nothing changes.

**`clean/function-size` names the fix.** More than three parameters: group them in a typed props
object or a value object (`Invoice.draft({ ... })`), never a fourth parameter. A `describe`
past the 100-line ceiling: one top-level `describe` per behaviour, in the same file. The ESLint
rule no longer takes production code such as `context.run(callback)` for a group of tests: such a
callback is now held to the limit of a function, and may be reported where it was not.

## 0.21.0

**A rule can be set for some files only, and a rule off everywhere is said.** `rules.<id>` in
`ddd-ts-kit.config.json` also takes `{ "severity": "error" | "warn" | "off", "files": ["<glob>"] }`:
a finding on a matching file takes that severity, every other file keeps the one of the project.
The ESLint preset applies the same setting to the same files. A lowered setting still needs its
`deviations` entry. The new rule `config/rule-off-everywhere` (a warning) reports a bare `"off"`,
which hides every finding of the rule and not only the ones its exception was about. To move,
narrow each reported rule to the files it is about, or write `"files": ["**"]` when the whole
project is meant.

**The generated barrel of a context is not judged by `clean/file-size`.** `<context>.declarations.ts`
and `<context>.dependencies.ts`, at the root of their context, are written by the kit and may grow
past 350 lines; a project no longer has to turn the rule off for them. A file of the same name
elsewhere is still judged. To move, remove an exception you wrote for them.

**`worker-scope` briefs one batch, from a checked base.** `--base <ref>` cuts the worktree from
that ref (`origin/main`) and gives it as the trunk of the checks; `--rows <id,...>` limits the
briefing to those rows of `slices.md`, in that order. Without `--base`, the command refuses to run
from a worker's worktree, and an existing worktree or branch that does not contain the base is
refused with the fix. The `rules:` of a row is filled from the line of rules that `plan-slices`
writes under the table. The `context-builder` agent takes one or two rows, keeps its last turns for
its report and never ends without it; `architecture-reviewer` keeps turns for its verdict.

**A worker may generate a working migration.** `npm run db:generate working-<what>` in a worker's
worktree is allowed by the guard, and `persistence/migration-history` accepts it there, so a branch
that changes the stored state is green alone. On the trunk the same file is reported: at the merge
the conductor deletes it and generates the real one (`parallel-work`, merge step). Any other
migration stays refused to a worker.

**`db:generate` under drizzle-kit no longer waits or pretends.** Without a terminal, drizzle-kit
refused its rename question, wrote no migration and exited 0; under a pseudo-terminal it waited
for an answer. `db:generate` is now `ddd-ts-kit drizzle-generate --name`: in a terminal it is
`drizzle-kit generate` as before; without one, those two silent failures exit 2 with the fix (split
the rename, or write a custom migration). To move, in a Drizzle project, set the `db:generate`
script to `ddd-ts-kit drizzle-generate --name`, or run `npx ddd-ts-kit init --force`.

**One `regenerate` script for every derived file.** `npm run regenerate` runs
`ddd-ts-kit depcruise-config --write` then `npm run docs:generate` (the context documents, the
barrels, the OpenAPI and event documents, the clients): the one step after a change of route,
schema, event or config. To move, run `npx ddd-ts-kit init --force` after the upgrade, which adds
the script and allows it to agents.

**`generate adr` takes `--number <n>`.** A team that numbers its decision records by block
(`0401` for one story, `0701` for another) chooses the number instead of taking the highest plus
one. The number goes to the file, the `# ADR-NNNN` title and the `deviations` entry; a number
already taken, or one that is not a number, is refused.

**Where a shared type, a pure function and a strategy live in the domain.** `docs/ARCHITECTURE.md`
says it, with no new directory: a side-effect-free function on one value is a method of that value
object, a computation over several is a domain service, a shape of business data is a value object,
an interchangeable rule is an abstract class of `domain/services/` with its implementations.
`test/spec-required` no longer asks a spec of a file that exports abstract classes only; each
implementation keeps its own.

**The integration specs of a generated project give the test database a minute to open.** Their
hooks had the default 10 seconds of Vitest, which opening PGlite outlasted under coverage on a busy
machine. To move, add `hookTimeout: 60_000` to the `integration` project of `vitest.config.ts`, or
run `npx ddd-ts-kit init --force`.

## 0.20.0

**A permission no role holds is said.** In a project whose rights are roles (`stack.authz`
`rbac`), `authz/granted` (`ddd-ts-kit check`) reports each permission a context declares that no
role names in `platform/auth/roles.ts`, nor `platform/auth/signed-in-grants.ts`: the super-admin
`*` was the only one to reach it, so the checks stayed green and every other person was refused
at run time. It is a warning: `check` does not fail on it. A grant counts by the entry of the set
(`billingPermissions['invoice.issue']`), by the id (`'billing:invoice.issue'`) or by the wildcard
of the context (`'billing:*'`); a grant to `Role.System`, written by `generate job`, counts too.
The rule is silent under attributes, relationships or an authorizer of the project's own.

**`generate command`, `query` and `file-upload` take `--grant <role>`.** With `--permission`, it
writes the grant in `platform/auth/roles.ts` and adds the role to `platform/auth/role.ts` when it
is new. It is refused with `--public`, and when the rights are not roles. Without it, a `next`
step points at the roles to edit. `init --force` writes the roles from their template again, and
the warning names the grants to give back. To move, run `ddd-ts-kit check --rule authz/granted`
and grant each permission it lists to the roles that hold it, by the entry of its set, in
`roles.ts`; a permission meant for administrators only is granted to `Role.Admin` by name. A
context worker never passes `--grant` (`--local-only` refuses it): the conductor grants on the
trunk.

## 0.19.0

**`status` and `worker-scope` read every slices table.** `docs/architecture/slices.md` may plan
the work in several tables, one per milestone or story, under the same header: only the first was
read, so `status` counted a part of the plan and a worker started on a later table got an empty
briefing. Every table is now read, in the order of the file, and `status` names a row number that
more than one row carries (`duplicates` in `--json`).

**The notes travel with the CLI, and a version gap is said.** The `ddd-ts-kit` package ships this
file, so an agent finds the steps of a version in `node_modules/ddd-ts-kit/CHANGELOG.md`, offline.
The plugin states the version of the packages its skills describe: when the installed
`ddd-ts-kit` is another one (below 1.0.0, another minor version), the session start says so and
what to do, upgrade the packages together or update the plugin. It never blocks.

**Every domain event declares its name once, consumed or not.** `events/name-declared-once`
(`ddd-ts-kit check`) reports a class of `domain/events/` without `static readonly eventName`, and
one whose `readonly name` writes the name again instead of reading it. Until now an event that no
handler or projection reacted to could keep the form 0.5 wrote, `readonly name = '..'` alone, and
the first reaction attached to it failed to compile. To move, give each reported class
`static readonly eventName = '<context>.<aggregate>.<fact>'` and `readonly name = <Event>.eventName`.

## 0.18.0

**The tenant check of `RoleBasedAuthorizer` follows memberships and the tenant of the work.**
With `tenantOf`, an actor of several tenants (its `tenants`, from a list claim or the
`organization` claim of Keycloak) was refused in each of its own tenants and listed nothing, and
a system actor of a per-tenant job was refused in the tenant it ran for. The guard of the bus and
`PolicyAccess` now give the authorizer the tenant of the work (`workTenantId` on `CheckRequest`
and `ListRequest`), read from the execution scope that `authorizationModule` wires. A request is
refused when the actor does not belong to the tenant it targets, when that target is not a tenant
id, and when it is another tenant than the one the work runs in; a system actor belongs to the
tenant its work runs in. A list is filtered on the tenant of the work, and is empty for an actor
of several tenants outside of a tenant's work. `RoleBasedAuthorizer` now refuses at construction
a cross-tenant role or a system role that no role declares, and `crossTenantRoles` without
`tenantOf`: each silently did nothing. To move, declare the role named by `systemRole` or
`crossTenantRoles` in `roles`, and give `tenantOf: tenantOfContext` where `crossTenantRoles` is
set. `authorizationMiddleware` and `PolicyAccess` built by hand take the `scope` option to do the
same.

**A policy is asked, or the use case fails.** The bus decides the permission of a use case before
its handler runs, with the identifier of the element at most; a policy, the part of the right
that needs the element, applies only when the handler asks `Access` once the element is loaded.
Forgetting to ask is now caught twice. `authz/policy-asked` (`ddd-ts-kit check`) reports the
handler of a command or query whose permission a policy refines (`@Policy` or `definePolicy`)
when it never asks `Access` about that permission. At run time, `authorizationModule` refuses the
result of such a handler with `PolicyNotAskedError`, inside the unit of work, so that its change
is rolled back: the guard gains a step that wraps the handler alone, `UseCaseGuard.within`, which
the buses of `kernelModule()` run with `aroundHandler`, a new method of the in-process buses that
places a middleware right around the handler, inside every other one: a middleware that answers
in place of the handler, as a spec that records the commands a job sends, is not judged. Without
the container, `policiesAskedMiddleware({ map, refined })` is the same check. The generators
follow: a command or a plain query generated once a policy refines its permission receives
`Access` and asks it, about the message until the element is loaded, with a `TODO(domain)` to
ask about that element instead; `generate policy` writes a use case of its permission again that
way when its files are still as generated, and otherwise leaves a `TODO(domain)` where the policy
is asked, which the rule accepts and `ddd-ts-kit todo` lists.

To move: a handler whose permission a policy refines calls `await this.access.authorize(actor,
permission, element)` before its change; `npx ddd-ts-kit check --rule authz/policy-asked` lists
the ones that do not. A project that binds its own `Access` instead of `PolicyAccess` passes
`policiesAsked: false` to `authorizationModule`, since only `PolicyAccess` records the questions.
A bus of your own, given through `kernelModule({ commandBus })`, runs `UseCaseGuard.within` with
`aroundHandler`.

**A domain event handler names its event once.** `@DomainEventHandler` and `@On` no longer take
the name of the event: they read the one its class declares, `static readonly eventName`. A
handler is now `@DomainEventHandler(InvoiceIssued)`, `@DomainEventHandler(InvoiceIssued, { phase:
'after-commit' })` or, with a dependency list, `@DomainEventHandler(InvoiceIssued, [Mailer])`; a
method of a projection applies a domain event with `@On(AppointmentBooked)`, as it already did an
integration event. The compiler refuses an event class without a `static readonly eventName`, or
one that declares it empty, and the decorator refuses at declaration a name that is empty when it
is read. `NamedDomainEventType` (`@ddd-ts-kit/kernel/declarations`) is the type of such a class.
Since a handler can no longer be written under another name than the one its event carries,
`declarations/role-declared` (in `ddd-ts-kit check` and `@ddd-ts-kit/eslint-plugin`) no longer
judges that name. In the declared style, `generate event-handler` and `generate integration-event`
refuse an event class that does not declare its name, and say the two lines to write.
`@IntegrationEventHandler(definition, { consumer })` is unchanged: the consumer name is the
identity of the handler, not of the event.

To move:

1. give every domain event class that declares only `readonly name = '..'` its
   `static readonly eventName = '..'` and `readonly name = <Event>.eventName` (the classes
   generated since 0.7 already have them);
2. remove `name: ..` from the options of `@DomainEventHandler` and `@On`, and the options object
   when nothing is left in it: `@DomainEventHandler(X, { name: X.eventName })` becomes
   `@DomainEventHandler(X)`, `@DomainEventHandler(X, { name: X.eventName }, [Mailer])` becomes
   `@DomainEventHandler(X, [Mailer])`;
3. `npx tsc --noEmit` lists what is left.

**A quieter, more legible documentation website.** The site takes the pine green of the domain
layer of its diagrams as its accent instead of the default blue, cool slate greys, and IBM Plex
Sans and Plex Mono served with the site (no request to a font service). Headings, links, tables,
inline code, the current page of the sidebar and the cards of the home page are restyled; keyboard
focus stays visible and reduced motion is respected.

**Codex and GitHub Copilot, beside Claude Code.** `init` writes the guide of the project in
`AGENTS.md`, which Codex, Copilot and most coding agents read, and `CLAUDE.md` imports it; a
project initialised before keeps its `CLAUDE.md`, and `ddd-ts-kit sdk` writes in whichever of the
two it has. The rules by layer of `.claude/rules/` are also written for Copilot in
`.github/instructions/<layer>.instructions.md`, scoped by `applyTo`;
`.github/copilot/settings.json` declares the plugin of the kit, which the Copilot cloud agent
installs and VS Code recommends; with `--ci github`, `copilot-setup-steps.yml` installs the
project before the cloud agent starts. The plugin installs in Codex
(`codex plugin marketplace add gbourgeat/ddd-ts-kit`, from `.agents/plugins/marketplace.json`)
and in the Copilot CLI (`copilot plugin marketplace add gbourgeat/ddd-ts-kit`). Its guard reads
the patches of Codex and the tool calls of Copilot: a hand-written file of a generated role is
refused there as in Claude Code, and a stop with architecture errors is refused once per session
on a host that does not say it already was. Codex cannot ask the user, so a suppression or a
change of the rules is announced there instead of put to the project owner. The agent
configuration of Copilot and of Codex joins the files whose change the guard puts to the owner.

## 0.17.0

**Names of the business, never `target`.** The command handler templates named the aggregate
they load or build `target`, and every project generated from them inherited the word. A
generated handler now names it after its concept, `const invoice = Invoice.create(..)`, and a
generated search names its lines after what it searches (`invoice`, `invoices`, never `item`).
A new rule, `naming/business-name`, held by `ddd-ts-kit check` and by `@ddd-ts-kit/eslint-plugin`
(`ddd-ts-kit/naming-business-name`), reports a variable, a loop variable, a destructured binding,
a parameter or a property of `domain/`, `application/` and the shared kernel named `target`,
`targets`, `data`, `item`, `items`, `obj`, `object`, `thing`, `things`, `stuff`, `info`,
`element`, `el`, `tmp`, `temp`, `foo`, `bar` or `baz`. ESLint fixes what it can name: a variable
built by `X.create(..)` or `new X(..)`, read from a repository (by the type of the call when the
parser has types, as the presets give it, by `xRepository.findById(..)` otherwise), or both
(`found ?? X.create(..)`) is renamed with every use to the camel name of the concept, unless that
name is taken; a loop variable is reported with the singular of its collection. The list is
`businessNames` of the config (`{ "words": [..], "allow": [..] }`), which the `words` and `allow`
options of the ESLint rule come over. `ddd-ts-kit explain naming/business-name` gives the reason
and both forms; the clean code and ubiquitous language pages say why `target`, `data` and `item`
hide the language.

The rule is on in every project, new or existing: a config without `businessNames` reads the
default list. To move:

1. `npx eslint . --fix` renames the bindings whose initializer names the concept (in the example
   application, 23 of 27);
2. `npx eslint .` and `npx ddd-ts-kit check` list what is left, each message with the name to
   write when the code says it (a loop variable, the result of a domain service): rename them;
3. a word that is the term of your business (`item` of a catalogue, `object` of a relationship
   model) goes in `businessNames.allow` of the config.

**The documentation is a website.** Every page of the documentation, the README of every package,
the page of every ESLint rule and the documents of the example are published at
<https://gbourgeat.github.io/ddd-ts-kit/>, in English and in French under `/fr/`, with search,
a sidebar that follows the reading path of the concepts, a dark theme and the diagrams of the
pages. The Markdown files of the repository stay the only source: `site/` assembles them at each
build (a private workspace, never published), `npm run site:dev` previews it, and the site is
deployed to GitHub Pages from `main`. A link or an anchor that leads nowhere fails its build,
which the CI runs on every pull request that touches the documentation.

## 0.16.1

**The documentation is in French too.** Every reader-facing page of the repository (the root
pages, `docs/`, the README of every package, the page of every ESLint rule and the docs of the
example) has a French translation next to it, `X.fr.md`, reached by a switcher on its first
line; start at `README.fr.md` or `docs/README.fr.md`. A French page records the version of the
English page it translates, so a change to the English page without its translation is
reported. Release notes, agent instructions (`CLAUDE.md`, `.claude/`, `plugin/`), generated
files and the partly generated `CONTEXT.md` stay in English only.

**The pages teach with diagrams and samples that compile.** The concepts, guides, tools pages,
package READMEs and the example docs are enriched with worked examples and hand-written SVG
diagrams (one English and one French drawing each, readable in dark mode and on npm). A
TypeScript block marked `<!-- checked sample -->` is compiled against the packages of the
workspace, in both languages, so a sample cannot drift from the API; several samples that no
longer matched the API were corrected on the way.

**Two new checks.** `npm run docs:translations` (in `ci:docs`) reports a page without its
switcher, a missing or stale French page, a link or anchor that leads nowhere, a French page
that links to an English page whose French sibling exists, and a diagram without its French
drawing or malformed. `npm run docs:samples` (in `ci:typecheck`) compiles every checked sample.
[docs/translation.md](docs/translation.md) says what is translated, the shape of a French page,
the glossary, the style of the diagrams and how to keep it all current.

## 0.16.0

**A new project writes its values as classes, and the kit checks it.** `init` writes
`"stack.values": "classes"` (`--values classes|free`), under which a new rule,
`domain/value-object-class`, held by `ddd-ts-kit check` and by `@ddd-ts-kit/eslint-plugin`
(`ddd-ts-kit/domain-value-object-class`), judges the model. A file of `domain/value-objects/` (or
a `*.vo.ts` of the shared kernel) exports exactly one class extending `ValueObject`, directly or
through another value object of the project, with a private or protected constructor and static
factories, and no function, arrow constant or object literal, inline, by an export list or by
default; the types of its props may sit next to it. In `domain/` and in the shared kernel outside
`presentation/`, an exported function that answers a record of data,
`export const money = (amount, currency) => ({ amount, currency })`, is reported with the command
that writes the class (`npx ddd-ts-kit generate value-object`): an object is a record of data when
it holds data (a literal, a parameter, a call of the language), no spread and nothing a call or
`new` of the model built. A domain service, a state machine, a specification answering a boolean
or functions only, a record of value objects the function builds, a reducer that spreads its state
and a function declaring a return type of a package are not concerned; a decision answered as a
plain record is. `ddd-ts-kit explain domain/value-object-class` gives the reason and both forms.

A config without the key reads as `free`: an existing project upgrades without a change, and
nothing is reported. To move: set `"stack.values": "classes"`, run
`npx ddd-ts-kit check --rule domain/value-object-class` and ESLint, write each reported value as a
class with `generate value-object` (its checks in the static factory, its helpers as methods, its
callers on `Money.of(..)` and `equals`), make each reported constructor private and add the
factory the rule names. The steps are in `docs/CONFIG.md`; until they are done, the rule can stay
at `warn` under `rules`, recorded in `deviations`.

**The text checker reads a class whose heritage holds an object type.** `class Money extends
ValueObject<{ readonly cents: number }> {` was read as a class whose body was the object type:
its methods and constructor are now found, for every rule that reads them.

**Why a value object is a class.** `docs/concepts/entities-and-value-objects.md` explains it with
three diagrams (the two forms, what the rule reads, how an answered object is read entry by
entry) and both forms side by side: equality without identity, invariants checked once in
the factory, behaviour next to the data, refusals from static factories, immutability and
`instanceof` in the boundary mappers. The domain rules `init` writes and the `scaffold` and
`clean-code` skills say the same.

**The example models its values as classes.** In the analytics context, the outcome the occupancy
measure reads and the figures it answers are value objects, `MeasuredOutcome` and
`OccupancyFigures`, each with its spec. Each checks its rules in its factory: an outcome never
ends before it starts, figures are whole numbers, none below zero, with at least as many
appointments held as completed and missed ones, refused through `OccupancyError`.
`CalendarDesk` and `FreedSlot` stay parameter objects: they group the arguments of one factory,
and `FreedSlot` holds a `Calendar`, an entity no equality by value can compare.

## 0.15.0

**A context written whole: the identity preset** ([Bootstrap with well-designed contexts](docs/guides/bootstrap-with-well-designed-contexts.md)).

- `init --preset identity` and `generate context <name> --preset identity` write a generic
  context instead of an empty one: accounts provisioned from the identity provider at the first
  sign-in (no password kept), organisations (the tenants under `--tenancy shared-table`, their
  tables then under a decision record), members with roles of a declared vocabulary, invitations
  by token with an expiry, delegations of rights for ninety days at most; seven policies, the
  published language (`member.joined`, `member.role-changed`, `account.deactivated`...), a
  search, controllers, specs with builders and fakes, the Knex or Drizzle adapters, and the port
  `IdentityProviderAdmin`, kept in line at least once by consumers of the published facts, with a
  Keycloak 26 adapter given as a recipe (run once by hand against Keycloak 26.8.0, not in the
  pipeline). Nobody changes their own role or acts above it, whatever
  a delegation lends, and a change decided under a delegation names it (`delegationId`); every
  change of a member saves its organisation, so two owners who remove each other at once cannot
  both commit; a deactivated account leaves its organisations; an address the provider did not
  verify (`email_verified`) provisions no account. With tenants and Keycloak, the authenticator
  reads the `organization` claim as the tenants of the person. Written for the declared style on
  Knex or Drizzle on PostgreSQL, Zod or class-validator, Express or Fastify, with a token
  verifier, and for both `stack.schemas`: shared, its identifier answers are `acceptedSchema` and
  the token of an invitation one shared schema; per route, each route keeps its own; another stack is refused with the flag to change, and so is a second context of the
  same preset. Nothing is recorded in the config. Which other contexts deserve one:
  [Context presets](docs/proposals/context-presets.md).
- `@ddd-ts-kit/auth`: `SignedInGrantsAuthorizer({ grants, otherwise })` grants every signed-in
  person (an actor of type `user`) the same permissions before the model of the project decides
  the rest, whatever that model is. The preset wraps `createAuthorizer` in it, its grants in
  `platform/auth/signed-in-grants.ts`.
- `@ddd-ts-kit/auth`: the default mappings of `JwtAuthenticator` and `keycloakAuthenticator` read
  a tenant claim that lists several tenants (the `organization` claim of a member of several
  organizations) as the `tenants` attribute of the actor, among which a request names one, where
  they gave no tenant; and both give the attributes `username`, `email` and `emailVerified`
  (`email_verified`), where `JwtAuthenticator` gave none.
- The barrels and dependency files the CLI writes set a call that takes several lines apart by
  blank lines, as `@stylistic/padding-line-between-statements` asks.
- Plugin 0.22.0: the skill `bootstrap` proposes the preset for a generic identity context.

**The example serves several networks of practices, one tenant each** (its ADR-0003, accepted).

- `@ddd-ts-kit/knex`: `addTenantColumn(knex, { schema, table, tenantOfExistingRows })`, the
  migration of a table of a project that becomes multi-tenant: the rows already there go to the
  tenant named (refused when there are rows and none), then the column is required and indexed; a
  table that has the column is left alone. `derivedTable(context, query, alias)` selects from a
  query confined by `tenantTable`, for a measure grouped then paged by its output columns.
- `@ddd-ts-kit/knex`: `addOutboxTenantColumn(knex, { schema, tenantOfUnpublished })` gives the
  events not published yet (pending or dead) the tenant the database served, so that their
  consumers run in it.
- `@ddd-ts-kit/http`: `servedTenantOf(resolver, served)` answers 404 to a tenant the deployment
  does not serve, whoever names it, and reads the headers its resolver reads, so that a cached
  answer still varies on them.
- `@ddd-ts-kit/knex`: `createProcessTable(knex, { tenant: true })` adds `tenant_id` to the
  instances of the process managers, and `KnexProcessStore(context, { tenant: scope })` keeps each
  one in the tenant of the work that saves it: an instance of another tenant is neither found nor
  changed, and work that names no tenant is refused (`NoCurrentTenantError`).
- `@ddd-ts-kit/di`: `kernelModule({ tenants })` binds a `TenantDirectory` and gives it to the
  default scheduler, so that a job declared `tenancy: 'per-tenant'` can be registered; the test
  application takes `tenants` too, by default the tenant of its execution context, and composes
  with none named (such a job then runs for no tenant), where it refused the job before.
- `tenancy/scoped-statement` reads the literal text of a raw call: a statement of the schema with
  no word of rows, and an expression that holds no word reading or writing rows or starting a
  statement (`table`, `with`, `values`, `call`, `do`...) and calls only known expression
  functions (aggregates, casts, arithmetic, text), are no longer reported; raw SQL whose text is
  not a literal, or a template that interpolates, still is. Bind a list as one value
  (`state = any(?)`) instead of interpolating its placeholders.
- Plugin 0.22.0: the guard lets `test/e2e/journey-*.e2e.spec.ts` be written by hand, since a
  journey crosses several routes and no generator writes it.
- Example: `"stack.tenancy": "shared-table"`, a tenant column on its twelve tables and the
  migration that adds it to an existing database, `tenantIsolationContract` on every Knex
  repository, the jobs run per network (`NETWORKS`), the audit trail read by platform staff
  through a recorded elevation, `x-tenant-id` refused at the edge for another network than the
  caller's, and a network missing from `NETWORKS` not found. Its HTTP contract changed: `POST
  /practices` asks the role `network-admin`, `GET /audit/entries` takes `network`, every request
  that reaches data needs the `tenant_id` claim, a token or header naming a network not served is
  answered 404, and a person registered in one network who registers in another is refused
  (422, `CONCURRENCY_CONFLICT`). What 0.11 to 0.14 added to it is confined the same way: the
  instances of the confirmation deadline keep their network, the migration gives the network to
  the instances and the unfinished background jobs already there, a clearance is read in the
  network of its job, and the public opening hours are tagged and purged per network
  (`cacheTags.perTenant`, `PublishedCacheInvalidation` with `perTenant`), named by `x-tenant-id`
  for an anonymous caller and varying on it; their tags read `<network>/calendar:<id>`.

## 0.14.0

**A route answers in JSON, XML or CSV, as the request asks.** `Representations.standard()` of
`@ddd-ts-kit/http`, given to the adapters (`representations` of the mount options) and to
`generateOpenApi`, chooses per request the media type the `Accept` header prefers among those
the route declares in `produces` (on `@Controller` or `defineRoute`), JSON first; none
acceptable is `406 NOT_ACCEPTABLE`, before the handler runs. A refusal is written as
`application/problem+xml` when XML was negotiated. A route that declares `consumes:
['application/xml']` reads an XML body into the value the JSON path produces, validated by the
same schema; another media type is `415 UNSUPPORTED_MEDIA_TYPE`. XML follows one convention,
the default of the XML object of OpenAPI, with a parser of the package's own that refuses any
document type declaration (no new dependency). CSV is written for a page or a list of flat rows,
and a handler that answers an `AsyncIterable` under `streamSchemaOf(item)` is streamed in every
representation; one that fails once its status is sent is reported to `onError` with
`interrupted: true`. `everyPage(readPage)` streams a search page after page, each page a query
sent through the bus, so each one runs under the middlewares of the bus (transaction, tenant
session, timeout, tracing). A route that declares no body schema (a file, a redirect, no
content) is never refused 406 and its answer, a `Readable` included, goes out as the handler
wrote it. The contract follows the representations it is given, which must be those the
server is mounted with: every media type of each route, `406 NOT_ACCEPTABLE` on every route a
representation writes, `415 UNSUPPORTED_MEDIA_TYPE` on every route that reads a body; without
them, JSON only and neither status. Mounting a route that declares `produces` or `consumes`
without representations is refused. Both codes join the default error mapping and the codes
of the kit. Without the option nothing changes: every answer stays JSON. `money` and
`decimalText` write money and decimals as strings, the rule every representation follows.
The documentation page of a generated project (`withDocumentation`) is written with the error
mapper and the representations of the boundary; the contract script looks for stale files in
`openapi/` itself and, with forms, in `openapi/forms/` only.

**A generated project negotiates its representations and serves its forms.** Two keys of
`stack`, chosen at `init`: `representations` (`negotiated`, `json`) and `forms` (`on`, `off`),
both on by default with an HTTP stack. `negotiated` writes `src/platform/http/presentation-of.ts`,
which gives the HTTP boundary and the contract script `Representations.standard()` and a field
decider over the `Access` of the application; `forms: on` writes `with-forms.ts`, which serves
`GET /forms/<operationId>` for each route that declares `form`, and `npm run docs:generate`
writes the forms to `openapi/forms/`. A config without the keys is read as `json` and `off`:
nothing changes until `init --force --representations negotiated --forms on`. `generate
representation <context> <UseCase> xml,csv` adds `produces` (and `consumes` of XML for a
route with a body) to a controller, `generate form <context> <UseCase>` its `defineForm`
hints, and `describe` lists the media types and the form of each route.

**A route describes its body as a form.** A route that declares `form` (on `@Controller` or
`defineRoute`, `defineForm<Body>(hints)` next to the schemas of the controller) is served by `formRoutes(routes,
{ fieldAccess })` at `GET /forms/<operationId>`: JSON Forms by default (schema, UI schema,
data), or a neutral tree of groups and fields with `?format=blocks`. Fields, constraints and
options come from the request schema and its closed vocabularies, layout, widgets, lookups and
conditions (`visibleWhen`, `requiredWhen`) from the hints, labels are translation keys, and
values given in the query prefill it. The form respects the caller: given only to who may run
its use case when it declares `requires` (the permission asked as `@Requires` asks it, from the
values of the query; 403 otherwise), a field they may not see is absent (and not echoed in
`data`), one they may not set is read-only, an object with every field it holds; the server
still validates and the use case still decides. `formDocumentsOf(routes)` writes every form whole for the documentation.

**A field of an answer can be reserved to some callers.** `withFieldAccess(schema, { field: {
read, write, subject } })` of `@ddd-ts-kit/http` marks a field with a permission or a policy:
the pipeline leaves it out of every representation (JSON, XML, CSV, streamed lists) for an actor
who may not read it, refuses it with 403 in a request body from one who may not set it, and the
contract marks it with `x-field-access` and no longer lists it as required. `fieldDeciderOf({
access, clock })` decides through the `Access` of `@ddd-ts-kit/auth`, once per element and per
request, remembering the last 256 elements per requirement; without a decider a restricted
field is refused to everybody. A field shown or hidden is decided without being recorded, a
field set in a body is recorded: `Access.decideOn({ actor, permission, subject, context,
recorded })`, new and optional on `Access`, implemented by `PolicyAccess`. The new rule
`authz/fields-by-schema` (checker and ESLint) refuses a test on the roles of the actor under
`application/queries/`, the hand-written way of shaping an answer.

**The JSON Schema of a class-validator class holds what it inherits.** A class that extends
another one, `class SearchPracticeAgendaLine extends SearchAppointmentsLine {}`, was described as
an empty object: the contract said nothing of its fields. `classSchema` now gives it the
properties and the required names of its ancestors. A project with such classes sees its
contract grow on the next `npm run docs:generate`. The end-to-end client of
`@ddd-ts-kit/testing` sends a string body as it is when the call names another content type
(`{ headers: { 'content-type': 'application/xml' } }`), as JSON otherwise.

The concepts and the tools are explained in two new pages, `docs/concepts/representations-and-forms.md`
and `docs/tools/representations-and-forms.md` (JSON Forms renderers for React, Angular and Vue,
the alternatives, why no XML or CSV library), and parts 2 and 3 of `docs/proposals/read-side.md`
are marked built.

**Representations, caching and the four adapters together.** `mountHono` serves what
`mountExpress` and `mountFastify` serve: a body in a media type the route consumes is read as
text under `bodyLimit`, a streamed list is streamed, and the mount refuses `produces` or
`consumes` without representations. A cached answer written in XML or CSV keeps the validators
and tags of its policy: the version, the instant and the tags are read from what the handler
answered, a strong `ETag` digests the bytes of the media type sent (none on a streamed list),
and `Vary` holds the headers of the policy and `accept`, in the answer and in the contract. A
public answer chosen by `Accept` is refused at the mount behind a cache that ignores `Vary`, and
so is a public answer with fields reserved to some callers whose `vary` names neither
`Authorization` nor `Cookie`, even on a route anybody may call: a shared cache would hand the
fields one caller may read to the next. A shared schema keeps its restricted fields whichever
wraps the other (`withFieldAccess(sharedSchema(...))` or `sharedSchema(name,
withFieldAccess(...))`, through `schemaBehind` of `@ddd-ts-kit/validation`), in the definition it
refers to and in the answer, and the page of a shared item keeps the restricted fields of the item.

## 0.13.0

**A schema shared by several routes is documented once.** Declared once, a schema used whole or
inside other schemas by several routes lands once in `components.schemas` of the OpenAPI
contract and every route points at it with `$ref`: a zod schema with `.meta({ id })`,
`classSchema(Dto, { shared: true })`, or any schema through `sharedSchema(name, schema)` of
`@ddd-ts-kit/validation`. class-validator gains `pickClass`, `omitClass` and `partialClass` to
reuse a DTO class in part, and the Standard Schema adapter documents a schema its library
converts itself (Standard JSON Schema, verified with zod 4) when no JSON Schema is given. The
platform shares its own: `acceptedSchema` (`Accepted`, the `{ id }` a command route answers),
the page of a shared item (`<Item>Page`) and the problem document. A shared `params`, `query`
or `headers` schema still gives one parameter per property.

**The contract of a project on the Standard Schema adapter can change.** `standardSchema(schema)`
without a JSON Schema documented `{}` (any value); it now documents what the library converts
itself, so a project on `"stack.validation": "standard-schema"` whose schemas implement Standard
JSON Schema (zod 4 does) sees its OpenAPI contract and client SDK grow the real shapes, and
`openapi --check` or `sdk --check` report drift until they are regenerated. To move: run
`npm run docs:generate` and commit the contract and the client; to keep a schema documented as
any value, pass `{}` as its second argument. A schema the library cannot convert (a date, a
custom check) is still documented `{}`, never a failure.

**A new project declares a shape once.** `init` writes `"stack.schemas": "shared"`: a generated
command route answers its identifier with `acceptedSchema` instead of a schema of its own,
`generate schema <context> <Name>` writes a shape several routes use in
`presentation/http/shared/<name>.schema.ts` (`generate schema shared-kernel <Name>` in
`presentation/` of the shared kernel, for what several contexts answer with), and two rules hold
it: `schema/no-duplicate-shape` reports a DTO class or an object schema that declares by hand
the shape of another one of its context or of the shared kernel (two contexts may say the same
thing in their own words; a placeholder the generator left to fill is not judged), `schema/presentation-only` keeps every schema in a presentation layer
(the second in ESLint too). A config without the key reads as `per-route`: nothing changes and
nothing is reported; the steps to move are in `docs/CONFIG.md`. The example now shares its
schemas: its twenty identifier answers are the one `Accepted` component, its two agenda
searches answer `AgendaLinePage` pages of one `AgendaLine`, and one `TimeSpan` is the body of
the time off route whole and the start of a booking or a rescheduling through
`pickClass(TimeSpan, ['startsAt'])`; the bytes on the wire are unchanged.

**Hono and TypeBox.** `@ddd-ts-kit/http/hono` mounts the routes on Hono 4 (`mountHono`), through
the same pipeline and the same behaviour suite as Express, Fastify and NestJS, uploads and signed
file links included. The adapter reads a JSON body chunk by chunk up to `bodyLimit` (1 MiB by
default, as Fastify): a larger one is answered 413 `BODY_TOO_LARGE`, one that is not JSON 400
`MALFORMED_BODY`, both as problems. `@ddd-ts-kit/validation/typebox` validates with TypeBox 1
(`typeboxSchema`, compiled once, defaults filled, undeclared properties dropped, the failed
keyword as the issue code and a missing property at its own path, `{ coerce: true }` for query
strings) and documents the schema as it is, a nested schema with an `$id` shared once in the
contract (`Type.Intersect` extends it and keeps the reference). Both libraries are optional peers.

**Four contract pairs a project starts from.** `init --http hono` serves the routes with Hono on
Node (`@hono/node-server`, the limiter and the readiness probe in front when the cache is
shared), and `init --validation typebox` writes every schema of a route (the line of a search
included), a function route and a shared schema with TypeBox. A new end-to-end spec,
`contract-pairs.spec.ts`, generates one project per pair (Express and zod, Fastify and TypeBox,
Hono and zod, NestJS and class-validator), shares one shape between two routes, adds a search,
and holds each to zero finding, its specs and end-to-end specs (401, 403, 201 and the trace of
the request), a current contract that documents the shape once, and a client generated from it
that names `Money` and `Accepted` once and compiles. NestJS with class-validator, generated before but never run end to end, is now.

**Which pair for which team.** `docs/tools/contract-pairs.md` compares the four pairs (type
inference, composition of shapes, contract fidelity, issue codes, ecosystem, maintenance) with
numbers measured by `pipeline/monorepo/measure-contract-pairs.mjs`: the pipeline of the kit costs
about a microsecond per request before validation, zod parses in about half a microsecond,
class-validator and TypeBox (through the adapter) in five to ten. oRPC was run and is documented
as not fitting: its procedures, error format and second contract generator would sit next to the
kit's, and the typed client it offers comes here from the generated contract.

## 0.12.0

**Cache policies on routes, and `no-store` for authenticated answers.** A controller, a route
group or a function route declares `cache: { scope, maxAge, sMaxAge, staleWhileRevalidate,
staleIfError, mustRevalidate, vary }` of `@ddd-ts-kit/http`: the pipeline answers its
`Cache-Control` and `Vary`, the contract documents them, and a policy that would let a cache keep
what it must not is refused when the route is declared, above all the `public` answer of a route
that knows its caller without the request headers it varies on. When the routes are mounted, a
public answer is held to the options of the application: on a route that knows its caller, `vary`
names `Authorization`, `Cookie` or the header its tenant is read from; behind a cache that ignores
`Vary` (Cloudflare, Bunny; `cacheTags.honoursVary` to say otherwise) a varying answer is refused;
and every kept answer varies on the headers `resolveTenant` reads (`TenantResolver.headers`, set by
`tenantFromHeader` and `firstTenantOf`). The policy of a route group reaches its reads only: a
write of the group keeps the default of a write. A route that is not public and
declares nothing now answers `Cache-Control: no-store`, refusals included (before, nothing): a
generated contract gains that header on every authenticated operation, regenerate it with
`npm run docs:generate`. The ESLint rule `presentation/shared-cache-varies` reports in the editor a
public policy, without `vary`, on a declaration that writes guards or security schemes. See
`docs/concepts/http-caching.md`.

**Conditional requests.** A cache policy names the version of an answer, `etag: 'representation'`
(a strong tag hashed from the bytes) or `etag: { version: 'version' }` (a weak tag from a field of
the body), and `lastModified: 'changedAt'`: the pipeline answers `ETag` and `Last-Modified`, and
`304 Not Modified` to `If-None-Match` and `If-Modified-Since`. A write declares
`ifMatch: 'optional' | 'required'`: the version named in `If-Match` reaches the handler as
`context.expectedVersion`, `expectVersion(aggregate, expected)` of the kernel refuses a stale one
with `PreconditionFailedError` (`PRECONDITION_FAILED`, 412), and a required one that is missing
answers `PRECONDITION_REQUIRED` (428). Both codes join the default error mapping and the codes a
route may declare without a class of its own (`errors/known-code`). The contract documents the
parameters, headers and answers.

**Cache tags, purged after the commit.** A public policy names the resources its answer shows
(`tags: [{ resource: 'calendar', param: 'calendarId' }]`), sent in the header the shared cache
reads (`cacheTags: { header: CacheTagHeader.xkey }` of the options; `surrogate-key`, `cache-tag`,
`cdn-tag`), filed under the tenant of the request when the application says so (`perTenant`, on
the answers and on the purges). The kernel gains two ports: `CacheInvalidation`,
which a `before-commit` handler asks and which `kernelModule()` binds to purge requests published
on the outbox (a rollback purges nothing, a commit purges even across a crash), and `CachePurger`,
which the relay calls through `new PurgingPublisher(purger, broker)` and which
`domain-events/transactional-before-commit` now refuses before the commit. `@ddd-ts-kit/http/purgers`
holds `VarnishCachePurger` (xkey or ban, with the purge `key` of the VCL), `FastlyCachePurger` and
`CloudflareCachePurger`, all held to `cachePurgerContract` of `@ddd-ts-kit/testing/contracts` (the
CDN ones on a fake of the purge API each documents); the test application exposes
`cacheInvalidation`. `RepeatedCachePurger` purges once more a little later, for a read that reached
the cache after the purge. Filed per tenant, a tagged answer to a request naming no tenant is
`no-store`, a tagged public route anybody may call needs `resolveTenant`, and an invalidation asked
without a tenant throws `NoCurrentTenantError`. `CacheInvalidation` and `CachePurger` join the
standard interfaces (`standard/no-parallel-interface`: `CacheInvalidator`, `CdnPurger` and the
like). Varnish 9.1.0 runs in the integration job. See `docs/tools/http-caches.md`.

**Varnish in front of a generated project.** `init --http-cache varnish` (recorded as
`stack.httpCache`; a config without it is `none`) adds the Varnish 9.1.0 service to the compose
file with its VCL in `docker/varnish/default.vcl` (it keeps only what an answer allows by
`max-age` or `s-maxage`, and lets a purge in from its machine or with `VARNISH_PURGE_KEY`),
validates `VARNISH_URL` and `VARNISH_PURGE_KEY`, tags the public answers in `xkey` from the HTTP
boundary, and has the outbox relay of `main.ts` and of every `generate service` entry point purge
through `PurgingPublisher` and `VarnishCachePurger`; the end-to-end application records the purges
(`purges.purged`). It needs an HTTP framework and `--events outbox`. On `--di manual` and `nest`
the platform gains `cacheInvalidation`. With `--tenancy`, the answers and the purges are tagged
per tenant and the HTTP boundary reads the tenant of a request from `x-tenant-id`.
`generate controller --cache public|private|no-store` writes the cache policy of a controller.
The generated presentation rules say when to cache, purge and condition a write.

## 0.11.0

**File import and export, designed.** `docs/concepts/file-import-export.md` says how a large
file is to be processed on the job queue and the file storage: an import read as a stream and
sent as commands batch by batch, with its checkpoint, its progress and a rejection report; an
export written in parts; chunks followed by a process manager beyond one attempt. Nothing of it
is built in this version; the page lists what would be added.

**A long background job in the example.** A practitioner going away clears a period of their
calendar: `POST /calendars/:calendarId/clearances` (202, the identifier of the clearance) enqueues
`ClearCalendarBackgroundJob` in the unit of work of the command, which cancels the appointments
of the period one by one as the person who asked, with a checkpoint and its progress after each,
and `GET /calendars/:calendarId/clearances/:clearanceId` answers its status (an enum of
`QueuedJobStatus`) and `{ done, total }`, for a clearance of that calendar only (the subject of
its job);
then the time off is accepted. Both routes are new, with the permission `scheduling:calendar.clear`
and the error code `UNKNOWN_CLEARANCE` (404); no existing route of the contract changes. The
end-to-end support of the example can start the worker (`startApplication({ jobs: true })`).

**Generators for background work.** `ddd-ts-kit generate background-job <context> <Name>
--command <UseCase>` writes a background job that sends its command as the actor that enqueued
it (`execution.actor`, new on `BackgroundJobExecution`), with one field of its payload per other
input of the command (a `Date` as its ISO text), registered by `@Background()` or on the builder
of the module file, and a spec that enqueues a payload of every field and runs what is due. `generate
state-machine <context> <Aggregate> --value <state>... --transition "<intention>:<from>>[<to>]"`
writes the status vocabulary (or adds the values it misses), the machine and its spec; a machine
without `refused` throws the new `TransitionError.forbidden` (code `FORBIDDEN_TRANSITION`), and
`lifecycle/status-through-machine` asks an aggregate to import its machine once it writes a
status. `generate process <context> <Name>` writes a process manager, the background job of its
timeouts and their specs. The two that run on the queue need `--di tsyringe`. `init --queue
database|redis|memory` chooses where jobs and process instances are kept (`stack.queue`):
`database` by default on Knex or Drizzle with tsyringe, the jobs and processes tables created by
the first migration and bound by the platform module; `redis` puts the jobs on the server of the
cache, a write lost after the commit logged and reported (`reportLostJobs`); a config without
the key is read as `memory`, as before. A queue kept in the memory of a process is consumed by
that process even with its jobs off, so the API of a project with a worker still runs the jobs
it enqueues. Under standard decorators,
`@Background` records the job once the class is defined, when its static `jobName` exists.

**Process managers.** A long-running process that reacts to events, keeps its own state and
sends commands is a class of `application/processes/` whose steps decide (`ProcessDecision`: the
next state, the commands, the timeouts armed or disarmed, the end). The new `ProcessRunner`
port (runner in `@ddd-ts-kit/scheduling`) runs a step in one unit of work: it loads the instance
an event correlates, saves its state with optimistic concurrency through `ProcessStore`
(`InMemoryProcessStore` in the kernel, `KnexProcessStore` and `createProcessTable`,
`DrizzleProcessStore` and `processesTable`, held by `processStoreContract`), arms its timeouts
as delayed background jobs and sends the commands. `givenProcess` of `@ddd-ts-kit/testing`
tests a step without infrastructure. The new rule `process/sends-commands-only` (checker and
ESLint) refuses a process that imports an aggregate, a repository, a port or infrastructure;
`CONTEXT.md` gains a `Process managers` section and `describe` lists them. In the example, the
confirmation deadline of a requested appointment is a process manager; the booking trace gains
one handler span, the HTTP contract is unchanged.

**State machines.** `defineStateMachine` (kernel) declares the lifecycle of an aggregate once,
in `domain/state-machines/<aggregate>.state-machine.ts`: its states, the states it starts in,
transitions named after the intention methods, guards, and the refusal of a forbidden transition
from a static factory of the concept error. The aggregate asks `machine.next(status, 'confirm',
context)`; the new rule `lifecycle/status-through-machine` (checker and ESLint) refuses a status
written by hand in an aggregate whose machine exists, and `ddd-ts-kit docs` draws each machine in
a new `State machines` section of `CONTEXT.md` (and lists the background jobs in a
`Background jobs` section); `describe` lists both. A CONTEXT.md written before gains the
sections by hand: copy them from a context generated by this version. In the example, the
appointment lifecycle is a state machine; its HTTP contract is unchanged.

**Background jobs.** A use case hands work to a worker with the new `JobQueue` port of the
kernel: `jobs.enqueue(CompileStatementsBackgroundJob, { month }, { delay, runAt, idempotencyKey, subject })`, the
job a class with a static `jobName` declared with `@Background({ maxAttempts, backoff, timeout,
lease })`, its payload typed by its `run`. With a database the job is a row of the jobs table of
its context, written by the transaction of the command (`KnexJobStore` and `createJobTable` in
`@ddd-ts-kit/knex`, `DrizzleJobStore` and `jobsTable` in `@ddd-ts-kit/drizzle`), so a command
that rolls back leaves no job and one that commits loses none; `RedisJobStore` and
`InMemoryJobStore` write it, and a cancellation or a revival, once the unit of work committed
(`whenCommitted`, new in the kernel). An idempotency key is scoped by the tenant of the job, and
work done for a tenant finds and cancels the jobs of that tenant only; `find` answers the tenant
and the `subject` of a job, never its payload, and its status is the closed vocabulary
`QueuedJobStatus`. The `QueueWorker` of `@ddd-ts-kit/scheduling` claims the jobs of the queues of its
contexts with a lease it extends by heartbeats, at least once, with retries and an exponential
backoff, dead jobs, cancellation, progress, checkpoints for long jobs, a concurrency per queue
and a graceful stop; each attempt runs as the actor, in the correlation, the tenant and the
trace of the work that enqueued it, is counted in `background_job_runs_total` and
`background_job_duration_ms`, and reports an unexpected failure to the error reporter.
`@ddd-ts-kit/di` registers the declared jobs and runs the worker in the processes that run the
jobs; the test application gains `jobQueue` and `backgroundJobs.runDue()`. One contract,
`jobStoreContract`, holds every store; the Knex and Drizzle stores are proven on PostgreSQL in
CI behind a pool of several connections, the Redis store on Dragonfly. Prisma and TypeORM get no
store yet. `givenProcess(..).thenState` fails a state that JSON would change, as the runner
stores it. See [Background jobs](docs/concepts/background-jobs.md).

## 0.10.0

**Event sourcing, chosen per aggregate.** `EventSourcedAggregate` in the kernel: a command
checks its invariants and records an event, the state changes only in the apply method of each
event, and the aggregate is rebuilt by replaying its stream, from a snapshot when one was
taken. An `EventStore` port (append at an expected version, a concurrency conflict otherwise,
each stream in order, the whole store by position), `InMemoryEventStore`, stored events
declared with `defineStoredEvent` and read back through upcasters (a stored event is never
rewritten), `EventSourcedRepository` for the adapters, snapshots per aggregate, and
crypto-shredding of personal data (`personalData`, `PersonalDataCipher`, `SubjectKeyStore`).
`@ddd-ts-kit/testing` adds `eventStoreContract`, `eventStoreUnitOfWorkContract` (nothing is
published for an append rolled back), `givenEvents` (given events, when a command, then events,
without a database) and `expectSnapshotEquivalence`. The other aggregates of a context keep
their state in tables: nothing changes for a project that does not opt in.

**An event store on PostgreSQL through every ORM adapter.** One implementation in the kernel
(`PostgresEventStore`, with the snapshot, checkpoint and data-subject key stores), run by
`createKnexEventSourcing`, `createDrizzleEventSourcing`, `createPrismaEventSourcing` and
`createTypeOrmEventSourcing`, each held to `eventStoreContract` and to
`eventStoreUnitOfWorkContract`. The tables come with the migrations of the project:
`createEventStoreTables` (knex), `eventStoreTables` (drizzle-kit), the models of
`prisma/event-store.postgresql.prisma`, `eventStoreEntities` (TypeORM), or the statements of
`eventStoreTablesSql`. An append locks the head of the store until its transaction ends, so
positions follow the commits without gaps; two appends never run side by side.

**Projections fed by the event store.** `@Projection(name, { feed: 'event-store' })` is applied
by a `CatchUpSubscription` with a stored checkpoint (one batch and its checkpoint per unit of
work), never by the dispatcher, and rebuilt from position zero by
`EventStoreProjectionRebuild` into a copy that takes the place of the table.

**Five rules for event-sourced aggregates**, in `ddd-ts-kit check` and in the ESLint plugin:
`event-sourcing/state-in-apply` (the state changes only in apply methods, which record nothing),
`event-sourcing/past-tense`, `event-sourcing/store-behind-repository` (the domain and the use
cases never read the store), `event-sourcing/projection-never-appends` (no projection names the
event store; one declared `{ feed: 'event-store' }` names no repository either) and
`event-sourcing/upcaster-required`: the data of a stored event is a named type declared in its
codec file with every named type it reaches, a version above 1 has an upcaster from each
version below, and the shape of each version is recorded by `ddd-ts-kit docs --stored-events`
in `stored-events.lock.json`, so a shape changed in place is refused. `ddd-ts-kit docs --check`
(`npm run docs:check` in the generated pipeline) fails while a declared version is not
recorded. The rules judge event-sourced code, the kernel's event store and projections declared
`{ feed: 'event-store' }`, all new in this release: a project that has none sees no new finding,
and a projection fed by the dispatcher may still name a repository port.

**`ddd-ts-kit generate aggregate <context> <Name> --event-sourced`** writes the aggregate with
its birth event (`<Name>Created`) and its apply method, the codec of its stored events
(`infrastructure/persistence/<name>-events.mapper.ts`), a builder that replays a history and a
given-events spec; `generate domain-event` on such an aggregate adds the event to its union, to
`appliers()` with an empty apply method, and to the codec. `CONTEXT.md`, `describe` and `list`
mark the event-sourced aggregates. `ddd-ts-kit docs --stored-events` records the stored shapes.
Like every reaction since 0.7.0, `appliers()` and the codec read the name an event declares
once, `[LedgerCredited.eventName]: ...`; the checker and `docs --stored-events` resolve that key.

**Documentation.** A concept page, [Event sourcing, per aggregate](docs/concepts/event-sourcing.md):
when to choose it and when not, what it costs, crypto-shredding, projections fed by the store,
and how to move an aggregate to it and back. The example keeps the attendance record of a
patient as its events (scheduling), with a history rebuilt from the store and the erasure of a
patient (`npm run erase:patient`: the key destroyed, the projections fed by the store rebuilt);
its only change of
HTTP contract is the additive route `GET /practices/{practiceId}/patients/{patientId}/attendance`.
Plugin 0.13.0: the persistence, testing and scaffold skills say how.

## 0.9.0

**Files live in a storage, never in the database.** The kernel gains the ports `FileStorage`
(streams in and out, `stat`, `delete`, `copy`, `move`, `list`, short signed download and upload
links), `FileKeys` (keys generated on the server, under the tenant when there is one) and
`FileScanner` (an antivirus or content check before a file is accepted), the reference an
aggregate keeps, `StoredFile` (key, size, media type, checksum), and `FileStaging`, which stages a
file, moves it to its key as the last step of the transaction that records it
(`promoteOnCommit`, on the new `atCommit` step of the unit of work, undone on a rollback) and
purges the staged files, every one an orphan since no committed row points into `staging/`. A
command carries a client's file as a `FileUpload`, which `fileUploadsMiddleware` stages after
the permission and before the unit of work, so no transaction waits on an upload. A direct
upload is confirmed from the `PendingUpload` grant the server kept (`uploadUrl` answers the link
and the grant, `confirm(pending)` checks the size cap it carries), and the upload links of the
storages the application serves enforce that cap. Media types are checked on the bytes.
`InMemoryFileStorage` and `LocalFileStorage` pass the new `fileStorageContract` of
`@ddd-ts-kit/testing/contracts`; a signed download link is an attachment on every connector.

**`@ddd-ts-kit/s3`, the connector of a deployment.** `S3FileStorage` holds files in a bucket of
any provider of the S3 protocol (AWS, MinIO, OVHcloud, Scaleway, Cloudflare R2): multipart
uploads streamed part by part, presigned links whose upload signature covers the media type,
copy and move by the service. The AWS SDK v3 packages are optional peers. The contract runs on
MinIO in the integration job (`pgsty/minio`, pinned by digest: the upstream project no longer
publishes images).

**A controller declares the file it receives.** `upload: { field, maxBytes, mediaTypes }` on
`@Controller` puts the multipart form, the size and the media types in the OpenAPI contract
(with the 413, 415 and 422 refusals) and streams the file to `handle` as `upload`, checked on
its way: `multipartUploads()` of the new `@ddd-ts-kit/http/uploads` entry reads it (busboy, an
optional peer); a client that drops the connection part-way fails the file stream, so nothing
waits on it. `FILE_TOO_LARGE` answers 413, `UNSUPPORTED_MEDIA_TYPE` 415 and `FILE_NOT_FOUND`
404 by default. `signedFileRoutes(storage)` answers the signed links of the local and in-memory
storages, and a handler may answer a stream.

**A generated project keeps files, from its first day.** `init --storage local|s3|none` (new key
`stack.storage`, `local` in what `init` writes, `none` when a config does not say it, so an
existing project changes nothing) writes `platform/files/` and `platform/config/read-files.ts`
(with `local`, `FILES_PUBLIC_URL` and `FILES_SIGNING_SECRET` are required in production, even
before the first file arrives):
a local directory in development, a bucket of the S3 protocol with a MinIO service in
`docker-compose.yml` for `s3`, the memory in the tests; the ports bound, the hourly purge of
staged files, the routes that answer the links of a served storage and the upload reader.
`generate file-upload <context> <UseCase> --path ...` writes the controller that declares the
file, the command that carries it as a `FileUpload`, the handler that records and promotes it,
and their specs.
Two rules: `persistence/no-file-content` (no binary or base64 column in a schema or a
migration) and `files/port-not-connector` (the model and the use cases name the port, never a
connector); `@ddd-ts-kit/s3` is refused in `domain/` and `application/`. To add files to an
existing project: `npx ddd-ts-kit init --force --storage local`.
`FileStaging.deleteAfterCommit` deletes, once committed, a file an aggregate no longer
references, and the refusals of a file are codes of the kit for `errors/known-code`.

**The example keeps the documents of appointments.** A practice attaches a document (`POST
/appointments/{appointmentId}/document`, multipart, at most 10 MiB of PDF, PNG or JPEG checked on
its bytes), reads it through a link of five minutes (`GET`, every read recorded in the audit
trail) and removes it (`DELETE`); the contract only gains these three operations. The local
directory serves development and the memory the tests; MinIO waits behind the `files` profile
of the compose stack.

## 0.8.0

**The tenant travels with every unit of work** ([Multitenancy](docs/concepts/multitenancy.md)).

- `IntegrationEvent.tenantId`: `scopedPublisher` stamps the tenant of the work on every event
  published without one, `executionContextOfEvent` runs the consumer in it, and the four brokers
  carry it in the envelope and in a header (`x-tenant-id`; `tenant-id` for Redis Streams). The
  outbox keeps it where asked: `createOutboxTables(knex, { tenant: true })` or
  `addOutboxTenantColumn` with `KnexOutboxStore`'s `tenant: true`, `tenantOutboxTable()` for
  Drizzle. Without them nothing changes: the tenant is not stored, as before.
- Jobs state `tenancy: 'global'` (the default, as before) or `'per-tenant'`: the in-process
  scheduler, given a `TenantDirectory` (`tenants`), runs a per-tenant job once per tenant, each
  run in that tenant's scope, and `JobExecution.tenantId` says which.
- One grammar for a tenant id, `isTenantId` (letters, digits, `_`, `-`, at most 63): the edge
  answers 404 to any other, a broker treats an envelope carrying one as poison, and
  `executionContext` throws `InvalidTenantIdError`. A project whose tenant ids hold other
  characters (a `.`, a `:`) must map them before upgrading.
- Kernel: `tenantReachOf`, `tenantsOf`, `isTenantMember`, `tenantKey`, `tenantCacheKey`,
  `TenantDirectory` and `InMemoryTenantDirectory`, and `acrossTenants`, the explicit elevation of
  platform staff over tenants, refused without a reason and written to the audit trail before
  the work runs (`ExecutionContext.elevation`, logged as `elevation`).
- `@ddd-ts-kit/testing`: `eventBusContract` checks that the tenant of an envelope arrives intact;
  `outboxStoreContract` does with `carriesTenant: true`.

**Tenant isolation, four strategies, proven by one contract.**

- Shared tables: `tenantTable`, `ownTenantTable` and `whereTenant` (Knex), `tenantCondition` and
  `ownTenantCondition` (Drizzle): reads reach the tenant of the work or the tenants of an
  elevation, writes the one tenant of the work. The read model stores of both take `tenant`, and
  `TenantAuditReader` (`@ddd-ts-kit/audit`) confines every search of the trail to the tenant.
- Row-level security on PostgreSQL, the second line: `enableTenantIsolation` and
  `tenantIsolationStatements` (Knex), `tenantPolicies` and `forceRowLevelSecurity` (Drizzle), and
  `tenantSession(scope)`, the new `begin` option of `createKnexUnitOfWork` and
  `createDrizzleUnitOfWork`, which sets the tenant of each transaction only. One policy per
  command: an elevated update or delete still touches only the tenant of the work.
- Schema per tenant (Knex): `tenantSchemaOf`, `tenantSchemaTable`, `migrateTenantSchema` with
  `tenantOfMigration`, `tenantSearchPath`. Database per tenant (Knex): `TenantDatabases` (one
  bounded pool per tenant held by a lease, at most `maxTenants` instances closing ones included,
  an idle one closed first and work waiting rather than exceeding the bound),
  `createTenantRoutedUnitOfWork` (statements inside the unit of work only, one tenant per
  transaction), `migrateEveryTenant`.
- `@ddd-ts-kit/testing`: `tenantIsolationContract`, run against every strategy above on PGlite
  and PostgreSQL; `asTenant(scope, tenantId, work)` and `anExecutionContext().elevatedOver(...)`.
- Prisma and TypeORM get the `tenant_id` column and the kernel helpers, applied by hand; no
  helper, no row-level security, no contract run yet.

**The tenant of a request is resolved at the edge** (`@ddd-ts-kit/http`): `resolveTenant` with
`tenantFromSubdomain`, `tenantFromHeader`, `tenantFromPath`, `tenantFromClaim` or `firstTenantOf`;
the pipeline answers 403 to an authenticated caller that does not belong to the tenant named,
before any guard or handler. The guard `TenantMember` keeps routes for the members of the tenant
of the request. Without `resolveTenant` the tenant is the actor's, as before.

**`init --tenancy shared-table`** (Knex or Drizzle) records `"stack.tenancy"` and generates every
repository confined to the tenant through the helpers above, the outbox keeping the tenant of each
event, the search of the audit trail confined to the tenant of the work by `TenantAuditReader`; the new rule `tenancy/scoped-statement` reports a statement of a context that reaches a table
straight from the executor. `init` refuses the strategy with Prisma, TypeORM, `custom` or no ORM,
and refuses row-level security, schema per tenant and database per tenant, which are wired by hand
for now. `generate repository --tenant-scoped` writes the same helpers. A config without the key is
`none`: nothing changes for an existing project.

**Access control: a decision guide, scopes, and the refusals at the edge in the audit trail.**

- [Choosing access control](docs/guides/choosing-access-control.md): five questions that pick
  roles, attribute policies or relationships (Zanzibar), a worked preset for each (typed
  permissions and roles, a policy on one element, a scoped search), the combined model of the
  example, and where relationships are evaluated.
- `Session.scopes`, filled by the JWT and Keycloak authenticators from `scope` (or `scp`);
  `hasScope`, and `SessionScopes` to declare the vocabulary of a project; the guard `HasScope`
  (`@ddd-ts-kit/http`) refuses a request whose session lacks a scope named.
- A request refused by a guard (`HasRole`, `HasScope`, `TenantMember`, a tenant the caller does
  not belong to) is reported to the new `onGuardRefusal` of the HTTP pipeline, and
  `auditGuardRefusals` (`@ddd-ts-kit/audit`) records it as a denied decision, except for a caller
  without a credential, so that unauthenticated traffic cannot write to the trail without bound.
  It is part of `--audit on` (`stack.audit`), with no key of its own. A generated project
  with the audit trail wires it (`create-audit.ts`, `http-boundary.ts`, `compose-application.ts`);
  a project initialised before adds `refusals: auditGuardRefusals(trail, { clock, ids })` to the
  call of `httpBoundary` and `onGuardRefusal: refusals` to what it answers, as `init --force` writes.

**`@ddd-ts-kit/openfga`, a new package: relationships on OpenFGA.** `OpenFgaRelationTupleStore`
and `OpenFgaAuthorizer` answer the `RelationTupleStore` and `Authorizer` ports of
`@ddd-ts-kit/auth` on an OpenFGA server (OpenFGA 1.10 or later), with the mapping and the denial
codes of `RelationBasedAuthorizer`. The authorization model is generated from the relationship
schema (`authorizationModelOf`), written when it differs (`ensureAuthorizationModel`) and
compared (`modelDrift`): the schema stays the one source. `@openfga/sdk` 0.9.7 is an optional
peer, imported by the `/sdk` entry (`openFgaClient`). Both adapters pass the contract suites of
the in-process ones, in memory and against `openfga/openfga` v1.22.0 in the integration job. A
`ListObjects` answer as long as the server's cap (`listObjectsLimit`, 1000 by default) is refused
with `ReverseExpansionLimitError`, since the server cuts a longer list without an error.
[Authorization engines](docs/tools/authorization-engines.md) says when to move from the
PostgreSQL tuple store to OpenFGA.

## 0.7.0

**A value object throws its refusals.** `init` writes `"stack.valueObjects": "throwing"`:
`generate value-object` writes a `create` that returns the value object or throws the refusal
built by the static factory of its concept (`throw PersonError.invalidEmail(raw)`), as the rest
of the domain refuses, and a spec that asserts it with `expectRefusal(() => Email.create(raw),
code)`; a caller no longer unwraps anything. `Result`, `ok`, `err` and `unwrap` stay in the
kernel: `--value-objects result`, or a config without the key, keeps the form of 0.5, so an
existing project upgrades without a change. `ddd-ts-kit value-objects` moves a project from one
to the other: it rewrites the factories, removes every `unwrap(..)` of them, turns the assertions
on a `Result` into assertions on the factory, tidies the imports, sets the key, and prints what
is left to a person.

**Closed vocabularies are declared once.** A status, a kind or a role is an object `as const`
and the union type of the same name (`AppointmentStatus.NoShow`), not an `enum`: Node's type
stripping and `erasableSyntaxOnly` refuse an `enum`, measured on Node 24. `generate vocabulary
<context> <Name> --value <value>...` writes one under `domain/vocabularies/`, a new canonical
role, and adds the values a file does not hold yet. `init` writes the roles a credential carries
as the vocabulary `Role` of the platform (`<platformDir>/auth/role.ts`), read by the grants
(`[Role.Admin]: ['*']`, `systemRole: Role.System`) and the attribute policies;
`generate route-group --role <role>` writes `HasRole(Role.<Key>)` and adds the role to it; the
grant `generate job` gives a system actor names the permission through its set
(`billingPermissions['invoice.cancel']`) instead of its id.

**A domain event names itself once.** `generate domain-event` writes `static readonly eventName =
'billing.invoice.issued'` and `readonly name = InvoiceIssued.eventName`; the reactions
`generate event-handler` and `generate integration-event` write read it,
`@DomainEventHandler(InvoiceIssued, { name: InvoiceIssued.eventName })` and
`domainEvents.on(InvoiceIssued.eventName, ..)` in a module file, so a renamed event cannot leave a
handler on the old name. An integration event handler reads the type it handles from the
declaration of its upstream, `static readonly eventType = invoiceIssuedV1.type`, which the event
catalog script resolves. `events/name-format` judges `eventName`, and `declarations/role-declared`
accepts `{ name: <Event>.eventName }` when `<Event>` is the class the decorator is given. An event
written before, `readonly name = '..'`, and a handler that writes the name out are still read and
compared; a reaction generated for such an event writes the name out, so it compiles.

**Two rules against magic values.** `language/declared-vocabulary` (checker and ESLint) reports a
string literal whose value a vocabulary of the project declares, an object `as const` with the
union type of its name or a permission set of `definePermissions`, and names the key to write
instead: a vocabulary of a context in that context, the one of the platform in the platform and
in the route groups, a permission id and a vocabulary of the shared kernel everywhere; tests,
published languages and the relationship schema are not judged. A vocabulary is parsed, so a
documented entry, double quotes and `as const satisfies ..` are read. `clean/no-magic-number`
(ESLint) reports a number in `domain/` and `application/` other than 0, 1, -1, an index, a type or
the initializer of a module constant or a `static readonly`; the `allow` option changes the list.
Both rules hold under `"stack.literals": "named"`, which `init` writes (`--literals free` leaves
them out). A config without the key reads as `free`: an existing project upgrades without a
change, including the grants `generate job` wrote by their permission id, which a job generated
again recognises instead of granting twice. To turn the rules on, set the key and follow the fix
each finding gives ([Configuration](docs/CONFIG.md#stack)). The example declares 8 vocabularies and
replaced 227 raw values and 8 numbers, its OpenAPI contract unchanged.

**Every package carries the MIT notice.** Each published package now holds the `LICENSE` of the
repository next to its `dist/`, and `npm run package:check` refuses a tarball without it, or with
another text. Earlier versions were published without it.

## 0.6.0

**A typed client of the contract, for the callers of the API.** `npx ddd-ts-kit sdk` (or
`init --sdk`) generates one client per document of the OpenAPI contract, a workspace package
under `clients/<document>` with no runtime dependency: each operation answers its outcome typed
by status, a refusal typed by the error codes its contract declares (`problem.code` is
`'UNKNOWN_TIME_ZONE' | 'VALIDATION_FAILED'`, not `string`), credentials are given per security
scheme, and `unwrap` with `isProblem` serve the code that prefers exceptions. A status the
contract does not declare throws `UnexpectedResponseError`, which reads the problem document of
a fault of the server: its `code` (`INTERNAL_ERROR`) and its `requestId`. An operation id that
is a reserved word or a name of the client is renamed (`deleteOperation`, `send2`). The command
records `"sdk"` in the config (`sdk.name`, `sdk.access`, see `docs/CONFIG.md`), tells the agents
in CLAUDE.md never to edit a client, and wires the project: `docs:generate` regenerates the
clients, `docs:check` fails while one differs from the contract, `ci:build` builds them, so the
GitHub and GitLab pipelines check them; publishing stays a manual step. Under npm, while
`package-lock.json` does not list a client, the command says to run `npm install` and
`sdk --check` fails, before `npm ci` refuses the lock in the pipeline. openapi-typescript with
openapi-fetch, hey-api and orval were measured on the example contract first: none reads the
error codes, and the first refuses TypeScript 6 (`docs/tools/client-sdk.md`). A project without
the key is unchanged: only with it does the ESLint preset leave out `clients/*/src/**`, and the
command add `!**/clients/*/src` to Biome.

## 0.5.0

**Migrations are named by a timestamp and what they do.** The generated `drizzle.config.ts`
sets `migrations: { prefix: 'timestamp' }`, and every `db:generate` requires a name:
`npm run db:generate add-invoices` writes `migrations/20261012093000_add-invoices.sql` (Drizzle),
`migrations/20261012093000_add-invoices.js` (Knex, from its ES module stub now set in
`knexfile.js`; the former default stub wrote CommonJS, which an ES module project cannot load),
`prisma/migrations/20261012093000_add_invoices/` (Prisma); TypeORM takes the path
(`npm run db:generate migrations/add-invoices`) and fixes its own form,
`<milliseconds>-add-invoices.ts`. The first Knex migration of a new project is
`00000000000000_initial.js`. Timestamps keep two branches from writing the same file, but
drizzle-kit's journal still conflicts, and its migrator applies only the entries newer than the
last one a database recorded: a migration merged after a later one was deployed is skipped
without an error (measured). The new rule `persistence/migration-history` reports a migration
without its number, two sharing one, a journal that does not match the files, entries out of
the order they were generated in, and two snapshots generated from the same parent; the merge
procedure is in `docs/tools/persistence.md`. Projects initialised before keep their
`0001_initial.js`: an applied migration is never renamed.

**The generated pipelines use free tools only.** CodeQL and dependency review (free on public
GitHub repositories, paid on private ones) and GitLab's SAST, Secret Detection (findings in a
merge request on Ultimate only) and Dependency Scanning (Ultimate) are no longer written by
default: `init --ci-extras codeql,dependency-review,gitlab-sast,gitlab-secret-detection,gitlab-dependency-scanning`
adds the ones a team wants, recorded as `ci.extras` in the config. `npm audit` and gitleaks
still block a vulnerable dependency or a committed secret on every plan. The table of every
tool, its class and its source is in `pipeline/README.md`. To keep a removed job in a project
initialised before: `init --force --ci-extras <names>`.

**The contracts are YAML by default, and the OpenAPI contract can be split.**
`npm run docs:generate` writes `openapi/openapi.yaml` and `docs/integration/asyncapi.yaml`
(`"openapi": { "format": "json" }` keeps JSON), with a deterministic YAML writer of the CLI
(`ddd-ts-kit/dist/contracts.js`) that the scripts of the project import. `openapi.documents`
splits the contract by route groups, contexts and tags into self-contained documents,
`openapi/<name>.yaml`; a route in no document stops the generation; `/docs` offers a selector
between them. `@ddd-ts-kit/http` adds `routesByDocument`, `openApiDocumentsRoutes` and the
`groups` of a controller route. A project initialised before: compare `scripts/openapi.ts`,
`scripts/events.ts` and `src/platform/http/with-documentation.ts` with what `init --force`
writes, run `npx ddd-ts-kit docs` (it writes `src/platform/http/openapi-documents.ts`), then
`npm run docs:generate`, which replaces the JSON contracts.

**Onboarding.** The root README starts with the recommended steps; `init` ends with the next
step of the method, the README and `CLAUDE.md` it writes list the steps, `status` points at
step 1 when there is no plan, and the `start` and `bootstrap` skills say plainly when a step is
skipped. A new guide, `docs/guides/commands.md`, gives the command or skill for each moment of a
project and the reference of every command and flag, generated from the help of the CLI and
held to it by a test.

## 0.4.1

- A project generated on a stack that tests against PGlite (knex, prisma, typeorm, audit) failed
  `npm install` with `ERESOLVE`: `@electric-sql/pglite-socket` 0.2.12 requires exactly
  `@electric-sql/pglite` 0.5.9, and both were written as caret ranges. The pair is now pinned to
  exact, matching versions, and Dependabot and Renovate move it as one group. The workspace root
  declares the pair as well: drizzle-orm and the copy of the example used by the conformance suite
  resolve them from there.

## 0.4.0

**A route is a controller class with one method.** One class per route; its decorator is the
single statement of the route, and the compiler holds `handle` to it:

```ts
@RouteGroup({ prefix: '/appointments', tags: ['scheduling'], guards: [Authenticated], errors: ['FORBIDDEN'] })
export class AppointmentsRoutes {}

@Controller({
  group: AppointmentsRoutes,
  method: 'POST',
  path: '/',
  summary: 'Book appointment',
  body,
  response: { status: 201, body: accepted },
  errors: ['SLOT_TAKEN'],
})
export class BookAppointmentController {
  constructor(
    private readonly commands: CommandBus,
    private readonly mapper: BookAppointmentMapper,
  ) {}

  async handle(request: HttpRequest<{ body: BookAppointmentBody }>): Promise<BookAppointmentAccepted> {
    return { id: await this.commands.execute(this.mapper.map(request)) };
  }
}
```

- `@ddd-ts-kit/http`: `Controller`, `RouteGroup`, `Guard`, `Authenticated`, `Public`, `HasRole`,
  `RequestMapper`, `Serializer`, `HttpRequest`, `controllerRoutes`, `controllerRoute`. A
  controller becomes a `Route`: the adapters, validation, problem documents, the error mapper
  and tracing are unchanged. `defineRoute` stays supported, and both forms run in one project.
- Route groups carry a prefix, tags, guards and error codes, and a child group inherits. A
  guard is a control at the edge; permissions stay on the use cases (`@Requires`). A controller
  with no group and no guard is refused: `guards: [Public]` says a route is open.
- `"stack.routes": "controllers" | "functions"` in the config, `init --routes`. A new project
  writes controllers; a config without the key is read as `functions` and nothing changes for
  it. `generate route` follows the key (`--group`, `--mapper`, `--serializer`), `generate
  controller` always writes a class, `generate route-group` and `generate guard` are new, and
  `ddd-ts-kit controllers [<context>] [--dry-run]` turns the function routes of a context into
  controllers, files moved and imports rewritten.
- `presentation/http/` has one folder per route, `<resource>/<use-case>/`, with the controller,
  its schemas (`*.params.ts`, `*.body.ts`, `*.accepted.ts`, `*.answer.ts`, `*.line.ts`), its
  `*.mapper.ts` and `*.serializer.ts`; groups are `<name>.routes.ts`, guards
  `guards/*.guard.ts`, shared schemas `shared/`.
- Controllers, guards, mappers and serializers are declared classes: `Edge` in
  `@ddd-ts-kit/kernel/declarations`, `DeclaredEdges` in `@ddd-ts-kit/di`, and discovery reads
  `presentation/`. The generated file of a context registers what each one is given, and a
  declared context lists no route.
- Rules: `presentation/controller-shape`, `presentation/controller-delegates`,
  `presentation/guard-at-the-edge`; `authz/declared` and `errors/known-code` read controllers.
- `describe` and the reference tables of `CONTEXT.md` list each route with its group and its
  guards, next to its use case and its permission.

**To do when upgrading.** Nothing for a project that keeps its function routes. A project
initialised before this version that writes its first controller adds one line to
`compose-application.ts`, which `ddd-ts-kit controllers` prints.

**The `detail` of a problem no longer quotes a private fact.** The message of a refusal built
by a factory is answered as `detail` unless it quotes a fact the factory did not expose; then
the client reads a sentence made from the code (`INVALID_EMAIL` gives `Invalid email.`), and the
message stays in logs and error reports. A client that parsed such a `detail` reads the `code`
and the exposed `facts` instead. `RequestContext` gains an optional `rawHeaders`.

## 0.3.0

**A domain error is built by a static factory named in the words of the business.** One error
class per concept of the language, one factory per refusal, instead of one class per error
built with `new`:

```ts
// domain/errors/appointment.error.ts
export class AppointmentError extends ConceptError {
  static slotTaken(calendarId: string, startsAt: Date) {
    return AppointmentError.refusal(
      'SLOT_TAKEN',
      `The slot starting at ${startsAt.toISOString()} on calendar ${calendarId} is already held.`,
      { calendarId, startsAt },
    ).exposing('startsAt');
  }
}

throw AppointmentError.slotTaken(calendar.id, slot.startsAt);
```

- `ConceptError` is a new export of `@ddd-ts-kit/kernel`, a `DomainError`. Its constructor is
  protected and a subclass declares none: a refusal exists only through a factory, which calls
  the protected `refusal(code, message, facts?)`. The codes of a class are a closed vocabulary
  the compiler derives from its factories: `CodeOf<typeof AppointmentError>`,
  `RefusalOf<typeof AppointmentError, 'SLOT_TAKEN'>`, and `AppointmentError.is(error, code?)`
  narrows to a union a `switch` on `error.code` exhausts, each case with its facts.
  `isRefusal(error, code?)` knows a refusal by its code whatever its class.
- The facts of a refusal travel with it, as data: `error.facts`. They are private. A factory
  names the ones a client may read, `.exposing('startsAt')`, and `@ddd-ts-kit/http` writes
  those, and no other, under `facts` in the problem document; the `Problem` schema of the
  OpenAPI document gains that optional member, which is the one change of a regenerated
  contract. `DomainError.toJSON()` answers `{ name, code, message }` and the exposed facts,
  never the stack or the cause. The audit trail, the spans and the error reports are unchanged:
  they key on the code.
- `@ddd-ts-kit/testing`: `expectRefusal(subject, code, facts?)` on an action, a `Result` or a
  caught error; `thenError(code, facts)` in a scenario; `expectProblem(response, { status,
  code, facts })`.
- `ddd-ts-kit generate error <context> <Concept> <refusal>` creates the error class of the
  concept when it is absent and adds a factory when it is there, with its case in the spec;
  run again, it changes nothing. The concept is a term of the glossary. It refuses a name such
  as `create`, a code that says something else than the name, and a code already set in the
  context.
- Five rules, under `"stack.refusals": "factories"` only. ESLint:
  `errors/through-factory` (no `new` of a class of `domain/errors/`),
  `errors/constructor-not-public`, `errors/factory-name` (a business phrase, and a code that
  says the same words: `slotTaken` setting `BOOKING_FAILED` is reported). `ddd-ts-kit check`:
  `errors/code-unique` (one refusal per code in a context) and `errors/known-code` (a route
  declares in `errors` only codes that exist). `language/glossary-term` now holds the name of
  an error class too.
- `CONTEXT.md` and `ddd-ts-kit describe` list the errors of a context: class, refusal, code
  and exposed facts.

**Nothing to do to upgrade.** `class SlotTakenError extends DomainError { readonly code =
'SLOT_TAKEN' }` and `new SlotTakenError(..)` keep working: `DomainError` is unchanged but for
`toJSON`. A config without `stack.refusals` is read as `classes`: `generate domain-error` still
writes one class per error there, and no `errors/*` rule reports. `init` writes
`"stack.refusals": "factories"` in a new project (`--refusals classes` for the other form),
where `generate domain-error` points to `generate error`.

**To move a project:** `npx ddd-ts-kit error-factories --plan` writes
`error-factories.plan.json` with the concept it proposes for each class (the aggregate its name
starts or ends with); give every entry its concept, then `npx ddd-ts-kit error-factories
--apply` writes the classes of the concepts with a factory per error (same parameters, same
message, the plain parameters as facts), merges the specs, rewrites every `new`, `thenError`,
`toThrow`, `expect.any`, `toBeInstanceOf`, `instanceof`, import and type, and sets the key. Then
`npm run format`. Left to a person, and listed by the command: which facts to expose, a
property of an error that became a fact (`error.personId` is `error.facts.personId`), a class
with members of its own.

Also:

- The `jest.config.js` that `init` writes compiled legacy decorators in every stack. It now
  follows the stack: `decoratorVersion: '2022-03'` where nothing needs the legacy ones,
  `legacyDecorator` and `decoratorMetadata` with class-validator or NestJS.
- The example application imports with `import type` every port and kernel type it only uses
  as a type, as the templates do; the generated declarations import the values.

## 0.2.0

**A class states its dependencies once, in its constructor.** In the declared style a
decorator no longer repeats what the constructor takes:

```ts
@CommandHandler(RegisterPersonCommand)
export class RegisterPersonHandler implements CommandHandler<RegisterPersonCommand> {
  constructor(
    private readonly personRepository: PersonRepository,
    private readonly clock: Clock,
  ) {}
}
```

- The constructor signature is the single statement of what a declared class depends on, for
  every declaring decorator: `@CommandHandler`, `@QueryHandler`, `@DomainEventHandler`,
  `@IntegrationEventHandler`, `@Scheduled`, `@Projection`, `@Repository`, `@Gateway`,
  `@Adapter`, `@Policy`. Each parameter is typed by one class, which is its injection token.
- No compiler metadata. `emitDecoratorMetadata` exists only with legacy decorators compiled by
  `tsc` or swc: it is absent with standard decorators and under `tsx` and esbuild, and it is
  `Object` for a port imported with `import type`. `ddd-ts-kit docs`, every `generate` and
  every start of `npm run dev` read the signatures from the sources and write
  `injected(Class, [Tokens])` statements in the generated file of each context:
  `<context>.declarations.ts`, after its exports, or `<context>.dependencies.ts` under
  discovery, which `discoverContext` loads with the role files. `@ddd-ts-kit/di` injects from
  there, in both decorator modes, whoever compiles. `injected` and `injectedDependencies` are
  new exports of `@ddd-ts-kit/kernel/declarations`, `declaredTokens` of `@ddd-ts-kit/di`.
- Three guards against a stale generated list. `declarations/barrel-current` and
  `ddd-ts-kit docs --check` fail when a constructor changed without regeneration, and now name
  the class. The `dev` script loads `ddd-ts-kit/dist/refresh-declarations.js` before the
  application, on every start and reload: a port added to a constructor is injected on the
  reload that follows the save. And `createApplication` refuses, by name, a class that takes
  parameters and has no list, or a list of another length: new `WiringError` codes
  `MISSING_DEPENDENCIES` and `DEPENDENCY_ARITY`. Nothing is injected as `undefined`.
- New rule `declarations/constructor-injection`, in `ddd-ts-kit check` and in the ESLint
  plugin: a constructor parameter of a declared class names exactly one class. An interface, a
  type alias, a union, a primitive, an optional or defaulted parameter, a rest parameter and a
  constructor inherited from a class of a package are refused, each with its fix; a value is
  carried, as before, by an abstract class bound in the platform.
  `ports/no-concrete-dependency` now also holds the types of constructor parameters.
- **A 0.1 project keeps working untouched.** A list written in a decorator,
  `@CommandHandler(Message, [Ports])`, is still read, still checked by the compiler and wins
  over the signature. New config key `stack.dependencies`: `signature`, which `init` writes
  (`init --dependencies listed` for the other), or `listed`, which is what a config without the
  key means and under which lists are never reported. To migrate: set
  `"dependencies": "signature"`, run `npx eslint . --fix` (the rule removes every list that
  repeats its constructor and reports the ones that differ), run `npx ddd-ts-kit docs`, and add
  `--import ddd-ts-kit/dist/refresh-declarations.js` to the `dev` script. Under discovery, add
  `src/contexts/*/*.dependencies.ts` to the entries of knip (inside the pattern of the role
  files, as `init` writes it) and to the orphan exceptions of dependency-cruiser (`ddd-ts-kit depcruise-config --write` does the second).
- In the types, the dependency list of every decorator is optional, and a decorator without a
  list accepts any constructor: the compiler no longer reports, at the decorator, a list that
  was forgotten. The list is derived instead, and the generated `injected(...)` is checked
  against the constructor as a written list was. A declaration read with `declarationOf`
  carries `dependencies: undefined` when its decorator lists nothing, where it carried `[]`.
- The explicit style stays explicit: `.toClass(Adapter, [Ports])` and
  `.handledBy(Handler, [Ports])` list what a class is given. NestJS and manual wiring are not
  concerned.
- A test assembles a context from its generated file, as the composition root does; to build
  one class alone, take it from that file
  (`contextModule('billing', { IssueInvoiceHandler: billing.IssueInvoiceHandler })`).

**Projections are a role of the CLI.** `application/projections/*.projection.ts` joins the
canonical tree (`tree/closed`, `naming/suffix`, `naming/one-concept-per-file`,
`test/spec-required`), the generated barrel exports a projector and registers what its
constructor takes, discovery, knip and dependency-cruiser know the suffix, and
`ddd-ts-kit describe` and the reference of `CONTEXT.md` list each projection with the events it
applies. New generator `ddd-ts-kit generate projection <context> <Name> <event-type>`
(declared style): a projector of an integration event of the context itself or of a declared
upstream, and its spec. A project that declared `application/projections` in
`extraDirectories` removes the entry and its deviation, runs `ddd-ts-kit docs` (its barrels
gain one line per projection) and gives each projection a spec, which `test/spec-required`
now asks for; a composition root or a test that
added projections to a context by name removes them, the barrel now brings them, and a handler
spec gives a fake to the read model a projection of its context writes.

**Imports without the `.js` extension, by default.** A new project imports its own files by
their alias and nothing else:

```ts
import { PersonRepository } from '@/contexts/identity/domain/repositories/person.repository';
```

- `importExtension` in `ddd-ts-kit.config.json` says how an import ends: `none`, which `init`
  now writes, or `js`, the previous spelling (`init --import-extension js`). Everything `init`
  and `generate` write follows it: every template, the declarations barrels, the published
  language indexes, the wiring of the composition root.
- With `none`, the generated `tsconfig.json` resolves as a bundler does (`"module": "ESNext"`,
  `"moduleResolution": "Bundler"`, `"customConditions": ["node"]`); a file that does not exist
  is still a compile error. Node needs the extension at run time, so `ddd-ts-kit build-aliases`,
  the second step of `npm run build`, now writes the full relative path with `.js` whichever
  spelling the sources use, and the output runs under plain `node` as before.
- New rule `imports/extension`, in `ddd-ts-kit check` and in the ESLint plugin, with a fix: an
  import of a file of the project ends as the config says. Under `none` it also refuses an
  import that names a directory: write `.../published-language/index`.
- `imports/alias-declared` holds what derives from the key: the two resolution options of
  `tsconfig.json`, the pattern of the jest mapping, and the build step.

**Nothing breaks.** A config file without `importExtension`, which is every project generated by
0.1.x, is read as `js`: its imports, its `tsconfig.json`, its jest mapping and its build are
judged and rewritten exactly as before, and `init` run again keeps that spelling. To move such a
project: set the key to `none`, write the two compiler options `ddd-ts-kit check` then asks
for, run `eslint --fix` and the formatter ([docs/CONFIG.md](docs/CONFIG.md)).

One behaviour of `build-aliases` is stricter in both spellings: a specifier names one emitted
file, by the path the config's spelling gives. It used to fall back to `<specifier>.js` and to
`<specifier>/index.js`, which no generated project relied on, since the compiler refused both
under `NodeNext`. It now says what to write instead.

Also:

- **`init --force` keeps the config.** It used to write the config anew: the declared contexts,
  the rules, the limits and the deviations were dropped, and the composition root no longer
  assembled anything. It now changes in the config the stack choices its flags name and nothing
  else, and wires the declared contexts again into the files it rewrites.
- `init` run again on a pnpm project no longer adds every agent permission a second time to
  `.claude/settings.json`.
- The checker and the ESLint plugin read an import written without its extension as the same
  source file as with it, whatever dots its name holds (`invoice.aggregate`): the layer and
  context rules judge both spellings alike.

## 0.1.1

**A project is green from its first minute.** In 0.1.0, `npx ddd-ts-kit init`, the install and
`verify`, which is what `init` tells you to run, failed on a project nothing had been generated
in. Fixed in the generator, and held by an end-to-end spec that runs that exact sequence on both
package managers and on every proven stack, with no context, one, several, and a first use case:

- `init` writes the generated contracts as the scripts of the project write them for a project
  without a route or an integration event of its own (`openapi/openapi.json`,
  `docs/integration/asyncapi.json`, `docs/integration/event-catalog.md`): `docs:check` passes at
  once and the first commit holds the contract. A contract that is already there is left alone.
- The dead-code gate passes on an empty project. The helper `ownPolicy`
  (`platform/resilience/own-policy.ts`) is written with the first adapter that uses it
  (`generate adapter`) instead of by `init`, where nothing imported it on tsyringe; knip is told
  what it enters a context by with the first context, and reads the fakes as entries of the test
  runner, so that it has no remark about its own configuration either.
- A project without a context has a spec to run and passes its linter: the proof that the
  platform wires alone is written by `init` (`test/architecture/extractable.spec.ts`), which each
  context then joins, and the composition root imports `contextModule` or `discoverContext` with
  the first context instead of before it.
- The integration run of the pipeline passes while the project has no integration spec yet.
- Under `--assembly discovery`, a context that was just declared and has no role file yet is
  discovered as an empty context (`@ddd-ts-kit/di`): it used to stop the application, the specs
  and the documents with `DISCOVERY_FAILED`.

In a project created with 0.1.0, nothing has to change: these fixes are about what `init` writes.
`generate adapter` now counts as writing a shared file for the first adapter of a project wired on
tsyringe (`--local-only` refuses it once, naming the file).

Also since 0.1.0:

- **pnpm by default.** `init` writes a project for pnpm, pinned in `package.json` and provided by
  corepack, unless `--package-manager npm`: every script, pipeline, hook, the Dockerfile, the
  guidance and the agent permissions are said in the words of the manager chosen.
- **`ddd-ts-kit affected`.** A pull or merge request runs the unit specs, the integration specs
  and the lint of the contexts its change reaches through the context map; the generated
  pipelines call it, and the default branch and the nightly schedule run everything.
- The release is published through npm trusted publishing (OIDC), with provenance and without a
  stored token.

## 0.1.0

First publication to the npm registry: the CLI `ddd-ts-kit` and the 23 packages `@ddd-ts-kit/*`.
