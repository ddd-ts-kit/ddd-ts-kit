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
import { PostgresReadModelRebuild, PostgresTraceColumns, type TracedTable } from '@ddd-ts-kit/kernel/read-model';
import type { KnexContext } from '../unit-of-work/knex-context';
import { criteriaToKnex } from './criteria-to-knex';
import type { KnexReadModelOptions } from './knex-read-model-options';
import { TENANT_COLUMN } from '../tenancy/where-tenant';
import { KnexStampedRows } from './knex-stamped-rows';
import { postgresOnly, type ReadModelContext } from './postgres-only';
import { predicateToKnex } from './predicate-to-knex';
import { recordsOf } from './records-of';
import { RowMapper } from './row.mapper';

/**
 * The table of one read model on knex: what `TableReadModelStore` and `ProjectionRebuild` are
 * given. Every statement runs on the executor of the context, so a write made by a projection
 * commits with the processed mark of its event. PostgreSQL only, the rebuild as the rows: a knex
 * instance on another database is refused by name (`postgresOnly`).
 */
export class KnexReadModelTable<Row extends object> implements ReadModelTable<Row> {
  private readonly rows: KnexStampedRows<Row>;

  private readonly copy: KnexStampedRows<Row>;

  private readonly rebuild: PostgresReadModelRebuild;

  private readonly traces: PostgresTraceColumns;

  private readonly context: ReadModelContext;

  constructor(
    context: KnexContext,
    private readonly options: KnexReadModelOptions<Row>,
  ) {
    const { table, schema } = options;

    this.context = postgresOnly(context);

    this.traces = new PostgresTraceColumns(
      (statement, parameters) => this.run(statement, parameters),
      () => tracedTable(options),
    );

    const copied = { ...options, table: PostgresReadModelRebuild.shadowOf(table) };

    this.rows = new KnexStampedRows(this.context, options, this.traces);
    this.copy = new KnexStampedRows(this.context, copied, this.traces);

    this.rebuild = new PostgresReadModelRebuild((statement, parameters) => this.run(statement, parameters), {
      table,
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
    const { columns } = this.options;
    const mapper = new RowMapper<Row>(columns);
    const kept = () => this.rows.reading().where('deleted', false);
    const answered: unknown = await criteriaToKnex(kept().select(Object.values<string>(columns)), plan, columns);
    const rows = recordsOf(answered).map((record) => mapper.toRow(record));

    if (plan.kind === 'cursor') {
      return { rows };
    }

    const counted: unknown = await predicateToKnex(kept(), plan.filter, columns).count({ total: '*' });

    return { rows, total: Number(recordsOf(counted)[0]?.['total'] ?? 0) };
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

  /** knex writes its bindings `?`: the statements of the rebuild name each of theirs once, in order. */
  private async run(
    statement: string,
    parameters: readonly (string | number)[],
  ): Promise<readonly Readonly<Record<string, unknown>>[]> {
    const result: unknown = await this.context.executor().raw(statement.replace(/\$\d+/g, '?'), [...parameters]);

    return recordsOf(typeof result === 'object' && result !== null && 'rows' in result ? result.rows : []);
  }
}

/** The table and the columns of the row, in which a trace holds NULL: every one but the key and the tenant. */
function tracedTable<Row>({
  table,
  schema,
  columns,
  keyColumn = 'id',
  tenant,
}: KnexReadModelOptions<Row>): TracedTable {
  const kept = new Set([keyColumn, ...(tenant === undefined ? [] : [TENANT_COLUMN])]);
  const data = Object.values<string>(columns).filter((column) => !kept.has(column));

  return { table, data, ...(schema === undefined ? {} : { schema }) };
}
