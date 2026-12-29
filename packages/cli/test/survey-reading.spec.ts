import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cli, write } from './helpers';
import { CLASS, CLOCK, leaksOf, NOTHING, projectOf, unjudgedIn } from './support/survey-fixtures';

const CLOCKED = ['src/a.service.ts:1 purity/no-system-clock'];

/** A project whose module `a` imports the model of `b` under a name of its own. */
function importing(specifier: string, files: Readonly<Record<string, string>>): string {
  return projectOf({
    'src/modules/a/a.service.ts': `import '${specifier}';\n`,
    'src/modules/b/domain/b.ts': CLASS,
    ...files,
  });
}

function git(cwd: string, ...args: string[]): void {
  spawnSync('git', args, { cwd });
}

describe('survey, the files it reads', () => {
  it('leaves out the specs, their helpers, the declarations and what a tool wrote', () => {
    const root = projectOf({
      'src/a.service.ts': CLOCK,
      'src/a.service.spec.ts': CLOCK,
      'src/types.d.ts': CLOCK,
      'test/b.service.ts': CLOCK,
      'dist/c.service.ts': CLOCK,
      '.cache/d.service.ts': CLOCK,
      'src/readme.md': 'text',
    });

    expect(leaksOf(root)).toEqual(CLOCKED);
  });

  it('reads a module whatever its name, that of a folder it leaves out elsewhere included', () => {
    const root = projectOf({
      'src/modules/coverage/domain/a.ts': CLOCK,
      'src/modules/tests/domain/b.ts': CLOCK,
      'coverage/c.service.ts': CLOCK,
    });

    expect(leaksOf(root)).toHaveLength(2);
  });

  it('reads what git sees, and neither an ignored file nor what a link leads to outside', () => {
    const outside = projectOf({ 'secret.service.ts': CLOCK });
    const root = projectOf({ '.gitignore': 'ignored/\n', 'ignored/a.service.ts': CLOCK, 'src/a.service.ts': CLOCK });

    fs.symlinkSync(path.join(outside, 'secret.service.ts'), path.join(root, 'src/linked.service.ts'));

    expect(leaksOf(root)).toHaveLength(2);

    git(root, 'init', '-q');

    expect(leaksOf(root)).toEqual(CLOCKED);

    write(root, 'moved/secret.service.ts', CLOCK);
    git(root, 'add', '-A');
    fs.rmSync(path.join(root, 'moved'), { recursive: true });
    fs.symlinkSync(outside, path.join(root, 'moved'));

    expect(leaksOf(root)).toEqual(CLOCKED);
  });
});

describe('survey, what it says it did not read', () => {
  const locked: string[] = [];

  afterEach(() => {
    for (const at of locked.splice(0)) {
      fs.chmodSync(at, 0o700);
    }
  });

  function lock(root: string, entry: string): void {
    fs.chmodSync(path.join(root, entry), 0);
    locked.push(path.join(root, entry));
  }

  it('counts the files with JSX, and refuses a project that holds nothing else', () => {
    const root = projectOf({ 'src/A.tsx': NOTHING, 'src/B.tsx': NOTHING });

    expect(cli(root, 'survey').stderr).toContain('. holds no .ts source to read, and files with JSX are not read.');

    write(root, 'src/a.ts', NOTHING);

    expect(unjudgedIn(root)).toContain('2 .tsx files: files with JSX are not read');
  });

  it('names a git repository inside the one it reads', () => {
    const root = projectOf({ 'api/src/a.service.ts': CLOCK });

    git(root, 'init', '-q');
    git(path.join(root, 'api'), 'init', '-q');

    expect(cli(root, 'survey').stderr).toContain('to survey apart: ddd-ts-kit survey api.');

    write(root, 'src/a.service.ts', CLOCK);

    expect(leaksOf(root)).toEqual(CLOCKED);
    expect(unjudgedIn(root)).toContain('1 nested git repository, to survey apart: api');
  });

  // Root opens everything: there is nothing to refuse.
  it.skipIf(process.getuid?.() === 0)('names what the system refuses to open, and reads the rest', () => {
    const root = projectOf({ 'src/a.service.ts': CLOCK, 'src/b.service.ts': CLOCK, 'private/c.ts': NOTHING });

    lock(root, 'src/b.service.ts');
    lock(root, 'private');

    expect(leaksOf(root)).toEqual(CLOCKED);
    expect(unjudgedIn(root)).toContain('2 paths that cannot be opened: private, src/b.service.ts');
  });
});

describe('survey, the names a project gives its files', () => {
  const FOUND = ['src/modules/a/a.service.ts:1 context/published-language-only'];

  it.each<[string, string, Record<string, string>]>([
    [
      'paths, with comments and a trailing comma',
      '@m/b/domain/b',
      { 'tsconfig.json': '{ /* c */ "compilerOptions": { "paths": { "@m/*": ["./src/modules/*"], "odd": 1 } }, }' },
    ],
    [
      'paths from a baseUrl, after a byte order mark',
      '@m/b/domain/b',
      { 'tsconfig.json': '﻿{ "compilerOptions": { "baseUrl": "src", "paths": { "@m/*": ["modules/*"] } } }' },
    ],
    [
      'a whole name',
      'b',
      { 'tsconfig.json': '{ "compilerOptions": { "paths": { "b": ["./src/modules/b/domain/b.ts"] } } }' },
    ],
    ['a baseUrl', 'src/modules/b/domain/b.js', { 'tsconfig.json': '{ "compilerOptions": { "baseUrl": "." } }' }],
    [
      'a file it extends',
      '@m/b/domain/b',
      {
        'tsconfig.json': '{ "extends": ["@tsconfig/node24", "./config/paths"] }',
        'config/paths.json': '{ "compilerOptions": { "paths": { "@m/*": ["../src/modules/*"] } } }',
      },
    ],
    [
      'the imports of package.json',
      '#m/b/domain/b.js',
      { 'package.json': '{ "imports": { "#m/*": "./src/modules/*" } }' },
    ],
  ])('follows %s', (_, specifier, files) => {
    expect(leaksOf(importing(specifier, files))).toEqual(FOUND);
  });

  it('ends on tsconfig files that extend each other', () => {
    const root = importing('@m/b', {
      'tsconfig.json': '{ "extends": "./other.json" }',
      'other.json': '{ "extends": "./tsconfig" }',
    });

    expect(cli(root, 'survey').code).toBe(0);
  });

  it('keeps the aliases of an application to its own files', () => {
    const paths = (target: string): string => `{ "compilerOptions": { "paths": { "@m/*": ["${target}/*"] } } }`;

    const root = importing('@m/domain/b', {
      'tsconfig.json': paths('./src/modules/b'),
      'apps/web/tsconfig.json': paths('./src'),
      'apps/web/src/domain/b.ts': NOTHING,
    });

    expect(leaksOf(root)).toEqual(FOUND);
  });

  it('reads the aliases declared above the directory it surveys, up to the top of the repository', () => {
    const root = projectOf({
      'tsconfig.base.json': '{ "compilerOptions": { "paths": { "@api/*": ["./apps/api/src/*"] } } }',
      'apps/api/src/modules/a/a.ts': "import '@api/modules/b/domain/b';\n",
      'apps/api/src/modules/b/domain/b.ts': CLASS,
    });

    git(root, 'init', '-q');

    expect(leaksOf(root, 'apps/api')).toEqual(['src/modules/a/a.ts:1 context/published-language-only']);
  });

  it('says which imports lead to no file it read, and none of a package the project installs', () => {
    const imports = ['@/b', '@acme/b', 'unlisted', 'zod', 'koa', 'node:fs', 'path', './data.json', 'bun:test'];

    const files = {
      'src/modules/a/domain/a.ts': imports.map((name) => `import '${name}';\n`).join(''),
      'src/modules/b/domain/b.ts': NOTHING,
    };

    expect(unjudgedIn(projectOf(files))).toBe(
      '5 imports that no file read here nor any package.json explains: @/b (src/modules/a/domain/a.ts:1), @acme/b (src/modules/a/domain/a.ts:2), unlisted (src/modules/a/domain/a.ts:3) and 2 more',
    );

    const manifests = {
      'package.json':
        '{ "name": "root", "dependencies": { "zod": "4", "@acme/b": "*" }, "devDependencies": { "@types/koa": "3" } }',
      'packages/b/package.json': '{ "name": "@acme/b" }',
      'packages/b/src/index.ts': NOTHING,
    };

    expect(unjudgedIn(projectOf({ ...files, ...manifests }))).toBe(
      '3 imports that no file read here nor any package.json explains: @/b (src/modules/a/domain/a.ts:1), @acme/b (src/modules/a/domain/a.ts:2), unlisted (src/modules/a/domain/a.ts:3)',
    );
  });

  it('names the modules without business code it knows, and a folder given that holds fewer than two', () => {
    const modules = Object.fromEntries(['b', 'c', 'd', 'e'].map((name) => [`src/modules/${name}/logic/x.ts`, CLOCK]));
    const root = projectOf({ 'src/modules/a/domain/a.ts': NOTHING, ...modules });

    expect(unjudgedIn(root)).toBe(
      'the purity of 4 modules without a domain, a use case nor a *.service.ts: src/modules/b, src/modules/c, src/modules/d and 1 more',
    );

    expect(unjudgedIn(root, '--modules', 'src')).toContain('the boundaries between modules: src holds fewer than two');
  });
});
