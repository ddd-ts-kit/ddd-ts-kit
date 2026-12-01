import { AuthorizedQuery } from '@ddd-ts-kit/kernel/application';

export class SearchAppointmentsQuery extends AuthorizedQuery<readonly string[]> {}
