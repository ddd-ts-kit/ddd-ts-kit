import { aliasScripts } from './alias-scripts';
import { concurrencyErrorReason } from './concurrency-error-reason';
import { contractOptions } from './contract-options';
import { formerEventConstructor } from './former-event-constructor';
import { ignoredIdeFolder } from './ignored-ide-folder';
import { jobClaimsColumn } from './job-claims-column';
import { planPerStory, rowsOfOneFile } from './plan-per-story';
import { inCalls } from './in-calls';
import { inCode } from './in-code';
import { inStrings } from './in-strings';
import { eventConstructor } from './rewrites/event-constructor';
import { loadedVersion } from './rewrites/loaded-version';
import { recordedEvents } from './rewrites/recorded-events';
import { testSetupFiles } from './test-setup-files';
import { unboundAuthorizer } from './unbound-authorizer';
import { twoUpdateRobots } from './two-update-robots';
import type { UpgradeMove } from './upgrade-move';
import { valueObjectProps } from './value-object-props';
import { verifyAffectedScript } from './verify-affected-script';
import { verifyMergeBase } from './verify-merge-base';

/**
 * The moves `doctor --since <version>` looks for, in the order of the versions: the breaking
 * changes whose former form the text of a project tells exactly. `CHANGELOG.md` holds every
 * `To move:` line; this table holds the ones a pattern finds without taking another form for
 * them, so that a project crossing several versions reads a list of its own places. A change
 * with a `To move:` line adds its entry here when such a pattern exists, with a fixture each way
 * in `upgrade-moves.spec.ts`. An entry carries a `rewrite` when some of its former forms have one
 * certain target: `apply-moves --since <version>` writes those and names the places it leaves,
 * with a fixture each way in `apply-moves.spec.ts`. The names a project takes from the root of the kernel are not here:
 * `kernel-entries` reads them, and `doctor` reports them whatever the version left (`import`).
 */
export const UPGRADE_MOVES: readonly UpgradeMove[] = [
  {
    name: 'test-setup-files',
    version: '0.115.0',
    line: "add `setupFiles: ['@ddd-ts-kit/testing/setup/vitest']` under `test` of `vitest.config.ts`",
    compiles: true,
    toMove:
      "add `setupFiles: ['@ddd-ts-kit/testing/setup/vitest']` under `test` of each Vitest config named, or `setupFilesAfterEnv: ['@ddd-ts-kit/testing/setup/jest']` to each Jest config named: without it the sequences of the builders and the data generator are not reset before each test",
    places: testSetupFiles,
  },
  {
    name: 'unit-of-work-of-your-own',
    version: '0.115.0',
    line: 'in a `UnitOfWork` of your own, replace `withinUnitOfWork(work, (scoped) => ...)` by a unit of work built once',
    compiles: false,
    toMove:
      'in a `UnitOfWork` of your own, replace `withinUnitOfWork(work, (scoped) => ...)` by a unit of work built once, `private readonly unitOfWork = unitOfWorkOver((work) => this.database.transaction((transaction) => this.current.run(transaction, work)))`, and `run(work) { return this.unitOfWork.run(work); }`',
    places: inCode('withinUnitOfWork', /(?<![\w$.])withinUnitOfWork(?![\w$])/g),
  },
  {
    name: 'outbox-held-for-order',
    version: '0.115.0',
    line: 'an `OutboxStore` of your own implements `postpone(id, until)`',
    compiles: false,
    toMove:
      '`HELD_FOR_ORDER` is no longer exported by `@ddd-ts-kit/events`, and no record carries `OUTBOX_HELD_FOR_ORDER` as its `lastErrorCode` any more: drop the filter of an alert or of a query that left it out',
    places: inCode('HELD_FOR_ORDER', /(?<![\w$.])HELD_FOR_ORDER(?![\w$])/g),
  },
  {
    name: 'value-object-props',
    version: '0.115.0',
    line: 'a value object whose props hold a `Map`, a `Set`, a function, an entity, `unknown` or an instance of another class',
    compiles: false,
    toMove:
      'a value object whose props hold a `Map`, a `Set` or `unknown` holds its content as plain data instead (a list of pairs for a `Map`, a list for a `Set`); a record nested in the props is declared as a `type`, not an `interface`',
    places: valueObjectProps,
  },
  {
    name: 'event-bus-failures',
    version: '0.115.0',
    line: "replace `new InMemoryEventBus({ failures: 'as-thrown' })` by `new InMemoryEventBus()`",
    compiles: false,
    toMove:
      "replace `new InMemoryEventBus({ failures: 'as-thrown' })` by `new InMemoryEventBus()`, and remove `eventBusFailures: 'as-thrown'` from the worlds and from any `kernelModule`, `createTestApplication` or `createTestBuses`. A test that expected an `AggregateError` from `publish` for one failed handler expects the failure itself",
    places: (project) => [
      ...inCode('eventBusFailures', /(?<![\w$.])eventBusFailures(?![\w$])/g)(project),
      ...inStrings('as-thrown', ['as-thrown'], /(?<![\w$.])failures\s*:\s*$/)(project),
    ],
  },
  {
    name: 'restamped',
    version: '0.115.0',
    line: 'replace `stampUpdate(stamp, scope, clock)` by `restamped(stamp, scope, clock)`',
    compiles: false,
    toMove:
      'replace `stampUpdate(stamp, scope, clock)` by `restamped(stamp, scope, clock)`. `stampUpdate(scope, clock)` is unchanged',
    places: inCalls(
      'stampUpdate',
      /(?<![\w$])(?<!(?:^|[^.])\.)stampUpdate\s*\(/g,
      (call) => call.arguments.length === 3,
    ),
  },
  {
    name: 'role-authorizer-tenant-options',
    version: '0.115.0',
    line: 'replace `new RoleBasedAuthorizer({ roles, tenantOf: tenantOfContext, crossTenantRoles })`',
    compiles: false,
    toMove:
      'replace `new RoleBasedAuthorizer({ roles, tenantOf: tenantOfContext, crossTenantRoles })` by `new TenantBoundAuthorizer({ model: new RoleBasedAuthorizer({ roles }), crossTenantRoles })`; `tenantOf` moves with it and defaults to `tenantOfContext`. Take the `systemRole` out of `crossTenantRoles`: a system actor acts in the tenant of its work',
    places: inCalls('RoleBasedAuthorizer', /(?<![\w$.])new\s+RoleBasedAuthorizer\s*\(/g, ({ written }) =>
      /(?<![\w$.])(?:tenantOf|crossTenantRoles)(?![\w$])/.test(written),
    ),
  },
  {
    name: 'tenant-bound-authorizer',
    version: '0.115.0',
    line: 'in a project of `init --tenancy shared-table`, wrap the authorizer where it is bound',
    compiles: true,
    toMove:
      "in a project of `init --tenancy shared-table`, wrap the authorizer where it is bound, `new TenantBoundAuthorizer({ model: createAuthorizer(), rowsConfinedBy: 'stores' })`, or run `ddd-ts-kit init --force` and keep the file of the authorization (and `create-platform.ts` under `--di manual`): until then no authorizer holds an actor to its tenants",
    places: unboundAuthorizer,
  },
  {
    name: 'job-claims-column',
    version: '0.115.0',
    line: 'the table of the background jobs gains a column, `claims`, an integer that is not null and defaults to 0',
    compiles: true,
    toMove:
      'the table of the background jobs gains a column, `claims`, an integer that is not null and defaults to 0. Write the migration before the new version runs, `alter table <schema>.background_jobs add column claims integer not null default 0`: by hand on Knex, generated from the table of the package on Drizzle and TypeORM, and on Prisma after adding `claims Int @default(0)` under `attempts` in the `BackgroundJob` model',
    places: jobClaimsColumn,
  },
  {
    name: 'start-from',
    version: '0.115.0',
    line: "on Kafka, write `startFrom: 'beginning'` for `'earliest'` and `startFrom: 'end'` for `'latest'`",
    compiles: false,
    toMove:
      "on Kafka, write `startFrom: 'beginning'` for `'earliest'` and `startFrom: 'end'` for `'latest'`; on Redis Streams, a bus that passed `startFrom: 'new'` passes `startFrom: 'end'`",
    places: inStrings('startFrom', ['earliest', 'latest', 'new'], /(?<![\w$.])startFrom\s*:\s*$/),
  },
  {
    name: 'aggregate-version',
    version: '0.115.0',
    line: '`aggregate.version = row.version` no longer compiles (`TS2540`)',
    compiles: false,
    toMove:
      '`aggregate.version = row.version` no longer compiles (`TS2540`): in a generated mapper, wrap the object in `aggregateMapper({ toDomain, toRow })` and let `toDomain` return `Aggregate.rehydrate(...)`, the repository adapter stays as it is; in an adapter that rebuilds the aggregate itself, `return loadedAt(Aggregate.rehydrate(row), row.version)`. An in-memory repository generated with `--orm none` is generated again (`generate repository <context> <Aggregate> --force`)',
    places: inCode('.version', /(?<![\w$])(?!this\.)[\w$]+\.version\s*(?:=(?![=>])|\+=|\+\+)/g, ({ code }) =>
      /\.rehydrate\s*\(/.test(code),
    ),
    rewrite: loadedVersion,
  },
  {
    name: 'recorded-events',
    version: '0.115.0',
    line: '`aggregate.pullEvents()` no longer compiles (`TS2339`)',
    compiles: false,
    toMove:
      '`aggregate.pullEvents()` no longer compiles (`TS2339`): in a spec, `expect(recordedBy(aggregate)).toEqual([...])`; in a builder that discards the events of its arrangement, `return withoutRecordedEvents(built)`; in infrastructure of your own that dispatches, `takeRecordedEvents(aggregate)`',
    places: inCode('pullEvents', /\.pullEvents\s*\(/g),
    rewrite: recordedEvents,
  },
  {
    name: 'domain-event-constructor',
    version: '0.115.0',
    line: 'an event class that extends `NamedDomainEvent(...)` no longer compiles (`TS4115`, `TS2554`)',
    compiles: false,
    toMove:
      'an event class that extends `NamedDomainEvent(...)` no longer compiles (`TS4115`, `TS2554`): in its constructor, drop `readonly` before `aggregateId` and `occurredAt` and write `super(aggregateId, occurredAt)` where it wrote `super()`; a constructor left with those two parameters alone is deleted',
    places: formerEventConstructor,
    rewrite: eventConstructor,
  },
  {
    name: 'stored-stamp-of',
    version: '0.115.0',
    line: '`storedStampOf(event) ?? stampOf(event)` no longer compiles (`TS2724`)',
    compiles: false,
    toMove:
      '`storedStampOf(event) ?? stampOf(event)` no longer compiles (`TS2724`): write `stampOf(event)`, and `rankOf(event)` where the code read `stamp.version` of a domain event',
    places: inCode('storedStampOf', /(?<![\w$.])storedStampOf(?![\w$])/g),
  },
  {
    name: 'event-serializer-ids',
    version: '0.115.0',
    line: '`new EventSerializer(types, { ids })` no longer compiles (`TS2353`): drop `ids`',
    compiles: false,
    toMove:
      '`new EventSerializer(types, { ids })` no longer compiles (`TS2353`): drop `ids`. An event store already holding events needs no migration; an `EventStore` adapter of your own that keeps the id in a `uuid` column changes it to text before the first append of this version',
    places: inCalls('EventSerializer', /(?<![\w$.])new\s+EventSerializer\s*(?:<[^()]*>\s*)?\(/g, (call) =>
      /(?<=[{,]\s*)ids(?=\s*[:,}])/.test(call.arguments[1] ?? ''),
    ),
  },
  {
    name: 'unit-of-work-rolls-back',
    version: '0.116.0',
    line: '`unitOfWorkOver(transaction, { rollsBack: false })` no longer compiles',
    compiles: false,
    toMove:
      '`unitOfWorkOver(transaction, { rollsBack: false })` no longer compiles: the option is gone, every unit of work gives the aggregates back. A unit of work of your own over a store that undoes nothing hands its undos to `onRollback`, or keeps its rows in a `RollbackMap`',
    places: inCalls('rollsBack', /(?<![\w$.])unitOfWorkOver\s*(?:<[^()]*>\s*)?\(/g, ({ written }) =>
      /(?<![\w$.])rollsBack(?![\w$])/.test(written),
    ),
  },
  {
    name: 'contract-options',
    version: '0.116.0',
    line: 'rename, in the specs that call these contracts (`tsc` names each one)',
    compiles: false,
    toMove:
      'rename, in the specs that call these contracts, each option and each type after what it hands over: the name of today follows each place',
    places: contractOptions,
  },
  {
    name: 'verify-merge-base',
    version: '0.116.0',
    line: 'a script or a CI step that calls `verify-merge --base <commit>` passes `--merge-base <commit>`',
    compiles: true,
    toMove: 'a script or a CI step that calls `verify-merge --base <commit>` passes `--merge-base <commit>`',
    places: verifyMergeBase,
  },
  {
    name: 'concurrency-error-reason',
    version: '0.120.0',
    line: "`new ConcurrencyError(id)` becomes `new ConcurrencyError(id, 'stale-write')`",
    compiles: false,
    toMove:
      "`new ConcurrencyError(id)` becomes `new ConcurrencyError(id, 'stale-write')`, and `new ConcurrencyError(id, { cause })` becomes `new ConcurrencyError(id, 'stale-write', { cause })`, or `'transaction-given-up'` when the adapter raises it for a statement its database refused inside a transaction; a class that extends `ConcurrencyError` passes the reason to `super` the same way",
    places: concurrencyErrorReason,
  },
  {
    name: 'plan-per-story',
    version: '0.122.0',
    line: 'the rows of each story or milestone move from `docs/architecture/slices.md` to `docs/architecture/slices/<code>.md`',
    compiles: true,
    toMove:
      'the rows of each story or milestone move from `docs/architecture/slices.md` to `docs/architecture/slices/<code>.md`, their rule lines with them (`apply-moves` makes the move); a project that keeps one file is read as before',
    places: rowsOfOneFile,
    files: planPerStory,
  },
  {
    name: 'verify-affected-script',
    version: '0.124.0',
    line: 'add the script `verify:affected` to `package.json` and `Bash(npm run verify:affected)` to the `allow` rules of `.claude/settings.json`',
    compiles: true,
    toMove:
      'add the script `verify:affected` to `package.json`, and `Bash(npm run verify:affected)` to the `allow` rules of `.claude/settings.json` when the project has one: `doctor` prints both as missing above, with the value to write, and `init --force` writes them',
    places: verifyAffectedScript,
  },
  {
    name: 'ignored-ide-folder',
    version: '0.124.0',
    line: 'in an existing project, add `.idea/` (and any other untracked folder of your tools) to `.gitignore`',
    compiles: true,
    toMove:
      'add `.idea/` (and any other untracked folder of your tools) to `.gitignore`, so that `verify:affected` keeps to the contexts a correction reaches: an untracked file git does not ignore makes it run every spec',
    places: ignoredIdeFolder,
  },
  {
    name: 'alias-scripts',
    version: '0.127.0',
    line: 'remove the scripts `ci:typecheck`, `ci:lint`, `ci:format`, `ci:arch:check`, `ci:arch:graph` and `ci:deadcode` from `package.json`',
    compiles: true,
    toMove:
      'remove the scripts `ci:typecheck`, `ci:lint`, `ci:format`, `ci:arch:check`, `ci:arch:graph` and `ci:deadcode` from `package.json`, and call the script each one ran wherever a pipeline, a hook or another script names it: `typecheck`, `lint`, `format:check`, `check:arch`, `depcruise` and `deadcode`',
    places: aliasScripts,
  },
  {
    name: 'two-update-robots',
    version: '0.127.0',
    line: 'a project that holds both `renovate.json` and `.github/dependabot.yml` keeps one and deletes the other',
    compiles: true,
    toMove:
      'a project that holds both `renovate.json` and `.github/dependabot.yml` keeps one and deletes the other: two robots open the same updates twice. The file named is the one `init` no longer writes for this pipeline. With a GitHub pipeline alone, a team that follows Renovate deletes `.github/dependabot.yml` instead and records `"ci": { "updates": "renovate" }` in `ddd-ts-kit.config.json`; with a GitLab pipeline (`gitlab`, `both`) Renovate is the one to keep, since `init --force` writes `renovate.json` again',
    places: twoUpdateRobots,
  },
];
