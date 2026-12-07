import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { cli, tempDir, write } from './helpers';
import { git } from './support/git';
import { type ProbedProject, probedProject } from './support/probed-project';

/**
 * `affected` reads the commits since the base: what a pull request and a push send. `--uncommitted`
 * adds what git has not recorded yet, for a run on the files on disk: `verify:affected` after a
 * correction of a review not committed yet.
 */
describe('ddd-ts-kit affected --uncommitted, on the files on disk', () => {
  let project: ProbedProject;
  const price = (): string => path.join(project.root, 'src/contexts/catalog/domain/price.ts');

  beforeAll(() => {
    project = probedProject();
    project.commit('src/contexts/billing/domain/fee.ts', 'export const fee = 1;\n');
    git(project.root, 'branch', 'base');
  });

  it('reads the commits only by default, whatever the files on disk hold: a push sends nothing else', () => {
    write(project.root, 'src/contexts/catalog/domain/price.ts', 'export const price = 1;\n');
    write(project.root, 'src/contexts/billing/domain/fee.ts', 'export const fee = 2;\n');

    try {
      expect(project.probe(['--base', 'base'])).toMatchObject({ code: 0, run: undefined });

      expect(cli(project.root, 'affected', '--base', 'base').stdout).toBe(
        'Nothing that runs is affected: no file changed.',
      );
    } finally {
      fs.rmSync(price(), { force: true });
      write(project.root, 'src/contexts/billing/domain/fee.ts', 'export const fee = 1;\n');
    }
  });

  it('counts a new file and a modified one not committed yet with --uncommitted, for a run as for a reader', () => {
    write(project.root, 'src/contexts/catalog/domain/price.ts', 'export const price = 1;\n');

    try {
      expect(project.probe(['--base', 'base', '--uncommitted'])).toMatchObject({
        code: 0,
        run: { affected: 'catalog' },
      });

      expect(cli(project.root, 'affected', '--base', 'base', '--uncommitted', '--format', 'github').stdout).toContain(
        'contexts=catalog',
      );

      fs.rmSync(price());
      write(project.root, 'src/contexts/billing/domain/fee.ts', 'export const fee = 2;\n');

      expect(project.probe(['--base', 'base', '--uncommitted'])).toMatchObject({
        code: 0,
        run: { affected: 'billing,shipping' },
      });
    } finally {
      fs.rmSync(price(), { force: true });
      write(project.root, 'src/contexts/billing/domain/fee.ts', 'export const fee = 1;\n');
    }
  });

  it('refuses --uncommitted beside --head: the changes on disk sit on the checked-out commit, no other', () => {
    const refused = cli(project.root, 'affected', '--base', 'base', '--head', 'base', '--uncommitted');

    expect(refused.code).toBe(2);

    expect(refused.stderr).toContain(
      'error: --uncommitted counts the changes on disk, which sit on HEAD, not on base.',
    );

    expect(refused.stderr).toContain('fix: Drop --head, or drop --uncommitted to compare two commits.');
  });

  it('runs on everything outside a repository, where git can tell neither the commits nor the changes on disk', () => {
    const copy = tempDir('affected-no-repository');

    fs.cpSync(project.root, copy, { recursive: true, filter: (source) => path.basename(source) !== '.git' });

    expect(project.probe(['--base', 'base', '--uncommitted'], copy)).toMatchObject({
      stdout: 'probe on everything (git cannot tell what changed since base).',
      run: { affected: '' },
    });
  });
});
