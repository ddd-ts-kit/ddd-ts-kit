import { describe, expect, it } from 'vitest';
import { aliasRoots, neighbourSuffix, parseConfig, resolveImport, specifierSuffix, toAlias, toPosix } from '../src';

const CONFIG = parseConfig({ contexts: { catalog: { classification: 'core', upstreams: [] } } });
const HANDLER = 'src/contexts/billing/application/commands/issue-invoice/issue-invoice.handler.ts';

describe('resolveImport', () => {
  const resolved = (specifier: string, config = CONFIG): unknown => resolveImport(config, HANDLER, specifier);

  it('names the same source file whether the import carries its extension or not, dots of the file name included', () => {
    for (const bare of [
      '@/contexts/catalog/domain/aggregates/product.aggregate',
      '../../../domain/events/issued.event',
    ]) {
      expect(resolved(bare)).toEqual(resolved(`${bare}.js`));
      expect(resolved(bare)).toEqual(resolved(`${bare}.ts`));
    }

    expect(resolved('@/contexts/catalog/domain/aggregates/product.aggregate')).toEqual({
      kind: 'file',
      path: 'src/contexts/catalog/domain/aggregates/product.aggregate.ts',
      location: {
        area: 'context',
        context: 'catalog',
        layer: 'domain',
        inside: ['aggregates', 'product.aggregate.ts'],
      },
    });
  });

  it('classifies a relative import from the folder of the file that writes it', () => {
    expect(resolved('./sibling.js')).toMatchObject({
      path: 'src/contexts/billing/application/commands/issue-invoice/sibling.ts',
      location: { context: 'billing', layer: 'application' },
    });

    expect(resolved('../../../../catalog/published-language')).toMatchObject({
      path: 'src/contexts/catalog/published-language.ts',
      location: { context: 'catalog', layer: 'published-language', inside: [] },
    });
  });

  it.each([
    ['@/platform/data.json', 'src/platform/data.json'],
    ['@/platform/worker.mjs', 'src/platform/worker.ts'],
    ['./legacy.cjs', 'src/contexts/billing/application/commands/issue-invoice/legacy.ts'],
    ['@/platform/view.tsx', 'src/platform/view.tsx'],
    ['$test/e2e/support/start-application', 'test/e2e/support/start-application.ts'],
    ['$scripts/openapi.js', 'scripts/openapi.ts'],
    ['@/../package.js', 'package.ts'],
  ])('reads %s as the file %s', (specifier, path) => {
    expect(resolved(specifier)).toMatchObject({ kind: 'file', path });
  });

  it('reads the client Prisma generates by its alias under that ORM only', () => {
    const prisma = parseConfig({ stack: { orm: 'prisma' } });

    expect(resolved('$generated/prisma/client.js', prisma)).toMatchObject({ path: 'generated/prisma/client.ts' });
    expect(resolved('$generated/prisma/client.js')).toEqual({ kind: 'package', name: '$generated' });
  });

  it('follows the alias of the config, and reads none when the config writes an empty one', () => {
    const renamed = parseConfig({ sourceRoot: 'app', importAlias: '~/' });

    expect(resolved('~/platform/config.js', renamed)).toMatchObject({ path: 'app/platform/config.ts' });
    expect(resolved('@/platform/config.js', renamed)).toEqual({ kind: 'package', name: '@/platform' });
    expect(resolved('zod', parseConfig({ importAlias: '' }))).toEqual({ kind: 'package', name: 'zod' });
  });

  it.each([
    ['zod', 'zod'],
    ['zod/v4/core.js', 'zod'],
    ['drizzle-orm/pg-core', 'drizzle-orm'],
    ['@ddd-ts-kit/validation/zod', '@ddd-ts-kit/validation'],
    ['@scope/package/file.js', '@scope/package'],
  ])('reads %s as the package %s', (specifier, name) => {
    expect(resolved(specifier)).toEqual({ kind: 'package', name });
  });

  it.each([
    ['node:fs/promises', 'node:fs/promises'],
    ['fs', 'node:fs'],
    ['path/posix', 'node:path/posix'],
    ['crypto', 'node:crypto'],
  ])('reads %s as the module %s of the runtime', (specifier, name) => {
    expect(resolved(specifier)).toEqual({ kind: 'builtin', name });
  });
});

describe('the aliases of a project', () => {
  it('names the source root by the alias of the config, the tests and the scripts by their own', () => {
    expect(aliasRoots(CONFIG)).toEqual([
      { prefix: '@/', directory: 'src' },
      { prefix: '$test/', directory: 'test' },
      { prefix: '$scripts/', directory: 'scripts' },
    ]);

    expect(
      aliasRoots(parseConfig({ stack: { orm: 'prisma' }, sourceRoot: 'apps/api/src', importAlias: '$app/' })),
    ).toEqual([
      { prefix: '$app/', directory: 'apps/api/src' },
      { prefix: '$test/', directory: 'test' },
      { prefix: '$scripts/', directory: 'scripts' },
      { prefix: '$generated/', directory: 'generated' },
    ]);
  });

  it('writes the specifier of a file with the suffix it is given, and none for a file under no aliased tree', () => {
    const roots = aliasRoots(CONFIG);

    expect(toAlias(roots, 'src/shared-kernel/money.vo.ts', '.js')).toBe('@/shared-kernel/money.vo.js');
    expect(toAlias(roots, 'src/shared-kernel/money.vo', '')).toBe('@/shared-kernel/money.vo');

    expect(toAlias(roots, 'test/e2e/support/start-application.ts', '.js')).toBe(
      '$test/e2e/support/start-application.js',
    );

    expect(toAlias(roots, 'generated/prisma/client.ts', '.js')).toBeUndefined();
    expect(toAlias(roots, 'src', '.js')).toBeUndefined();
  });

  it.each([
    ['none', '', ''],
    ['js', '.js', '.ts'],
    // A value `check` reports as wrong is read as `js`, which is what a config without the key means.
    ['ts', '.js', '.ts'],
  ])(
    'ends a specifier under "importExtension": "%s" with "%s", a neighbour of test/support with "%s"',
    (written, suffix, neighbour) => {
      expect(specifierSuffix(written)).toBe(suffix);
      expect(neighbourSuffix(written)).toBe(neighbour);
    },
  );
});

describe('toPosix', () => {
  it('leaves a path of forward slashes as it is', () => {
    expect(toPosix('src/contexts/billing')).toBe('src/contexts/billing');
  });
});
