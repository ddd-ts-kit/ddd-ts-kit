# {{project.name}}

Domain-Driven Design and Clean Architecture on [ddd-ts-kit](https://www.npmjs.com/package/ddd-ts-kit).
The rules are in `AGENTS.md`, which every coding agent reads, and by layer in `.claude/rules/` and `.github/instructions/`; `npx ddd-ts-kit explain <rule-id>` explains each one.

## Run it

```bash
npm install
npm run verify          # every gate of the pipeline: green before the first line of business code
cp -n .env.example .env # init wrote .env already; a fresh clone of the repository copies it
{{#if database.server}}
npm run infra:up        # the database, in Docker; for Jaeger: docker compose --profile observability up -d --wait
{{/if}}
{{#if orm.drizzle}}
npm run db:generate initial   # migrations/<timestamp>_initial.sql, from the Drizzle schema
npm run db:migrate
{{/if}}
{{#if orm.knex}}
npm run db:generate initial   # migrations/<timestamp>_initial.js, from `createTables` of {{config.platformDir}}/database/schema.ts
npm run db:migrate
{{/if}}
{{#if orm.prisma}}
npm run db:client       # the Prisma client and the schema of the tests, from the files of prisma/schema/
npm run db:generate initial   # prisma/migrations/<timestamp>_initial/, from the schema
npm run db:migrate
{{/if}}
{{#if orm.typeorm}}
npm run build && npm run db:generate migrations/initial   # migrations/<timestamp>-initial.ts, from the entity schemas
npm run db:migrate      # builds, then applies migrations/
{{/if}}
npm run dev
```

`docker-compose.yml` publishes every port on `127.0.0.1` only: its accounts and passwords are
for this machine, and a port published on every interface is open to the network, past the
firewall of the host. To reach a service from another machine on purpose, write the address to
listen on in its `ports` entry (`"0.0.0.0:5432:5432"`), with credentials of its own.

{{#if persistence.hasDatabase}}
Every migration is named `<timestamp>_<what-it-does>`: `npm run db:generate` refuses to run
without a name, so two branches never write the same file, and `npm run check:arch` reports
migrations that a merge left out of order (`npx ddd-ts-kit explain persistence/migration-history`).
`npx ddd-ts-kit verify-merge` fails on a migration of the branch that sorts before the last one of
the trunk, and names the command that puts it after.

The application checks its read model tables when it starts, whenever their stores are built:
those `{{config.platformDir}}/database/read-model-tables.ts` lists for the contexts it hosts (a
context run as a service checks its own, on its database), where `generate read-model` adds each
store and `init` those of the tree. A table is read by its own store, so the verdict is the one
that store gives before its first trace; a database that cannot be reached is one warning and the start goes on; one that is not ready stops the start, named with what
keeps it from it and the migration to write, in two steps, which touches the columns the store
maps and no other. On a large table the second step runs in a migration of its own, outside the
transaction of the first (the documentation of the persistence says how on each migration tool).
Before a deployment, `DATABASE_URL=<its database> npm run db:read-models` says the same of that
database (`-- --context <context>` for the tables of one context; exit code 1 when a table is not
ready, 2 without a database to read, 3 when no table could be read, 4 when the context holds no
listed read model) and needs no other variable:
it prints the database it read. A pipeline that starts the application before its migrations
ran passes `readModelTables: 'reported'` to `composeApplication` in `{{config.sourceRoot}}/main.ts`:
the tables are logged as one error, the start goes on, and each store still refuses by name before
its first trace.

{{/if}}
`npm run dev` restarts the application when a source file changes. It runs `tsx watch`, which
executes TypeScript directly and resolves an import alias from the `paths` of `tsconfig.json`;
`--env-file-if-exists=.env` gives Node the variables of `.env`
when the file is there, and `--import` loads `{{config.platformDir}}/observability/tracing.ts` before
everything else so that instrumentation is installed first.
`{{config.platformDir}}/config/load-config.ts` validates the variables and refuses to start when
one is wrong.
{{#if http.any}}
{{#unless http.hono}}

Behind a load balancer or a reverse proxy, set `TRUST_PROXY` (see `.env.example`): a number of
hops, or the addresses of the proxies, believed when they name the caller in `X-Forwarded-For`.
Left out, no proxy is trusted: `request.ip` is the address of the socket{{#if cache.rateLimit}}, and behind a proxy
every caller shares one window of the rate limit{{/if}}.
{{/unless}}
{{#if http.hono}}
{{#if cache.rateLimit}}

Behind a load balancer or a reverse proxy, set `TRUST_PROXY` (see `.env.example`) to the number of
proxies that add the caller to `X-Forwarded-For`: left out, no proxy is trusted and every caller
behind one shares one window of the rate limit.
{{/if}}
{{/if}}
{{/if}}
{{#if docs.any}}

The API documentation is served at `/docs` and the contract at `/openapi.json`, outside
production unless `API_DOCS=true`; a contract split into documents (`openapi.documents` of
`ddd-ts-kit.config.json`) is served at `/openapi/<name>.json`, and the page offers each one.
`npm run docs:generate` commits it as `openapi/openapi.yaml` (or one file per document).
{{/if}}
{{#if sdk.on}}

A typed client of the contract is generated for its callers, one workspace package per document
under `clients/` (`npx ddd-ts-kit sdk`, run by `npm run docs:generate`): typed errors keyed by
the error codes of each operation, a credential per security scheme, no runtime dependency.
`npm run sdk:build` compiles them; publishing one is a manual step, its README says how.
{{/if}}

## How it is put together

{{#if errors.none}}
`{{config.sourceRoot}}/main.ts` is the composition root: tracing first, then the validated
configuration, the storage, and `composeApplication` of `{{config.platformDir}}/composition/compose-application.ts`.
{{/if}}
{{#if errors.sentry}}
`{{config.sourceRoot}}/main.ts` is the composition root: tracing first, error reporting second
(`{{config.platformDir}}/observability/errors.ts`), then the validated configuration, the storage, and
`composeApplication` of `{{config.platformDir}}/composition/compose-application.ts`.
{{/if}}

- **A port is an abstract class, and the class is what is injected.** A repository port lives in
  `domain/repositories/`, any other port in `application/ports/`, one per file; an adapter
  `implements` its port. There is no token constant and no token file anywhere: a constructor
  parameter typed by a port class names what is injected (`private readonly clock: Clock`), the
  ports of the kernel included (`Clock`, `IdGenerator`, `CommandBus`, `UnitOfWork`... of
  `@ddd-ts-kit/kernel/application`).
{{#if di.container}}
- **Three modules, then the contexts.** `kernelModule({...})` binds the ports of the kernel to what
  this platform chose (one execution scope, one clock, the two buses with their middlewares);
  `platformModule` (`{{config.platformDir}}/composition/platform.module.ts`) rebinds what needs the storage{{#if broker.external}}, the broker{{/if}}{{#if cache.redis}} or the Redis protocol server{{/if}}
  (`builder.rebind(UnitOfWork)`, `builder.bind({{persistence.tokenOrNone}})`...); the authorization
  module binds the guard both buses ask first. Replacing a provider happens in the platform module
  and nowhere else.
{{/if}}
{{#unless di.container}}
- **One `Platform`, handed to each context.** `createPlatform` (`{{config.platformDir}}/composition/create-platform.ts`)
  builds the buses, the clock, the storage and the event ports once; the module file of a context
  receives it and registers its handlers, adapters and jobs on it. Replacing a provider happens
  there and nowhere else.
{{/unless}}
{{#if style.declared}}
- **A context declares itself.** Each class says what it is with a decorator of
  `@ddd-ts-kit/kernel/declarations` and is its own registration{{#if assembly.barrel}}; the composition root reads the
  generated `<context>.declarations.ts`, which re-exports the generated declarations of each layer
  (`application/application.declarations.ts`){{/if}}{{#if assembly.discovery}}; the composition root discovers the role files of
  each context at startup (`discoverContext`), publishers and jobs included{{/if}}.
{{/if}}
{{#if broker.external}}
- **Behind the broker each context listens under its own name**: the platform module rebinds
  `EventSubscribers` to `{ forContext: (name) => bus.forConsumer(name) }`, so a context keeps its
  queues when it is extracted (`npx ddd-ts-kit generate service <context>`).
{{/if}}
- **Domain events leave with the save.** A handler writes `await repository.save(aggregate)` and
  returns: the events the aggregates recorded wait for the end of the unit of work of the command
  and are dispatched there, before the commit, so their handlers see every save and what they
  write, the outbox included, commits or rolls back with it. An effect of a domain event exists
  only if the state change that recorded it is committed: a reaction outside the database is
  declared in the `after-commit` phase (at most once) or goes through an integration event.
- **Cross-cutting behaviour stays outside the contexts**: one action is one trace (the request,
  the use case, each repository or outbound call, the domain events and their handlers, the
  outbox append, then the publication and each consumer), put around the application by
  `traceApplication()` of `@ddd-ts-kit/tracing`, `tracedRoutes()` at the HTTP boundary and
  `tracedPublisher` for the relay; what leaves the process gets retries and a time limit
  (`{{config.platformDir}}/resilience/`), inside the span of the call.

## Observability

| Variable | Says |
|---|---|
| `LOG_LEVEL` | `debug`, `info`, `warn` or `error` |
{{#if logger.stdout}}
| `LOG_FORMAT` | `json` only: the logger writes JSON lines on the standard output and has no pretty format (`init --logger pino` or `--logger winston` brings one, and redacts credentials) |
{{/if}}
{{#unless logger.stdout}}
| `LOG_FORMAT` | `json` (the default, everywhere) or `pretty` (a developer's terminal) |
{{/unless}}
| `LOG_SCRUB_MESSAGES` | `true` writes `[message removed]` for the message of every logged error that is not a `DomainError` |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | where spans and metrics go; left out, none leaves the process. `docker compose --profile observability up -d jaeger`, then `http://127.0.0.1:4318`, and the traces are on `http://127.0.0.1:16686` (Jaeger keeps no metrics) |
| `OTEL_METRICS_EXPORTER` | `none` keeps the metrics in the process, the spans still leave; left out or `otlp`, they leave with the spans, every `OTEL_METRIC_EXPORT_INTERVAL` milliseconds (60000 by default) |
| `TRACE_SAMPLE_RATIO` | the share of traces kept, 0 to 1; left out, every trace |
| `TRACE_CONSUMERS` | `continue` (the default): a consumed event stays in the trace of the request that published it; `link`: each delivery starts a trace linked to it |

Every log line carries the correlation id, the origin, the actor and the ids of the active trace
(`{{config.platformDir}}/observability/create-logger.ts`). Stopping the application flushes the
error reporter, then the logger, last: whatever logs has closed before.

## Scheduled jobs

`npx ddd-ts-kit generate job <context> <Name> --every 15m --command <UseCase>` writes a job in
`application/scheduling/`: it sends one command, as the system actor `system:<context>.<name>`,
and `execution.scheduledAt` says which period the work is for.

| Variable | Says |
|---|---|
| `RUN_JOBS` | whether this process runs the jobs by time ({{#if worker.off}}`true` by default{{/if}}{{#if worker.on}}`false` by default: the worker runs them{{/if}}) |
| `JOB_<CONTEXT>_<JOB>_ENABLED` | `false` switches one job off in one environment (`{{config.platformDir}}/jobs/job-settings.ts`, where a schedule or a timeout can be read from the environment too) |

- **A dedicated worker**: `npx ddd-ts-kit generate worker` writes `{{config.sourceRoot}}/apps/worker/main.ts`
  (the same modules as `main.ts`, no HTTP server, the jobs started whatever `RUN_JOBS` says), the
  script `npm run start:worker` and a compose service, and makes `RUN_JOBS` default to `false`
  for the API.{{#if events.outbox}} The worker runs no outbox relay: the events its commands store are relayed by the API.{{/if}}
- **A context extracted as a service** (`generate service <context>`) takes its jobs with it.
{{#if cache.redis}}
- **Several instances**: the kernel `Lock` is bound to `RedisLock`, so one occurrence of a job
  runs on one instance, best effort: it may still run twice or not at all (a paused holder, a
  failover), which is why a job, or the command it sends, is idempotent.
{{/if}}
{{#unless cache.redis}}
- **Limitation: one instance runs the jobs.** The kernel `Lock` is the in-memory one, which
  excludes inside one process only: two instances started with their jobs on both run every
  job. Run the jobs in a single process (one API instance, or one worker with `RUN_JOBS=false`
  on the API), or initialise the project with `--cache redis`, which binds `RedisLock`, or bind a
  lock between processes of your own to `Lock` in the platform.
{{/unless}}
{{#if audit.on}}

## Audit trail

Who did what, on what, when and with what outcome is recorded around the use cases in
`{{config.platformDir}}/audit/`, each entry linked to the one before it by a hash, chain by chain (one per tenant).{{#if audit.memory}}
The entries live in the memory of the process until `{{config.platformDir}}/audit/create-audit-trail.ts` answers its TODO
with a store of your storage: nothing verifies them by night, and a restart loses them.{{/if}}{{#if audit.sql}}
Every night at 04:30 UTC the job `audit.verify` verifies every chain from its last archive{{#if audit.archive}}, every archive read
back from the storage and proved against its row,{{/if}} to its head: an entry
changed, removed, reordered or cut from the end of its chain fails the run, and the log names the chain and the
sequence (`AuditTrailBrokenError`). `JOB_AUDIT_VERIFY_ENABLED=false` switches it off in one environment.{{/if}}{{#if audit.archive}}
On the first day of every month at 04:00 UTC, `audit.archive` moves the entries older than twelve whole months to the
storage of files, verified and anchored.{{/if}}{{#if audit.sql}}

```bash
npm run audit:verify                                            # the same verification, by hand: exit code 1 on a break
```

This project runs its migrations and the application with one database role, which owns the tables of the trail and
can drop their guard. In production, migrate with an owner role and give the application the grants of the README of
`@ddd-ts-kit/audit` ("Append-only in the database too"){{#if audit.archive}}, and the archive a role of its own{{/if}}.{{/if}}
{{/if}}
{{#if files.any}}

## Files

The content of a file lives in a file storage, never in the database: {{#if files.local}}a directory
(`FILES_DIRECTORY`, `.data/files` by default, kept out of version control) whose signed links the
application answers under `/files`; before running several instances, move to an object store
with `npx ddd-ts-kit init --force --storage s3`{{/if}}{{#if files.s3}}a bucket of the S3 protocol (`S3_*` variables), MinIO
in `docker-compose.yml` while developing, which creates the bucket at its first start{{/if}}. The tests keep files in memory. An
aggregate keeps the `StoredFile` reference (key, size, media type, checksum). The command bus
stages a file a command carries before the transaction opens, `FileStaging` moves it to its key
with the commit and, every hour, purges what refused or rolled-back commands left in `staging/`. `npx ddd-ts-kit generate file-upload <context> <UseCase>` writes an
upload; see https://github.com/ddd-ts-kit/ddd-ts-kit/blob/main/docs/concepts/file-storage.md.
{{#if files.local}}

| Variable | Says |
|---|---|
| `FILES_DIRECTORY` | the directory of the files, `.data/files` by default |
| `FILES_PUBLIC_URL` | where clients reach `/files`, which signed links point to: required in production, `http://localhost:<PORT>/files` elsewhere |
| `FILES_SIGNING_SECRET` | signs the links, 32 characters at least: required in production, even before the first file arrives; drawn at each start elsewhere |
{{/if}}
{{/if}}
{{#if search.opensearch}}

## Search

A read model that serves lists with filters, sorts and pages may live in OpenSearch, OpenSearch
in `docker-compose.yml` while developing: a copy for reading, written by its projection from the
events and rebuilt from them, never the source of truth nor what an invariant or a right is decided
on. Its port lives in `application/ports/`, its adapter in `infrastructure/` extends
`OpenSearchReadModelStore` of `@ddd-ts-kit/opensearch` and takes `SearchIndexes` of
`{{config.platformDir}}/search/search-indexes.ts`, which sets the node and the tenancy; the
platform provisions the index of each store built so before a request{{#if tenancy.any}}, for the tenant of the work once
the tenant directory of the platform lists it: a tenant it does not list creates no index{{/if}}. The start never fails
on it, and a project with no such store calls nothing at start. The specs of a context bind the port to the in-memory
store of the kernel; the tests of this project are given no node.

| Variable | Says |
|---|---|
| `OPENSEARCH_URL` | the node, or the load balancer in front of the cluster: required |
| `OPENSEARCH_USERNAME`, `OPENSEARCH_PASSWORD` | the user of the security plugin, both or neither: left out locally, where the plugin is off |
{{/if}}
{{#if errors.sentry}}

## Error reporting

Unexpected failures go to an error tracker through the kernel `ErrorReporter`, bound to
`@ddd-ts-kit/sentry`: Sentry or GlitchTip, which speak the same protocol, so only the DSN differs.
`{{config.platformDir}}/observability/errors.ts` starts it, second import of every entry point, and nothing in
`domain/` or `application/` reports anything: a handler throws, and what stands around it reports.

| Variable | Says |
|---|---|
| `SENTRY_DSN` | where the events go. Empty or absent: the application starts and reports nothing. Anything else than a URL refuses the start |
| `SENTRY_ENVIRONMENT` | the environment issues are filed under; `NODE_ENV` when left out |
| `SENTRY_RELEASE` | the release issues are attached to; none when left out |
| `SENTRY_SCRUB_MESSAGES` | `true` removes the message of every reported error that is not a `DomainError`: for a tracker hosted by a third party. Left out, the message is sent with the values a failed statement quotes redacted |

| Reported | Not reported |
|---|---|
| a command or a query that fails with anything but a `DomainError` | a `DomainError`: a business refusal is an answer, not an incident |
{{#if http.any}}
| a request answered 5xx | a 4xx |
{{/if}}
| a scheduled run that failed, a timeout included | a skipped or missed occurrence |
{{#if errors.broker}}
| an integration event given up: retries exhausted, poison message{{#if events.outbox}}, publication of the outbox relay declared dead{{/if}} | a delivery that fails and is retried |
{{/if}}
{{#unless errors.broker}}
{{#if events.outbox}}
| an integration event whose publication the outbox relay declares dead | a publication that fails and is retried |
{{/if}}
{{/unless}}
| `uncaughtException` and `unhandledRejection`, as `fatal`, before the process exits with code 1 | |

One failure is one report: the first boundary that sees an error reports it, the others recognise
it. Each report carries the trace id of the active span, which opens the trace in the tracing
backend. What leaves the process is scrubbed first: no request body, header, cookie or query
string, no local variable, no breadcrumb, no email or name (the actor id only), no tenant, no
value a failed statement quotes. The message of the error is sent, the statement it quotes with
its values redacted: `scrubMessages: true` in `{{config.platformDir}}/observability/errors.ts` removes
it for everything that is not a `DomainError`, which is the setting for a tracker hosted by a
third party. The README of `@ddd-ts-kit/sentry` has the full table and the other options
(`sampleRate`, `tagTenant`, `beforeSend`).

Stopping the application flushes the reporter, two seconds at most. The tools and the tests
compose the application without a reporter: nothing is reported there.

### A local GlitchTip

```bash
docker compose --profile errors up -d --wait    # GlitchTip 6, its PostgreSQL and its Valkey; the first start migrates, allow a few minutes
docker compose logs glitchtip | grep 'DSN:'     # the DSN of the project it created
```

Put that DSN in `SENTRY_DSN` of `.env` (`http://<public-key>@localhost:8000/1`) and restart the
application; from another container of the compose file, replace `localhost` with `glitchtip`.
Sign in at http://localhost:8000 with `test@example.com` / `admin_pass`. `GLITCHTIP_PORT` moves
the port, and the DSN the logs print then names it. This instance is for local development only:
its secret key, its `DEBUG` mode and its account are public.
{{/if}}

{{#if privacy.on}}
## Personal data

{{#if eventSourcing.on}}
The stored events of an event-sourced aggregate seal each personal value with the key of its data
subject (`personalData(subject, value)` in the codec); `{{config.platformDir}}/event-sourcing/` holds
those keys and the cipher{{#if audit.on}}, and every erasure leaves a dated entry in the audit trail{{/if}}. A context that keeps a
copy of a person in clear (a row, a contact, a note) declares it next to its mapper with
{{/if}}
{{#unless eventSourcing.on}}
A context that keeps a copy of a person in clear (a row, a contact, a note) declares it next to its
mapper with
{{/unless}}
`personalFields` of `@ddd-ts-kit/kernel/application`, erases it through a port that extends
`PersonalDataErasure`, listed in `{{config.platformDir}}/privacy/data-subject-copies.ts`, and hands it
over through a port that extends `PersonalDataExport`, listed in `data-subject-exports.ts`;
`npx ddd-ts-kit generate repository <context> <Aggregate> --personal <column>,...` writes the
columns, the declaration and, once per context, both ports, their adapters, their fakes, their spec
and their lines here. Two scripts answer the requests of a person, on the sources, with the
variables of `.env`:

```bash
npm run privacy:erase -- <subject-id> --operator <who-asks>     # {{#if eventSourcing.on}}the key, then {{/if}}every declared copy{{#if tenancy.any}}, in each tenant of TENANTS{{/if}}{{#if housekeeping.any}}, then what the platform keeps of the person{{/if}}
npm run privacy:export -- <subject-id> > export.json            # one dated document of every declared record{{#if eventSourcing.on}} and every value the event store keeps sealed for the person{{/if}}{{#if audit.on}}, audited{{/if}}
npm run privacy:purge                                           # what outlived its retention, as the nightly job does
```

A declaration with `retention` (`generate repository ... --retention ended_at:36m`) is purged every night at
03:00 UTC by the job `privacy.purge-expired`{{#if audit.on}}, each purge recorded in the audit trail{{/if}}; `JOB_PRIVACY_PURGE_EXPIRED_ENABLED=false`
switches it off in one environment. How long is your decision: write it in your register with its reason.

An erasure that reached nothing is refused with exit code 1 and announced to nobody: a mistyped id{{#if tenancy.any}}, a tenant
`TENANTS` does not list{{/if}}, or a person already erased. `--rerun` says it is expected, and announces the erasure again, which
completes one that failed half way.{{#if audit.on}} Every run of either script is recorded in the audit trail, operator
included, a trial too: try them on a test subject, never on a real person.{{/if}}
{{#if housekeeping.any}}
The platform keeps its own traces of a person for a while: {{#if events.outbox}}a record of the outbox holds its payload for `OUTBOX_RETENTION_DAYS` once
published (`events.purge-published`, every night){{/if}}{{#if events.outbox}}{{#if queue.stored}}, {{/if}}{{/if}}{{#if queue.stored}}a finished job for `BACKGROUND_JOBS_RETENTION_DAYS` (`jobs.purge-finished`){{/if}}. An erasure reaches them earlier:
{{#if events.outbox}}the fields the `personal` option of an event lists, in `{{config.platformDir}}/privacy/personal-events.ts`, which `ddd-ts-kit docs` writes{{/if}}{{#if events.outbox}}{{#if queue.stored}}, and {{/if}}{{/if}}{{#if queue.stored}}the jobs enqueued with
the person as `subject`{{/if}}.

{{/if}}
Neither script reaches backups, logs, exports or a copy no context declared{{#if housekeeping.any}}, nor a message already delivered, an event with no `personal` option or a job enqueued without `subject`{{/if}}: say so in your register{{#if eventSourcing.on}}, and keep the keys in a
store of their own in production, with a shorter backup retention than the events
(docs/concepts/event-sourcing.md of ddd-ts-kit, "Personal data"){{/if}}.

{{/if}}
## Tooling

The compiler is the native TypeScript 7, installed under the alias `@typescript/native` and
called by its path in `npm run typecheck` and `npm run build`. `typescript` 6 is installed next
to it because ESLint and dependency-cruiser read sources through the compiler API, which the
native version does not ship: do not use `npx tsc`, it would run version 6.

Every file of the project is imported by an alias from the project root, never by a relative
path: `{{alias.platform}}/config/load-config{{alias.ext}}` for `{{config.platformDir}}/config/load-config.ts`,
`{{alias.test}}/...` for `test/`, `{{alias.scripts}}/...` for `scripts/`.{{#if alias.extensionless}} An import names its
file without an extension (`"importExtension": "none"` in `ddd-ts-kit.config.json`), a
directory as itself: `.../published-language`.{{/if}}{{#unless alias.extensionless}} An import ends with the `.js` of the file the
compiler emits (`"importExtension": "js"` in `ddd-ts-kit.config.json`).{{/unless}} The alias is declared
once, under `paths` in `tsconfig.json`, which the compiler, `npm run dev`, the tests, knip and
the import graph read. Node reads no alias and needs the extension: `npm run build` compiles,
then `ddd-ts-kit build-aliases` rewrites each alias of `dist/` into a relative path ending in
`.js`, so `npm start` is plain `node`. `npm run lint:fix` turns a relative import into its alias
and gives an import the ending the config asks for, and `npm run check:arch` reports a
declaration that no longer follows `importAlias` and `importExtension` of
`ddd-ts-kit.config.json`, or a build that skips the rewrite (`imports/alias-only`,
`imports/extension`, `imports/alias-declared`).

| Gate | Script | Tool |
|---|---|---|
| types | `npm run typecheck` | TypeScript 7 |
| code rules | `npm run lint` | ESLint with `@ddd-ts-kit/eslint-plugin` |
| structure | `npm run check:arch` | `ddd-ts-kit check` |
| import graph | `npm run depcruise` | dependency-cruiser, on `.dependency-cruiser.cjs` (generated from `ddd-ts-kit.config.json`) |
| dead code | `npm run deadcode` | knip |
| mutation score | `npm run test:mutation` | Stryker on the domain and application layers of every context, the texts of their refusals left out, each layer of each context held to its `mutation` floor of `ddd-ts-kit.config.json`; the pipeline runs it every night, and on a pull request lists the survivors of the files the change touched |
| drift | `npm run docs:check` | context map, OpenAPI, AsyncAPI, event catalog |

`npm run verify` chains them with the tests. Git hooks: `npm run hooks:install` once per clone
(lefthook: lint and architecture on staged files, the pages of what the tests state regenerated when a
spec, a source or the config is staged, conventional commit messages).
{{#if ci.any}}
The pipeline calls these scripts, and a `ci:*` one where its command differs from the one a
developer runs (the tests split by level, the documents compared from the build of the job); what
makes it binding is described in
{{#if ci.github}}
`.github/branch-protection.md`{{/if}}{{#if ci.gitlab}} `.gitlab/merge-request-settings.md`{{/if}}.
{{#if updates.dependabot}}
Dependabot opens the updates of the dependencies (`.github/dependabot.yml`). To move to Renovate,
run `npx ddd-ts-kit init --force --ci-updates renovate`, which writes `renovate.json`, then delete
`.github/dependabot.yml`: `init` deletes nothing, and a project keeps one robot.
{{/if}}
{{#if updates.renovate}}
Renovate opens the updates of the dependencies (`renovate.json`), once its application is installed
on the repository.
{{/if}}
{{/if}}

`ddd-ts-kit.config.json` also takes `"guard": "enforce" | "advise" | "off"` (default `enforce`):
how the editor hook of the ddd-ts-kit plugin reacts when a file just written breaks a rule
(refuse it, only say so, or stay silent).

## Recommended steps

Follow them in order: it is the path the kit supports, and each step leaves what the next one
reads. With the ddd-ts-kit plugin of Claude Code, `/ddd-ts-kit:start` conducts steps 1 to 7 and
records them in `docs/architecture/plan.md`; `npx ddd-ts-kit status` says which step is next.

1. **Discover the domain** (`/ddd-ts-kit:discover-domain`): actors, commands, events and
   policies in `docs/architecture/discovery.md`.
2. **Find the bounded contexts** (`/ddd-ts-kit:bounded-contexts`): `docs/architecture/contexts.md`.
3. **Write the glossaries** (`/ddd-ts-kit:glossary`) before any code: the generators refuse a
   name the glossary of its context does not hold.
4. **Draw the context map** (`/ddd-ts-kit:context-map`): who is upstream, by which pattern.
5. **Bootstrap**: done by `init`. Declare each context with its language and its upstreams,
   upstreams first: `npx ddd-ts-kit generate context <name> --classification <core|supporting|generic> --term "<Term>=<meaning>" --upstream <context>:<pattern>`.
6. **Plan the slices** (`/ddd-ts-kit:plan-slices`): one use case per slice, one file per story
   or milestone in `docs/architecture/slices/` (`story-check --archive` archives a closed one).
7. **Build slice by slice** (`/ddd-ts-kit:use-case`): `npx ddd-ts-kit generate ...`, then the
   `TODO(domain)` places it lists (`npx ddd-ts-kit todo <context>`); builders and fakes, no mocks.
8. **Pass the gate** (`/ddd-ts-kit:quality-gate`): `npm run verify` before each merge.
9. **Document** (`/ddd-ts-kit:document`): `npm run docs:generate`, committed with the code.

A step skipped costs later: boundaries drawn from the tables, a glossary written after the
code, a first integration made by a direct import the checker then refuses. The method, step by
step: https://github.com/ddd-ts-kit/ddd-ts-kit/blob/main/docs/guides/methodology.md; the command
for each moment of the project: https://github.com/ddd-ts-kit/ddd-ts-kit/blob/main/docs/guides/commands.md.

| Script | Does |
|---|---|
| `npm run dev` | the application with auto reload |
| `npm test` | domain, application and adapter specs, each spec file held to the time budget of its level |
| `npm run test:e2e` | the whole application through HTTP, on an in-process database unless `DATABASE_URL` is set: each spec file then runs on a database of its own, the tables of that migrated one, emptied but for those `test/support/test-database-kept.ts` lists (`npm run db:migrate` first; the role creates databases and owns that one; the address is the server itself, not a pooler, and not its `postgres` database; `TEST_DATABASE_CONNECTIONS` states fewer connections than the server leaves) |
| `npm run check:arch` | `ddd-ts-kit check` |
| `npm run docs:generate` | context map, OpenAPI, AsyncAPI and event catalog, the pages of what the tests state (`docs/behaviour/`){{#if sdk.on}}, the clients under `clients/`{{/if}} |
| `npm run regenerate` | every derived file after a change: `.dependency-cruiser.cjs`, then `docs:generate` |
| `npm run verify` | everything CI runs |
| `npm run verify:affected` | after each correction of a review: `verify` without the end-to-end specs, the specs of the contexts the branch reaches since `origin/HEAD` only; `verify` once before the pull request |
