import { readMigrationFolder } from '../../check/migrations/read-migration-folder';
import type { Places } from './places';

/**
 * In a project that keeps its background jobs in the database, the migration that creates their
 * table while none names the `claims` column: the database the migrations build lacks it. A
 * project whose migrations never name the table is not judged.
 */
export const jobClaimsColumn: Places = (project) => {
  const { root, config } = project;

  if (config.stack.queue !== 'database') {
    return [];
  }

  const migrations = (readMigrationFolder(root, config.stack.orm)?.migrations ?? []).map(({ file }) => ({
    file,
    text: project.textOf(file) ?? '',
  }));

  const creating = migrations.find(({ text }) => text.includes('background_jobs'));

  return creating === undefined || migrations.some(({ text }) => /(?<![\w$])claims(?![\w$])/.test(text))
    ? []
    : [creating.file];
};
