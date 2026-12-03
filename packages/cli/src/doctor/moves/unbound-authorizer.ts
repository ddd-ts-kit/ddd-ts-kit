import { CONFIG_FILE } from '../../config';
import { inCode } from './in-code';
import type { Places } from './places';

const BOUND = /(?<![\w$.])TenantBoundAuthorizer(?![\w$])/;

/** A call of the factory `init` writes, not its declaration. */
const CREATED = /(?<![\w$.])(?<!function\s+)createAuthorizer\s*\(/g;

/**
 * In a project of one table for every tenant, where the authorizer is built while no source
 * binds one to the tenants of the actor; the config when the project builds it otherwise.
 */
export const unboundAuthorizer: Places = (project) => {
  const { config, sources } = project;

  const production = sources.filter(
    ({ file }) => file.startsWith(`${config.sourceRoot}/`) && !/\.spec\.\w+$/.test(file),
  );

  if (config.stack.tenancy !== 'shared-table' || production.some(({ code }) => BOUND.test(code))) {
    return [];
  }

  const created = inCode('createAuthorizer', CREATED, (source) => production.includes(source))(project);

  return created.length > 0 ? created : [CONFIG_FILE];
};
