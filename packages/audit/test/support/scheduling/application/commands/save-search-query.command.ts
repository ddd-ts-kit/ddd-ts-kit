import { AuthorizedCommand } from '@ddd-ts-kit/kernel/application';

/** A command whose name ends like a query. */
export class SaveSearchQuery extends AuthorizedCommand {}
