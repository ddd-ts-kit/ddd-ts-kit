import { and, eq, sql, type ExtractTablesWithRelations, type TablesRelationalConfig } from 'drizzle-orm';
import { getTableConfig, type PgColumn, type PgQueryResultHKT } from 'drizzle-orm/pg-core';
import type { EventStamp } from '@ddd-ts-kit/kernel';
import type {
  CriteriaPlan,
  SearchedRows,
  ReadModelRows,
  ReadModelTable,
  ReadModelTableState,
  StampedRow,
  TouchedKey,
} from '@ddd-ts-kit/kernel/application';
import {
  PostgresReadModelRebuild,
  PostgresTraceColumns,
  ReadModelTableNotReadyError,
  type TracedTable,
} from '@ddd-ts-kit/kernel/read-model';
import type { DrizzleContext } from '../unit-of-work/drizzle-context';
import { tenantCondition } from '../tenancy/tenant-condition';
import { criteriaToDrizzle } from './criteria-to-drizzle';
import type { DrizzleReadModelOptions } from './drizzle-read-model-options';
import { DrizzleStampedRows, type StampedTable } from './drizzle-stamped-rows';
import { RowMapper } from './row.mapper';
import { rowsOf } from './rows-of';
import { stampColumns } from './stamp-columns';

/**
 * The table of one read model on drizzle: what `TableReadModelStore` and `ProjectionRebuild`
 * are given. Every statement runs on the executor of the context, so a write made by a
 * projection commits with the processed mark of its event.
 */
export class DrizzleReadModelTable<
  Row extends object,
  Q extends PgQueryResultHKT,
  F extends Record<string, unknown> = Record<string, never>,
  S extends TablesRelationalConfig = ExtractTablesWithRelations<F>,
> implements ReadModelTable<Row>
{
  private readonly target: StampedTable;

  private readonly rows: DrizzleStampedRows<Row, Q, F, S>;

  private readonly copy: DrizzleStampedRows<Row, Q, F, S>;

  private readonly rebuild: PostgresReadModelRebuild;

  private readonly traces: PostgresTraceColumns;

  constructor(
    private readonly context: DrizzleContext<Q, F, S>,
    private readonly options: DrizzleReadModelOptions<Row>,
  ) {
    const { name, schema } = getTableConfig(options.table);

    const stamps = stampColumns(options.table);
    const named = { table: name, deleted: stamps.deleted.name, ...(schema === undefined ? {} : { schema }) };
    const data = holdsTraces(options, named);

    this.traces = new PostgresTraceColumns(
      (statement, parameters) => this.run(statement, parameters),
      () => ({ ...named, data }),
    );

    this.target = {
      schema,
      name,
      key: options.key,
      columns: options.columns,
      stamps,
      traces: this.traces,
      ...(options.tenant === undefined ? {} : { tenant: options.tenant }),
    };

    this.rows = new DrizzleStampedRows(context, this.target);
    this.copy = new DrizzleStampedRows(context, { ...this.target, name: PostgresReadModelRebuild.shadowOf(name) });

    this.rebuild = new PostgresReadModelRebuild((statement, parameters) => this.run(statement, parameters), {
      table: name,
      deletedColumn: stamps.deleted.name,
      ...(schema === undefined ? {} : { schema }),
    });
  }

  find(key: string): Promise<StampedRow<Row> | undefined> {
    return this.rows.find(key);
  }

  insert(entry: StampedRow<Row>): Promise<boolean> {
    return this.rows.insert(entry);
  }

  replace(entry: StampedRow<Row>, held: EventStamp): Promise<boolean> {
    return this.rows.replace(entry, held);
  }

  async search(plan: CriteriaPlan): Promise<SearchedRows<Row>> {
    const { table, columns } = this.options;
    const { where, counted, orderBy, limit, offset } = criteriaToDrizzle(plan, columns);
    const { tenant } = this.options;
    const kept = and(eq(this.target.stamps.deleted, false), tenant && tenantCondition(tenant.column, tenant.scope));
    const db = this.context.executor();
    const mapper = new RowMapper<Row>(columns);

    const records = await db
      .select(columns)
      .from(table)
      .where(and(kept, where))
      .orderBy(...orderBy)
      .limit(limit)
      .offset(offset);

    const rows = records.map((record) => mapper.fromSelected(record));

    return plan.kind === 'cursor' ? { rows } : { rows, total: await db.$count(table, and(kept, counted)) };
  }

  /** What the table can hold of the trace of a deleted row, read as before the first trace: what `ReadModelTables` asks. */
  tableState(): Promise<ReadModelTableState> {
    return this.traces.state();
  }

  rebuilding(): Promise<boolean> {
    return this.rebuild.rebuilding();
  }

  touch(key: string): Promise<void> {
    return this.rebuild.touch(key);
  }

  beginRebuild(): Promise<void> {
    return this.rebuild.begin();
  }

  shadow(): ReadModelRows<Row> {
    return this.copy;
  }

  touched(limit: number): Promise<readonly TouchedKey[]> {
    return this.rebuild.touched(limit);
  }

  settle(keys: readonly TouchedKey[]): Promise<void> {
    return this.rebuild.settle(keys);
  }

  holdWriters(): Promise<void> {
    return this.rebuild.holdWriters();
  }

  promote(): Promise<void> {
    return this.rebuild.promote();
  }

  abandonRebuild(): Promise<void> {
    return this.rebuild.abandon();
  }

  /** The text between the `$n` of a statement is raw SQL written by the kernel; each `$n` becomes a parameter. */
  private async run(
    statement: string,
    parameters: readonly (string | number)[],
  ): Promise<readonly Readonly<Record<string, unknown>>[]> {
    const pieces = statement.split(/\$\d+/);

    const query = sql.join(
      pieces.flatMap((piece, index) =>
        index < parameters.length ? [sql.raw(piece), sql`${parameters[index]}`] : [sql.raw(piece)],
      ),
      sql.raw(''),
    );

    return rowsOf(await this.context.executor().execute(query));
  }
}

/**
 * Refuses, when the store is built, a table whose definition could not hold the trace of a
 * deleted row: every column of the row accepts NULL, the key and the tenant apart. An early
 * signal: the database is asked before the first trace. Answers the columns of the row.
 */
function holdsTraces<Row>(
  { columns, key, tenant }: DrizzleReadModelOptions<Row>,
  named: Omit<TracedTable, 'data'>,
): string[] {
  const mapped: readonly PgColumn[] = Object.values(columns);
  const kept = new Set([key.name, tenant?.column.name]);
  const data = mapped.filter((column) => !kept.has(column.name));
  const row = data.map((column) => column.name);
  const refusing = data.filter((column) => column.notNull).map((column) => column.name);

  if (refusing.length > 0) {
    throw new ReadModelTableNotReadyError({
      ...named,
      deleted: named.deleted ?? 'deleted',
      exists: true,
      refusing,
      unfit: [],
      row,
    });
  }

  return row;
}
