import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { cli, read, tempDir, write } from './helpers';
import { git } from './support/git';
import { installHooks } from './support/install-hooks';
import { installKit } from './support/install-kit';
import { jsonAt } from './support/json-at';
import { toEarlierKernel } from './support/to-earlier-kernel';

let root: string;

function changeManifest(change: (manifest: Record<string, Record<string, string>>) => void): void {
  const manifest: Record<string, Record<string, string>> = JSON.parse(read(root, 'package.json'));

  change(manifest);
  write(root, 'package.json', JSON.stringify(manifest, null, 2));
}

beforeEach(() => {
  root = path.join(tempDir('doctor'), 'shop');
  cli(root, 'init', '--context', 'billing:core', '--package-manager', 'npm');
  installKit(root);
  installHooks(root);
});

describe('doctor', () => {
  it('says that a project just initialised has what this version writes', () => {
    const result = cli(root, 'doctor', '--strict');

    expect(result.code).toBe(0);
    expect(result.stdout).toContain('The project has what ddd-ts-kit');
    expect(result.stdout).toContain('This checkout runs it: the Node it asks');
  });

  it('names a missing script, a package of the kit at another range and a missing permission, and how to take them', () => {
    changeManifest((manifest) => {
      delete manifest['scripts']?.['regenerate'];
      (manifest['dependencies'] ?? {})['@ddd-ts-kit/kernel'] = '^0.1.0';
    });

    write(root, '.claude/settings.json', JSON.stringify({ permissions: { allow: [] } }));

    const result = cli(root, 'doctor');

    expect(result.code).toBe(0);

    expect(result.stdout).toContain(
      '  script regenerate: missing (ddd-ts-kit depcruise-config --write && npm run docs:generate)',
    );

    expect(result.stdout).toContain('  package @ddd-ts-kit/kernel: other version (range ^');
    expect(result.stdout).toContain('  permission allow Bash(npx ddd-ts-kit verify-slice *): missing');
    expect(result.stdout).toContain('fix: `npx ddd-ts-kit init` adds what is missing');
    expect(result.stdout).toContain('fix: upgrade `ddd-ts-kit` and every `@ddd-ts-kit/*` package together');
    expect(cli(root, 'doctor', '--strict').code).toBe(1);
  });

  it('reports a script written otherwise without failing --strict on it, in JSON too', () => {
    changeManifest((manifest) => {
      (manifest['scripts'] ?? {})['regenerate'] = 'echo done';
    });

    const result = cli(root, 'doctor', '--strict', '--json');

    expect(result.code).toBe(0);

    expect(jsonAt(result.json(), 'findings')).toEqual([
      expect.objectContaining({ area: 'script', name: 'regenerate', problem: 'written otherwise', found: 'echo done' }),
    ]);
  });

  it('reads a package.json it cannot parse as one that declares nothing', () => {
    write(root, 'package.json', '{ "scripts": {');

    const result = cli(root, 'doctor', '--json');

    expect(result.code).toBe(0);

    expect(jsonAt(result.json(), 'findings')).toContainEqual(
      expect.objectContaining({ area: 'script', name: 'regenerate', problem: 'missing' }),
    );
  });
});

describe('doctor, on the entries of the kernel', () => {
  it('counts the files that take from the root a name it no longer exports, and gives the command, failing --strict', () => {
    toEarlierKernel(root);

    const rewritten = jsonAt(cli(root, 'kernel-entries', '--dry-run', '--json').json(), 'rewritten') as unknown[];
    const result = cli(root, 'doctor');

    expect(rewritten.length).toBeGreaterThan(1);

    expect(result.stdout).toContain(
      `  import @ddd-ts-kit/kernel: from the root (each name from the entry that exports it, the root exports the domain alone; yours: ${rewritten.length} files to rewrite)`,
    );

    expect(result.stdout).toContain(
      'fix: `npx ddd-ts-kit kernel-entries` takes each name from the entry that exports it',
    );

    expect(result.stdout).not.toContain('fix: `npx ddd-ts-kit init`');
    expect(cli(root, 'doctor', '--strict').code).toBe(1);
  });

  it('has nothing to say once the command ran', () => {
    toEarlierKernel(root);
    cli(root, 'kernel-entries');

    const result = cli(root, 'doctor', '--strict', '--json');

    expect(result.code).toBe(0);
    expect(jsonAt(result.json(), 'findings')).toEqual([]);
  });
});

describe('doctor --since, on the moves of the versions a project crossed', () => {
  it('has no move to say of a project this version wrote, and says what it does not look for', () => {
    const result = cli(root, 'doctor', '--since', '0.114.1', '--strict');

    expect(result.code).toBe(0);

    expect(result.stdout).toContain(
      'No move of the versions after 0.114.1 that doctor finds in the files of a project is left in this one: it looks for',
    );

    expect(result.stdout).toContain(
      'node_modules/ddd-ts-kit/CHANGELOG.md holds every `To move:` line of each version.',
    );

    expect(jsonAt(cli(root, 'doctor', '--since', 'v0.114.1', '--json').json(), 'since')).toBe('0.114.1');
  });

  it('names a move the project still waits for with its version, what to write and each place, failing --strict', () => {
    write(root, 'src/billing/test/unit/invoice.spec.ts', 'expect(invoice.pullEvents()).toEqual([]);\n');

    const result = cli(root, 'doctor', '--since', '0.114.1');

    expect(result.stdout).toContain('What the versions after 0.114.1 ask of this project, found in its files:');

    expect(result.stdout).toContain(
      '  move recorded-events: no longer compiles (0.115.0: `aggregate.pullEvents()` no longer compiles (`TS2339`): in a spec, `expect(recordedBy(aggregate)).toEqual([...])`',
    );

    expect(result.stdout).toContain('; yours: 1 place: src/billing/test/unit/invoice.spec.ts:1)');
    expect(result.stdout).toContain('`npm run typecheck` names each place that no longer compiles.');
    expect(result.stdout).toContain('The project has what ddd-ts-kit');
    expect(result.stdout).not.toContain('fix: `npx ddd-ts-kit init`');
    expect(cli(root, 'doctor', '--since', '0.114.1', '--strict').code).toBe(1);

    expect(jsonAt(cli(root, 'doctor', '--since', '0.114.1', '--json').json(), 'findings')).toEqual([
      expect.objectContaining({
        area: 'move',
        name: 'recorded-events',
        version: '0.115.0',
        places: ['src/billing/test/unit/invoice.spec.ts:1'],
      }),
    ]);
  });

  it('fails --strict on a move the compiler does not name', () => {
    write(root, 'vitest.config.ts', read(root, 'vitest.config.ts').replace('@ddd-ts-kit/testing/setup/vitest', ''));

    const result = cli(root, 'doctor', '--since', '0.114.1', '--strict');

    expect(result.code).toBe(1);
    expect(result.stdout).toContain('  move test-setup-files: left to do (0.115.0: add `setupFiles:');
    expect(result.stdout).toContain('; yours: 1 place: vitest.config.ts)');
  });

  it('looks for no move without --since, nor of the versions the project already passed', () => {
    write(root, 'src/billing/test/unit/invoice.spec.ts', 'expect(invoice.pullEvents()).toEqual([]);\n');

    expect(cli(root, 'doctor', '--strict').stdout).not.toContain('move');
    expect(cli(root, 'doctor', '--strict').code).toBe(0);
    expect(cli(root, 'doctor', '--since', '0.115.0', '--strict').code).toBe(0);
  });

  it('refuses a --since that is not a version', () => {
    const result = cli(root, 'doctor', '--since', 'last-month');

    expect(result.code).toBe(2);

    expect(result.stderr).toContain(
      '--since takes the version of the kit the project leaves, and "last-month" is not one.',
    );

    expect(result.stderr).toContain('`ddd-ts-kit doctor --since 0.114.1`');
  });
});

describe('doctor, on the review policy', () => {
  it('names a missing REVIEW.md, the file init writes once for the team, failing --strict', () => {
    fs.rmSync(path.join(root, 'REVIEW.md'));

    const result = cli(root, 'doctor');

    expect(result.stdout).toContain('  guidance REVIEW.md: missing (the file init writes)');
    expect(result.stdout).toContain('fix: `npx ddd-ts-kit init` adds what is missing');
    expect(cli(root, 'doctor', '--strict').code).toBe(1);

    cli(root, 'init');

    expect(cli(root, 'doctor', '--strict').code).toBe(0);
  });
});

describe('doctor, on the git hooks', () => {
  it('names a lefthook.yml without its lefthook line, and how to take it, failing --strict', () => {
    write(root, 'lefthook.yml', read(root, 'lefthook.yml').replace(/^lefthook: .*\n/m, ''));

    const result = cli(root, 'doctor');

    expect(result.stdout).toContain('  hook lefthook.yml lefthook: missing (lefthook: node_modules/.bin/lefthook)');

    expect(result.stdout).toContain(
      'fix: add the line `lefthook: node_modules/.bin/lefthook` at the top of lefthook.yml',
    );

    expect(result.stdout).toContain('`npx ddd-ts-kit init --force`');
    expect(result.stdout).not.toContain('fix: `npx ddd-ts-kit init` adds what is missing');
    expect(cli(root, 'doctor', '--strict').code).toBe(1);
  });

  it('names a lefthook.yml without the secrets job, and how to take it, failing --strict', () => {
    write(root, 'lefthook.yml', read(root, 'lefthook.yml').replace('    - name: secrets\n', '    - name: leaks\n'));

    const result = cli(root, 'doctor');

    expect(result.stdout).toContain(
      '  hook lefthook.yml secrets: missing (the pre-commit job `secrets`: gitleaks on the staged changes when it is installed, one line otherwise)',
    );

    expect(result.stdout).toContain('fix: add the `secrets` job to the pre-commit jobs of lefthook.yml');
    expect(cli(root, 'doctor', '--strict').code).toBe(1);
  });

  it('names a missing lefthook.yml', () => {
    fs.rmSync(path.join(root, 'lefthook.yml'));

    expect(cli(root, 'doctor').stdout).toContain('  hook lefthook.yml: missing (the file init writes)');
  });

  it('outside a git repository, says the hooks could not be read and that git init comes first, failing --strict', () => {
    fs.rmSync(path.join(root, '.git'), { recursive: true });

    const result = cli(root, 'doctor');

    expect(result.stdout).toContain(
      '  hook git repository: missing (no git repository here: the hooks could not be read; `git init` comes first)',
    );

    expect(result.stdout).toContain('fix: `git init`, then `npm run hooks:install` installs the hooks');
    expect(result.stdout).not.toContain('The project has what ddd-ts-kit');
    expect(cli(root, 'doctor', '--strict').code).toBe(1);
  });

  it('in a clone, says the pre-commit hook is not installed or not from lefthook, without failing --strict', () => {
    fs.rmSync(path.join(root, '.git', 'hooks', 'pre-commit'));

    const missing = cli(root, 'doctor', '--strict');

    expect(missing.code).toBe(0);
    expect(missing.stdout).toContain('  hook pre-commit: not installed (the hook lefthook installs)');
    expect(missing.stdout).toContain('fix: `npm run hooks:install` installs the hooks of lefthook.yml in this clone');

    write(root, '.git/hooks/pre-commit', '#!/bin/sh\nexit 0\n');

    expect(jsonAt(cli(root, 'doctor', '--json').json(), 'findings')).toEqual([
      expect.objectContaining({ area: 'hook', name: 'pre-commit', problem: 'written otherwise' }),
    ]);

    write(root, '.git/hooks/pre-commit', '#!/bin/sh\ncall_lefthook run "pre-commit" "$@"\n');

    expect(cli(root, 'doctor').stdout).toContain('The project has what ddd-ts-kit');
  });

  it('speaks the package manager of the project in the fix of the hooks', () => {
    const pnpm = path.join(tempDir('doctor-pnpm'), 'shop');

    cli(pnpm, 'init', '--context', 'billing:core', '--package-manager', 'pnpm');
    git(pnpm, 'init', '--quiet');

    expect(cli(pnpm, 'doctor').stdout).toContain('fix: `pnpm run hooks:install` installs the hooks');
  });

  it('speaks the package manager of the project in the fix of what the project lacks', () => {
    const pnpm = path.join(tempDir('doctor-pnpm'), 'shop');

    cli(pnpm, 'init', '--context', 'billing:core', '--package-manager', 'pnpm');

    const manifest: Record<string, Record<string, string>> = JSON.parse(read(pnpm, 'package.json'));

    delete manifest['scripts']?.['regenerate'];
    write(pnpm, 'package.json', JSON.stringify(manifest, null, 2));

    const { stdout } = cli(pnpm, 'doctor');

    expect(stdout).toContain('fix: `pnpm exec ddd-ts-kit init` adds what is missing');
    expect(stdout).not.toContain('npx ');
  });
});
