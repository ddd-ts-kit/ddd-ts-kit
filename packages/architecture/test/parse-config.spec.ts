import { describe, expect, it } from 'vitest';
import { declaredModules, FUNCTION_LINES_CEILING, parallelNames, parseConfig, parseOnePerFile } from '../src';

describe('parseConfig', () => {
  it('reads a config that says nothing, or that is no object, as the defaults of the kit', () => {
    const defaults = {
      sourceRoot: 'src',
      contextsDir: 'src/contexts',
      sharedKernelDir: 'src/shared-kernel',
      platformDir: 'src/platform',
      importAlias: '@/',
      importExtension: 'js',
      stack: {
        style: 'explicit',
        assembly: 'barrel',
        dependencies: 'listed',
        refusals: 'classes',
        schemas: 'per-route',
        literals: 'free',
        values: 'free',
        orm: 'drizzle',
      },
      contexts: {},
      rules: {},
      domainAllowedPackages: ['@ddd-ts-kit/kernel'],
      applicationAllowedPackages: ['@ddd-ts-kit/kernel', '@ddd-ts-kit/auth'],
      publishedLanguageAllowedPackages: ['@ddd-ts-kit/kernel', '@ddd-ts-kit/events', '@ddd-ts-kit/validation', 'zod'],
      payloadSchemaPackages: ['@ddd-ts-kit/validation', 'zod'],
      limits: { maxParameters: 3, maxFunctionLines: 30 },
      onePerFile: { allow: [] },
      standardInterfaces: {},
      businessNames: { words: undefined, allow: [] },
      sdk: undefined,
    };

    expect(parseConfig({})).toEqual(defaults);
    expect(parseConfig('not a config')).toEqual(defaults);
    expect(parseConfig(['src'])).toEqual(defaults);
  });

  it('normalises the directories and reads the others from the source root', () => {
    expect(
      parseConfig({ sourceRoot: './app/', sharedKernelDir: 'libs\\shared', platformDir: 'app/x/../platform' }),
    ).toMatchObject({
      sourceRoot: 'app',
      contextsDir: 'app/contexts',
      sharedKernelDir: 'libs/shared',
      platformDir: 'app/platform',
    });
  });

  it.each([
    [{ contextsDir: '../elsewhere' }, { sourceRoot: 'src', contextsDir: 'src/contexts' }],
    [
      { sourceRoot: 'app', platformDir: '/etc' },
      { sourceRoot: 'app', platformDir: 'app/platform' },
    ],
    [{ sourceRoot: 'C:\\app' }, { sourceRoot: 'src', contextsDir: 'src/contexts', platformDir: 'src/platform' }],
  ])('reads a directory of %j that leads out of the project as its default inside it', (raw, read) => {
    expect(parseConfig(raw)).toMatchObject(read);
  });
});

describe('parseConfig, on the stack and the contexts', () => {
  it('keeps the choices of the stack a rule reads, a wrong one read as a config without it', () => {
    const stack = {
      style: 'declared',
      assembly: 'discovery',
      dependencies: 'signature',
      refusals: 'named',
      schemas: 'shared',
      literals: 'named',
      values: 'classes',
      orm: 'prisma',
    };

    expect(parseConfig({ stack: { ...stack, http: 'express' } }).stack).toEqual(stack);

    expect(parseConfig({ stack: { style: 'functional', assembly: 7, orm: 7 } }).stack).toMatchObject({
      style: 'explicit',
      assembly: 'barrel',
      orm: 'drizzle',
    });

    expect(parseConfig({ stack: 'express' }).stack.style).toBe('explicit');
  });

  it('reads the contexts: their upstreams, their extra directories, their modules', () => {
    const { contexts } = parseConfig({
      contexts: {
        billing: {
          classification: 'core',
          upstreams: ['catalog', { context: 'identity', relationship: 'conformist' }, { context: 'pricing' }, 42, {}],
          extraDirectories: ['jobs', { path: './sagas/', reason: 'long flows' }, { reason: 'no path' }, 42],
          modules: { invoicing: {}, dunning: { classification: 'supporting' }, wrong: 7 },
        },
        catalog: 'not a context',
      },
    });

    expect(contexts).toEqual({
      billing: {
        classification: 'core',
        upstreams: [
          { context: 'catalog', relationship: 'published-language' },
          { context: 'identity', relationship: 'conformist' },
          { context: 'pricing', relationship: 'published-language' },
        ],
        extraDirectories: ['jobs', 'sagas'],
        modules: [{ name: 'invoicing' }, { name: 'dunning', classification: 'supporting' }, { name: 'wrong' }],
      },
      catalog: { classification: '', upstreams: [], extraDirectories: [], modules: [] },
    });

    expect(declaredModules({ contexts }, 'billing')).toEqual(['invoicing', 'dunning', 'wrong']);
    expect(declaredModules({ contexts }, 'catalog')).toEqual([]);
    expect(declaredModules({ contexts }, 'toString')).toEqual([]);
  });
});

describe('parseConfig, on the packages a layer may import', () => {
  it.each([
    ['zod', ['zod']],
    ['class-validator', ['class-validator', 'class-transformer']],
    ['typebox', ['typebox']],
    ['standard-schema', []],
    ['none', []],
    ['joi', []],
    ['toString', []],
  ])('lets the contracts import the schema library of "stack.validation": "%s"', (validation, libraries) => {
    const config = parseConfig({ stack: { validation } });

    expect(config.payloadSchemaPackages).toEqual(['@ddd-ts-kit/validation', ...libraries]);

    expect(config.publishedLanguageAllowedPackages).toEqual([
      '@ddd-ts-kit/kernel',
      '@ddd-ts-kit/events',
      '@ddd-ts-kit/validation',
      ...libraries,
    ]);
  });

  it('reads the packages a config allows over the defaults, entries that are no name left out', () => {
    expect(
      parseConfig({
        domainAllowedPackages: ['@ddd-ts-kit/kernel', 'decimal.js', 7],
        applicationAllowedPackages: [],
        publishedLanguageAllowedPackages: ['valibot'],
      }),
    ).toMatchObject({
      domainAllowedPackages: ['@ddd-ts-kit/kernel', 'decimal.js'],
      applicationAllowedPackages: [],
      publishedLanguageAllowedPackages: ['valibot'],
    });
  });
});

describe('parseConfig, on what the rules are told', () => {
  it('keeps a rule setting as written: a severity, or one for some files', () => {
    const { rules } = parseConfig({
      rules: {
        'clean/stepdown': 'warn',
        'clean/braces': 7,
        'test/no-mock': { severity: 'off', files: ['test/**', 7] },
        x: {},
      },
    });

    expect(rules).toEqual({
      'clean/stepdown': 'warn',
      'clean/braces': '7',
      'test/no-mock': { severity: 'off', files: ['test/**'] },
      x: { severity: '', files: [] },
    });
  });

  it('reads the limits, a value that is no positive integer as its default and a function no longer than the ceiling', () => {
    expect(parseConfig({ limits: { maxParameters: 4, maxFunctionLines: 0 } }).limits).toEqual({
      maxParameters: 4,
      maxFunctionLines: 30,
    });

    expect(parseConfig({ limits: { maxParameters: 2.5, maxFunctionLines: 500 } }).limits).toEqual({
      maxParameters: 3,
      maxFunctionLines: FUNCTION_LINES_CEILING,
    });
  });

  it('allows a file several exports only with a file and a reason', () => {
    const allow = [
      { file: './src/platform/collaborators.ts', reason: ' the defaults of one runtime ' },
      { file: 'src/**/x.ts', reason: ' ' },
      { file: 'src/a.ts' },
      { reason: 'no file' },
      'src/b.ts',
      7,
    ];

    const read = { allow: [{ file: 'src/platform/collaborators.ts', reason: 'the defaults of one runtime' }] };

    expect(parseConfig({ onePerFile: { allow } }).onePerFile).toEqual(read);
    expect(parseOnePerFile({ allow })).toEqual(read);
    expect(parseConfig({ onePerFile: ['src/a.ts'] }).onePerFile).toEqual({ allow: [] });
  });

  it('reads the words of naming/business-name, and the clients of the contract when the key asks for them', () => {
    expect(parseConfig({ businessNames: { words: ['manager', '', 7], allow: ['data', ' '] } }).businessNames).toEqual({
      words: ['manager'],
      allow: ['data'],
    });

    expect(parseConfig({ businessNames: { words: 'manager' } }).businessNames).toEqual({ words: undefined, allow: [] });

    expect(parseConfig({ sdk: { name: '@acme/{document}', access: 'public' } }).sdk).toEqual({
      name: '@acme/{document}',
    });

    expect(parseConfig({ sdk: {} }).sdk).toEqual({ name: '{project}-{document}-client' });
    expect(parseConfig({ sdk: true }).sdk).toBeUndefined();
  });
});

describe('the home-made copies of the standard interfaces', () => {
  it('names the kernel interface to use instead of each', () => {
    const names = parallelNames(parseConfig({}).standardInterfaces);

    expect(names.get('ILogger')).toBe('Logger');
    expect(names.get('AuditLog')).toBe('AuditEntry of @ddd-ts-kit/audit (AuditStamp for audit columns)');
    expect(names.has('Logger')).toBe(false);
  });

  it('follows the config: a name added, a default dropped, an entry that names nothing left out', () => {
    const { standardInterfaces } = parseConfig({
      standardInterfaces: { TenantInfo: 'TenantScoped', ILogger: false, Empty: '', Wrong: true, Count: 3 },
    });

    expect(standardInterfaces).toEqual({ TenantInfo: 'TenantScoped', ILogger: false });

    const names = parallelNames(standardInterfaces);

    expect(names.get('TenantInfo')).toBe('TenantScoped');
    expect(names.has('ILogger')).toBe(false);
    expect(names.has('Empty')).toBe(false);
    expect(parseConfig({ standardInterfaces: ['ILogger'] }).standardInterfaces).toEqual({});
  });
});
