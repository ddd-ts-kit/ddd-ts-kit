import type { Knex } from 'knex';
import {
  isTextSearch,
  type FieldValue,
  type FilterOperand,
  type FilterOperator,
  type Predicate,
  type PredicateTest,
} from '@ddd-ts-kit/kernel/application';
import { columnOf } from './column-of';
import { likePattern } from './like-pattern';

type Columns = Readonly<Record<string, string>>;

/** The operators that compare a value: `isNull` is rendered before any of them. */
interface Comparison {
  readonly operator: Exclude<FilterOperator, 'isNull'>;
  readonly value: FilterOperand;
}

/** A search that ignores case is an `ilike`: PostgreSQL folds it with the locale of the database, see `foldCase` of the kernel. */
const LIKE = {
  contains: '?? like ? escape ?',
  startsWith: '?? like ? escape ?',
  containsIgnoringCase: '?? ilike ? escape ?',
  startsWithIgnoringCase: '?? ilike ? escape ?',
} as const;

const COMPARISONS = { eq: '=', ne: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=' } as const;

/**
 * Adds a predicate of a criteria plan to a query, as one parenthesised condition. Every
 * value is a binding and every column comes from the mapping of the adapter: nothing a caller
 * wrote is ever part of the statement.
 */
export function predicateToKnex<Builder extends Knex.QueryBuilder>(
  builder: Builder,
  predicate: Predicate | undefined,
  columns: Columns,
): Builder {
  if (predicate === undefined) {
    return builder;
  }

  void builder.where((group) => {
    held(group, predicate, columns);
  });

  return builder;
}

function held(builder: Knex.QueryBuilder, predicate: Predicate, columns: Columns): void {
  if (predicate.kind === 'test') {
    tested(builder, predicate, columnOf(columns, predicate.field));

    return;
  }

  for (const part of predicate.parts) {
    const nested = (group: Knex.QueryBuilder): void => {
      held(group, part, columns);
    };

    void (predicate.kind === 'and' ? builder.andWhere(nested) : builder.orWhere(nested));
  }
}

function tested(builder: Knex.QueryBuilder, test: PredicateTest, column: string): void {
  if (test.operator === 'isNull') {
    void (test.value === true ? builder.whereNull(column) : builder.whereNotNull(column));

    return;
  }

  const comparison = { operator: test.operator, value: test.value };

  if (test.negated) {
    void builder.whereNot((refuted) => {
      compared(refuted, comparison, column);
    });
  } else {
    compared(builder, comparison, column);
  }
}

function compared(builder: Knex.QueryBuilder, { operator, value }: Comparison, column: string): void {
  const values: FieldValue[] = typeof value === 'object' && !(value instanceof Date) ? [...value] : [value];
  const [first = null, second = null] = values;

  if (isTextSearch(operator)) {
    void builder.whereRaw(LIKE[operator], [column, likePattern(operator, String(first)), '\\']);

    return;
  }

  switch (operator) {
    case 'in':
      void builder.whereIn(column, values);
      break;
    case 'between':
      void builder.whereBetween(column, [first, second]);
      break;
    default:
      void builder.where(column, COMPARISONS[operator], first);
  }
}
