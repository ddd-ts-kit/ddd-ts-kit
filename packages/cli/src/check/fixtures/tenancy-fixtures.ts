import { ADVISORY_LOCK_FIXTURES } from './tenancy-advisory-lock-fixtures';
import type { Fixture } from './fixture';
import { PATHS } from './paths';
import { project } from './project';
import { readModelListFiles } from './read-model-list-files';
import { controlPlaneFixtures } from './control-plane-fixtures';
import { tenancyBypass } from './tenancy-bypass';
import { TENANCY_CONJUNCT_FIXTURES } from './tenancy-conjunct-fixtures';
import { tenancyConfig } from './tenancy-config';
import { TENANCY_PRISMA_FIXTURES } from './tenancy-prisma-fixtures';
import { TENANCY_TYPEORM_FIXTURES } from './tenancy-typeorm-fixtures';

const RULE = 'tenancy/scoped-statement';
const KNEX_ADAPTER = `${PATHS.BILLING}/infrastructure/persistence/knex-invoice.repository.ts`;
const DRIZZLE_ADAPTER = `${PATHS.BILLING}/infrastructure/persistence/drizzle-invoice.repository.ts`;

const KNEX_SCOPED = `import { ownTenantTable, tenantTable } from '@ddd-ts-kit/knex';

export class KnexInvoiceRepository {
  findById(id: string) {
    return tenantTable(this.database, this.scope, INVOICES).where({ id }).first();
  }

  remove(id: string) {
    return ownTenantTable(this.database, this.scope, INVOICES).where({ id }).delete();
  }
}
`;

const KNEX_UNSCOPED = `export class KnexInvoiceRepository {
  findById(id: string) {
    return this.database.executor()<InvoiceRow, InvoiceRow[]>('invoices').where({ id }).first();
  }
}
`;

const DRIZZLE_SCOPED = `import { ownTenantCondition, tenantCondition } from '@ddd-ts-kit/drizzle/postgres';
import { tenantScopeOf } from '@ddd-ts-kit/kernel/application';

export class DrizzleInvoiceRepository {
  findById(id: string) {
    const mine = and(eq(invoices.id, id), tenantCondition(invoices.tenantId, this.scope));

    return this.database.executor().select().from(invoices).where(mine);
  }

  insert(state: InvoiceRow) {
    const row = { ...state, ...tenantScopeOf(this.scope) };

    return this.database.executor().insert(invoices).values(row);
  }

  remove(id: string) {
    return this.database
      .executor()
      .delete(invoices)
      .where(and(eq(invoices.id, id), ownTenantCondition(invoices.tenantId, this.scope)));
  }
}
`;

const DRIZZLE_UNSCOPED = `export class DrizzleInvoiceRepository {
  findById(id: string) {
    return this.database.executor().select().from(invoices).where(eq(invoices.id, id));
  }
}
`;

/** Aggregates over the rows `tenantTable` confines: raw expressions that reach no table themselves. */
const RAW_EXPRESSIONS = `export class KnexInvoiceRepository {
  totals() {
    return tenantTable(this.database, this.scope, INVOICES).select(
      this.database.executor().raw('(count(*) filter (where paid))::integer as paid'),
      this.database.executor().raw('coalesce(sum(round(amount)) filter (where state = any(?)), 0)::numeric(12, 2) as due', [states]),
      this.database.executor().raw("customer_id || ' from ' || day as label"),
    );
  }
}
`;

const READ_MODEL = `${PATHS.BILLING}/infrastructure/persistence/knex-invoice-totals.repository.ts`;

const readModel = (name: string, source: string, expected: Fixture['expect']): Fixture => ({
  ruleId: RULE,
  name: `read model store ${name}`,
  expect: expected,
  files: project({ [READ_MODEL]: source, ...readModelListFiles('KnexInvoiceTotals') }, tenancyConfig('knex')),
});

export const TENANCY_FIXTURES: readonly Fixture[] = [
  ...TENANCY_PRISMA_FIXTURES,
  ...TENANCY_TYPEORM_FIXTURES,
  ...TENANCY_CONJUNCT_FIXTURES,
  ...controlPlaneFixtures(),
  {
    ruleId: RULE,
    name: 'a knex adapter reaching tenant data through the helpers',
    expect: 'pass',
    files: project({ [KNEX_ADAPTER]: KNEX_SCOPED }, tenancyConfig('knex')),
  },
  {
    ruleId: RULE,
    name: 'a knex table reached straight from the executor on shared tables',
    expect: { file: KNEX_ADAPTER },
    files: project({ [KNEX_ADAPTER]: KNEX_UNSCOPED }, tenancyConfig('knex')),
  },
  {
    ruleId: RULE,
    name: 'a knex executor handed to a helper, which confines it',
    expect: 'pass',
    files: project(
      {
        [KNEX_ADAPTER]:
          'export class KnexInvoiceRepository {\n  insert(row: Row) {\n    return insertIgnoringConflict(this.database.executor(), ownTenantTable(this.database, this.scope, T), { row });\n  }\n}\n',
      },
      tenancyConfig('knex'),
    ),
  },
  tenancyBypass('knex', 'a table reached by from()', "return this.database.executor().from('invoices');"),
  tenancyBypass(
    'knex',
    'a select chained on the executor',
    "return this.database.executor().select('id').from('invoices');",
  ),
  tenancyBypass('knex', 'a table reached by table()', "return this.database.executor().table('invoices');"),
  tenancyBypass('knex', 'raw SQL', "return this.database.executor().raw('select * from invoices');"),
  tenancyBypass('knex', 'raw SQL in a template', 'return this.database.executor().raw(`select * from ${INVOICES}`);'),
  tenancyBypass('knex', 'raw SQL whose text is not a literal', 'return this.database.executor().raw(statement);'),
  tenancyBypass(
    'knex',
    'raw SQL completed by an interpolation',
    'return this.database.executor().raw(`${statement} where id = ?`, [id]);',
  ),
  tenancyBypass('knex', 'raw SQL that names a table alone', "return this.database.executor().raw('table invoices');"),
  tenancyBypass(
    'knex',
    'raw SQL that starts with a common table',
    "return this.database.executor().raw('with due as (table invoices) table due');",
  ),
  tenancyBypass('knex', 'raw SQL of values', "return this.database.executor().raw('values (1), (2)');"),
  tenancyBypass(
    'knex',
    'raw SQL that calls a procedure',
    "return this.database.executor().raw('call purge_invoices()');",
  ),
  tenancyBypass('knex', 'raw SQL that calls a function', "return this.database.executor().raw('purge_all()');"),
  {
    ruleId: RULE,
    name: 'knex: a raw expression in the select of a confined statement, and a constraint of the schema',
    expect: 'pass',
    files: project(
      {
        [KNEX_ADAPTER]: RAW_EXPRESSIONS,
        [`${PATHS.BILLING}/infrastructure/persistence/create-billing-tables.schema.ts`]:
          "export const holdOnce = (knex: Knex) => knex.raw('alter table ??.?? add constraint held_once exclude using gist (desk with =)', [S, T]);\n",
      },
      tenancyConfig('knex'),
    ),
  },
  tenancyBypass(
    'knex',
    'the executor held in a variable',
    "const db = this.database.executor();\n\n    return db('invoices');",
  ),
  {
    ruleId: RULE,
    name: 'a drizzle adapter that writes no tenant condition',
    expect: { file: DRIZZLE_ADAPTER },
    files: project({ [DRIZZLE_ADAPTER]: DRIZZLE_UNSCOPED }, tenancyConfig('drizzle')),
  },
  {
    ruleId: RULE,
    name: 'a drizzle adapter with its tenant condition in every statement',
    expect: 'pass',
    files: project({ [DRIZZLE_ADAPTER]: DRIZZLE_SCOPED }, tenancyConfig('drizzle')),
  },
  {
    ruleId: RULE,
    name: 'drizzle: one statement without a condition, in an adapter that writes one elsewhere',
    expect: { file: DRIZZLE_ADAPTER },
    files: project(
      {
        [DRIZZLE_ADAPTER]: DRIZZLE_SCOPED.replace(
          '  remove(id: string) {',
          '  all() {\n    return this.database.executor().select().from(invoices);\n  }\n\n  remove(id: string) {',
        ),
      },
      tenancyConfig('drizzle'),
    ),
  },
  tenancyBypass(
    'drizzle',
    'an insert that names no tenant',
    'return this.database.executor().insert(invoices).values(state);',
  ),
  tenancyBypass('drizzle', 'a relational query', 'return this.database.executor().query.invoices.findMany();'),
  tenancyBypass('drizzle', 'raw SQL', 'return this.database.executor().execute(sql`select * from invoices`);'),
  readModel(
    'built without its tenant',
    'export class KnexInvoiceTotals extends KnexReadModelStore<Total> {\n  constructor(context: KnexContext) {\n    super(context, { table: TABLE });\n  }\n}\n',
    { file: READ_MODEL },
  ),
  readModel(
    'built with new and without its tenant',
    'export class KnexInvoiceTotals {\n  private readonly rows = new KnexReadModelTable<Total>(this.context, { table: TABLE });\n\n  constructor(private readonly context: KnexContext) {}\n}\n',
    { file: READ_MODEL },
  ),
  readModel(
    'built with its tenant',
    'export class KnexInvoiceTotals extends KnexReadModelStore<Total> {\n  constructor(context: KnexContext, scope: ExecutionScope) {\n    super(context, { table: TABLE, tenant: scope });\n  }\n}\n',
    'pass',
  ),
  ...ADVISORY_LOCK_FIXTURES,
  {
    ruleId: RULE,
    name: 'a project of one customer, which says nothing of tenancy',
    expect: 'pass',
    files: project({ [KNEX_ADAPTER]: KNEX_UNSCOPED }, tenancyConfig('knex', 'none')),
  },
];
