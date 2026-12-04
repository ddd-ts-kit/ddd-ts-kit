/** The journal of drizzle-kit: written empty, then the list of the migrations of the project. Emptied, the next `db:generate` would create every table again. */
const DRIZZLE_JOURNAL = 'migrations/meta/_journal.json';
/** The tables an end-to-end run on a server does not empty: generated with those of the migration tool, then the list of the project. */
const KEPT_TABLES = 'test/support/test-database-kept.ts';

/** The files of the team `init` writes empty and the project fills: what a new project holds in them says nothing of this one. */
export const TEAM_LISTS: readonly string[] = [DRIZZLE_JOURNAL, KEPT_TABLES];
