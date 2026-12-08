import { PLAN_PER_STORY } from './plan-per-story-case';
import { PROJECT_FILE_CASES } from './project-file-cases';

/** A project as one move reads it: what its config says of the stack, and its files. */
export interface Project {
  readonly stack?: Readonly<Record<string, string>>;
  readonly files: Readonly<Record<string, string>>;
}

/** One move on a project that still waits for it, with the places it must name, and on the same project once it is made. */
interface Case {
  readonly waiting: Project;
  readonly places: readonly string[];
  readonly done: Project;
}

const VITEST_CONFIG = (setup: string): string => `export default defineConfig({ test: { ${setup}include: [] } });\n`;

const AUTHORIZATION = (authorizer: string): string =>
  [
    "import { createAuthorizer } from './roles/create-authorizer';",
    '',
    'export function createAuthorizer(): Authorizer {',
    '  return new RoleBasedAuthorizer({ roles });',
    '}',
    '',
    `export const authorizer = ${authorizer};`,
    '',
  ].join('\n');

const JOBS_TABLE = 'CREATE TABLE "messaging"."background_jobs" ("id" text PRIMARY KEY NOT NULL, "attempts" integer);\n';

/** Each move of the table on a project that waits for it and on one that made it, by the name of the move. */
export const UPGRADE_MOVE_CASES: Readonly<Record<string, Case>> = {
  'test-setup-files': {
    waiting: {
      files: {
        'vitest.config.ts': VITEST_CONFIG(''),
        'vitest.e2e.config.ts': VITEST_CONFIG("setupFiles: ['@ddd-ts-kit/testing/setup/vitest'], "),
        'jest.config.js': 'module.exports = {};\n',
      },
    },
    places: ['vitest.config.ts'],
    done: {
      files: { 'vitest.config.ts': VITEST_CONFIG("setupFiles: ['@ddd-ts-kit/testing/setup/vitest'], ") },
    },
  },
  'unit-of-work-of-your-own': {
    waiting: {
      files: {
        'src/platform/database/unit-of-work.ts':
          'export class OurUnitOfWork {\n  run(work) {\n    return withinUnitOfWork(work, (scoped) => scoped());\n  }\n}\n',
      },
    },
    places: ['src/platform/database/unit-of-work.ts:3'],
    done: {
      files: {
        'src/platform/database/unit-of-work.ts':
          '// withinUnitOfWork is gone.\nexport class OurUnitOfWork {\n  private readonly unitOfWork = unitOfWorkOver((work) => work());\n}\n',
      },
    },
  },
  'outbox-held-for-order': {
    waiting: {
      files: {
        'src/platform/events/alerts.ts':
          "import { HELD_FOR_ORDER } from '@ddd-ts-kit/events';\n\nexport const ignored = [HELD_FOR_ORDER];\n",
      },
    },
    places: ['src/platform/events/alerts.ts:1', 'src/platform/events/alerts.ts:3'],
    done: {
      files: { 'src/platform/events/alerts.ts': "export const ignored = ['OUTBOX_HELD_FOR_ORDER'];\n" },
    },
  },
  'value-object-props': {
    waiting: {
      files: {
        'src/billing/domain/value-objects/basket.ts':
          'export class Basket extends ValueObject<{ readonly lines: ReadonlyMap<string, number> }> {}\n',
        'src/billing/domain/value-objects/tags.ts':
          'type TagsProps = {\n  readonly names: Set<string>;\n  readonly extra: unknown;\n};\n\nexport class Tags extends ValueObject<TagsProps> {}\n',
      },
    },
    places: [
      'src/billing/domain/value-objects/basket.ts:1',
      'src/billing/domain/value-objects/tags.ts:2',
      'src/billing/domain/value-objects/tags.ts:3',
    ],
    done: {
      files: {
        'src/billing/domain/value-objects/tags.ts':
          'type TagsProps = {\n  readonly names: readonly string[];\n};\n\nexport class Tags extends ValueObject<TagsProps> {\n  static of(raw: unknown): Tags {\n    return new Tags({ names: [...new Set<string>(read(raw))] });\n  }\n}\n',
      },
    },
  },
  'event-bus-failures': {
    waiting: {
      files: {
        'src/platform/events/in-process-events.ts':
          "export const bus = new InMemoryEventBus({ failures: 'as-thrown' });\n",
        'test/worlds/billing.world.ts':
          "export const world = createTestApplication({\n  eventBusFailures: 'as-thrown',\n});\n",
      },
    },
    places: ['test/worlds/billing.world.ts:2', 'src/platform/events/in-process-events.ts:1'],
    done: {
      files: {
        'src/platform/events/in-process-events.ts':
          "export const bus = new InMemoryEventBus();\nexport const note = 'failures are as-thrown';\n",
      },
    },
  },
  restamped: {
    waiting: {
      files: {
        'src/billing/infrastructure/persistence/invoice.repository.ts':
          'const next = {\n  ...row,\n  ...stampUpdate(row.stamp, this.scope, this.clock),\n};\n',
      },
    },
    places: ['src/billing/infrastructure/persistence/invoice.repository.ts:3'],
    done: {
      files: {
        'src/billing/infrastructure/persistence/invoice.repository.ts':
          'const next = { ...row, ...stampUpdate(this.scope, this.clock), ...restamped(row.stamp, this.scope, this.clock) };\n',
      },
    },
  },
  'role-authorizer-tenant-options': {
    waiting: {
      files: {
        'src/platform/auth/roles/create-authorizer.ts':
          'export const authorizer = new RoleBasedAuthorizer({ roles, tenantOf: tenantOfContext, crossTenantRoles });\n',
      },
    },
    places: ['src/platform/auth/roles/create-authorizer.ts:1'],
    done: {
      files: {
        'src/platform/auth/roles/create-authorizer.ts':
          'export const authorizer = new TenantBoundAuthorizer({ model: new RoleBasedAuthorizer({ roles }), crossTenantRoles });\n',
      },
    },
  },
  'tenant-bound-authorizer': {
    waiting: {
      stack: { tenancy: 'shared-table' },
      files: {
        'src/platform/auth/authorization/authorization.ts': AUTHORIZATION('createAuthorizer()'),
        'src/platform/auth/authorization/authorization.spec.ts': 'const bound = new TenantBoundAuthorizer({});\n',
      },
    },
    places: ['src/platform/auth/authorization/authorization.ts:7'],
    done: {
      stack: { tenancy: 'shared-table' },
      files: {
        'src/platform/auth/authorization/authorization.ts': AUTHORIZATION(
          "new TenantBoundAuthorizer({ model: createAuthorizer(), rowsConfinedBy: 'stores' })",
        ),
      },
    },
  },
  'job-claims-column': {
    waiting: {
      stack: { queue: 'database', orm: 'drizzle', database: 'postgres' },
      files: {
        'migrations/0000_init.sql': JOBS_TABLE,
        'migrations/0001_invoices.sql': 'CREATE TABLE "billing"."insurance_claims" ("id" text);\n',
      },
    },
    places: ['migrations/0000_init.sql'],
    done: {
      stack: { queue: 'database', orm: 'drizzle', database: 'postgres' },
      files: {
        'migrations/0000_init.sql': JOBS_TABLE,
        'migrations/0001_claims.sql':
          'ALTER TABLE "messaging"."background_jobs" ADD COLUMN "claims" integer DEFAULT 0 NOT NULL;\n',
      },
    },
  },
  'start-from': {
    waiting: {
      files: {
        'src/platform/events/broker.ts':
          "export const kafka = new KafkaEventBus({ startFrom: 'earliest' });\nexport const redis = new RedisStreamsEventBus({\n  startFrom: 'new',\n});\n",
      },
    },
    places: ['src/platform/events/broker.ts:1', 'src/platform/events/broker.ts:3'],
    done: {
      files: {
        'src/platform/events/broker.ts':
          "export const kafka = new KafkaEventBus({ startFrom: 'beginning', offsets: 'earliest' });\n",
      },
    },
  },
  'aggregate-version': {
    waiting: {
      files: {
        'src/billing/infrastructure/persistence/invoice.mapper.ts':
          'export const InvoiceMapper = {\n  toDomain(row: InvoiceRow): Invoice {\n    const loaded = Invoice.rehydrate(row.id, {});\n\n    loaded.version = row.version;\n\n    return loaded;\n  },\n};\n',
      },
    },
    places: ['src/billing/infrastructure/persistence/invoice.mapper.ts:5'],
    done: {
      files: {
        'src/billing/infrastructure/persistence/invoice.mapper.ts':
          'export const InvoiceMapper = aggregateMapper({\n  toDomain: (row: InvoiceRow) => Invoice.rehydrate(row.id, {}),\n  toRow: (saved: Invoice) => ({ id: saved.id, held: saved.version === 1 }),\n});\n',
        'src/billing/infrastructure/persistence/invoice.entity.ts':
          'export function filled(entity: InvoiceEntity, saved: Invoice): InvoiceEntity {\n  entity.version = saved.version;\n\n  return entity;\n}\n',
      },
    },
  },
  'recorded-events': {
    waiting: {
      files: {
        'src/billing/domain/aggregates/invoice.spec.ts': 'expect(invoice.pullEvents()).toEqual([]);\n',
        'test/builders/invoice.builder.ts': 'built.pullEvents();\n',
      },
    },
    places: ['src/billing/domain/aggregates/invoice.spec.ts:1', 'test/builders/invoice.builder.ts:1'],
    done: {
      files: {
        'src/billing/domain/aggregates/invoice.spec.ts':
          "// invoice.pullEvents() is gone.\nexpect(recordedBy(invoice)).toEqual([]);\nexpect(message).toBe('call .pullEvents() no more');\n",
      },
    },
  },
  'domain-event-constructor': {
    waiting: {
      files: {
        'src/billing/domain/events/invoice-issued.event.ts':
          "export class InvoiceIssued extends NamedDomainEvent('billing.invoice.issued') {\n  constructor(\n    readonly aggregateId: string,\n    readonly occurredAt: Date,\n    readonly total: number,\n  ) {\n    super();\n  }\n}\n",
      },
    },
    places: ['src/billing/domain/events/invoice-issued.event.ts:3'],
    done: {
      files: {
        'src/billing/domain/events/invoice-issued.event.ts':
          "export class InvoiceIssued extends NamedDomainEvent('billing.invoice.issued') {\n  constructor(aggregateId: string, occurredAt: Date, readonly total: number) {\n    super(aggregateId, occurredAt);\n  }\n}\n",
        'src/billing/application/commands/issue-invoice.command.ts':
          'export class IssueInvoice extends Command {\n  constructor(readonly aggregateId: string) {\n    super();\n  }\n}\n',
      },
    },
  },
  'stored-stamp-of': {
    waiting: {
      files: {
        'src/billing/infrastructure/projections/invoices.projection.ts':
          'const stamp = storedStampOf(event) ?? stampOf(event);\n',
      },
    },
    places: ['src/billing/infrastructure/projections/invoices.projection.ts:1'],
    done: {
      files: { 'src/billing/infrastructure/projections/invoices.projection.ts': 'const stamp = stampOf(event);\n' },
    },
  },
  'event-serializer-ids': {
    waiting: {
      files: {
        'src/platform/event-sourcing/serializer.ts': 'export const serializer = new EventSerializer(types, { ids });\n',
      },
    },
    places: ['src/platform/event-sourcing/serializer.ts:1'],
    done: {
      files: {
        'src/platform/event-sourcing/serializer.ts':
          'export const serializer = new EventSerializer(typesOf(ids), { upcasters });\n',
      },
    },
  },
  'unit-of-work-rolls-back': {
    waiting: {
      files: {
        'src/platform/database/unit-of-work.ts':
          'export const unitOfWork = unitOfWorkOver(transaction, { rollsBack: false });\n',
      },
    },
    places: ['src/platform/database/unit-of-work.ts:1'],
    done: {
      files: { 'src/platform/database/unit-of-work.ts': 'export const unitOfWork = unitOfWorkOver(transaction);\n' },
    },
  },
  'contract-options': {
    waiting: {
      files: {
        'src/platform/database/persistence.contract.spec.ts':
          'jobStoreContract(runner, {\n  create: () => store,\n  unitOfWork: () => unitOfWork,\n});\n\nprocessStoreContract(runner, { create, unitOfWork, storeInTenant });\n',
        'test/contracts/erasure.contract.spec.ts':
          'const subject: EventStoreUnderContract = built;\n\npersonalDataErasureContract(runner, {\n  create() {\n    return erasure;\n  },\n});\n',
      },
    },
    places: [
      'src/platform/database/persistence.contract.spec.ts:1 (unitOfWork, now createUnitOfWork)',
      'src/platform/database/persistence.contract.spec.ts:6 (unitOfWork, now createUnitOfWork)',
      'src/platform/database/persistence.contract.spec.ts:6 (storeInTenant, now createStoreInTenant)',
      'test/contracts/erasure.contract.spec.ts:3 (create, now createErasure)',
      'test/contracts/erasure.contract.spec.ts:1 (EventStoreUnderContract, now EventStoreInUnitOfWork)',
    ],
    done: {
      files: {
        'src/platform/database/persistence.contract.spec.ts':
          'jobStoreContract(runner, {\n  create: () => store,\n  createUnitOfWork: () => new OurUnitOfWork(database, unitOfWork),\n});\n\nreadModelRowsContract(runner, { createTable });\n\npersonalDataErasureContract(runner, { createErasure: () => Erasure.create() });\n',
      },
    },
  },
  'verify-merge-base': {
    waiting: {
      files: {
        'package.json': '{\n  "scripts": {\n    "merge:verify": "ddd-ts-kit verify-merge --base $BASE"\n  }\n}\n',
        '.github/workflows/ci.yml': 'steps:\n  - run: npx ddd-ts-kit verify-merge --json --base "$BASE"\n',
      },
    },
    places: ['package.json:3', '.github/workflows/ci.yml:2'],
    done: {
      files: {
        'package.json':
          '{\n  "scripts": {\n    "merge:verify": "ddd-ts-kit verify-merge --merge-base $BASE",\n    "scope": "ddd-ts-kit story-scope --base main"\n  }\n}\n',
      },
    },
  },
  'concurrency-error-reason': {
    waiting: {
      files: {
        'src/billing/infrastructure/persistence/invoice.repository.ts':
          "import { ConcurrencyError } from '@ddd-ts-kit/kernel';\n\nexport function refuse(id: string, cause: unknown): never {\n  if (cause === undefined) {\n    throw new ConcurrencyError(id);\n  }\n\n  throw new ConcurrencyError(\n    id,\n    { cause },\n  );\n}\n",
        'src/billing/infrastructure/persistence/invoice-held-elsewhere.error.ts':
          "import { ConcurrencyError } from '@ddd-ts-kit/knex';\n\nexport class InvoiceHeldElsewhereError extends ConcurrencyError {\n  constructor(id: string, cause: unknown) {\n    super(id, { cause });\n  }\n}\n",
      },
    },
    places: [
      'src/billing/infrastructure/persistence/invoice-held-elsewhere.error.ts:5',
      'src/billing/infrastructure/persistence/invoice.repository.ts:5',
      'src/billing/infrastructure/persistence/invoice.repository.ts:8',
    ],
    done: {
      files: {
        'src/billing/infrastructure/persistence/invoice.repository.ts':
          "import { ConcurrencyError } from '@ddd-ts-kit/kernel';\n\n// new ConcurrencyError(id) took no reason.\nexport function refuse(id: string, cause: unknown): never {\n  if (cause === undefined) {\n    throw new ConcurrencyError(id, 'stale-write');\n  }\n\n  throw new ConcurrencyError(id, reasonOf(cause), { cause });\n}\n",
        'src/billing/infrastructure/persistence/invoice-held-elsewhere.error.ts':
          "import { ConcurrencyError } from '@ddd-ts-kit/kernel';\n\nexport class InvoiceHeldElsewhereError extends ConcurrencyError {\n  constructor(...given: ConstructorParameters<typeof ConcurrencyError>) {\n    super(...given);\n  }\n}\n",
        'src/billing/domain/errors/invoice-locked.error.ts':
          "import { ConcurrencyError } from '@ddd-ts-kit/kernel';\n\nexport class InvoiceLockedError extends DomainError {\n  constructor(id: string) {\n    super(id);\n  }\n}\n\nexport class InvoiceRaceError extends ConcurrencyError {\n  constructor(id: string) {\n    super(id, 'stale-write');\n  }\n}\n",
        'src/ledger/domain/errors/concurrency.error.ts':
          "import { ConcurrencyError } from '@/ledger/domain/errors/concurrency-error';\n\nexport const raised = new ConcurrencyError('ledger-1');\n",
      },
    },
  },
  'plan-per-story': PLAN_PER_STORY,
  ...PROJECT_FILE_CASES,
};
