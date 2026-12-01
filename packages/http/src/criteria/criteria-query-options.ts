import type { PageRequest } from '@ddd-ts-kit/kernel/application';

export interface CriteriaQueryOptions {
  /** The variant of a query that names neither `offset` nor `cursor`. Default `offset`. */
  readonly kind?: PageRequest['kind'];
}
