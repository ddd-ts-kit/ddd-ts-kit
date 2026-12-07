import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { cli, tempDir, write } from './helpers';
import { git } from './support/git';
import { type ProbedProject, probedProject } from './support/probed-project';

/**
 * `affected --run` runs a script on the files on disk: the pre-push hook, and `verify:affected`
 * after a correction of a review not committed yet. Its selection counts what git has not
 * recorded; the selection a pipeline reads stays the difference between two commits.
 */
describe('ddd-ts-kit affected --run, on the files on disk', () => {
  let project: ProbedProject;

  beforeAll(() => {
    project = probedProject();
    project.commit('src/contexts/billing/domain/fee.ts', 'export const fee = 1;\n');
    git(project.root, 'branch', 'base');
  });

  it('counts a new file and a modified one not committed yet: the selection a pull request reads stays the commits', () => {
    const price = path.join(project.root, 'src/contexts/catalog/domain/price.ts');

    write(project.root, 'src/contexts/catalog/domain/price.ts', 'export const price = 1;\n');

    try {
      expect(project.probe(['--base', 'base'])).toMatchObject({ code: 0, run: { affected: 'catalog' } });
      expect(project.probe(['--base', 'base', '--head', 'HEAD'])).toMatchObject({ code: 0, run: undefined });

      expect(cli(project.root, 'affected', '--base', 'base').stdout).toBe(
        'Nothing that runs is affected: no file changed.',
      );

      fs.rmSync(price);
      write(project.root, 'src/contexts/billing/domain/fee.ts', 'export const fee = 2;\n');

      expect(project.probe(['--base', 'base'])).toMatchObject({ code: 0, run: { affected: 'billing,shipping' } });
    } finally {
      fs.rmSync(price, { force: true });
      write(project.root, 'src/contexts/billing/domain/fee.ts', 'export const fee = 1;\n');
    }
  });

  it('runs it on everything outside a repository, where git can tell neither the commits nor the changes on disk', () => {
    const copy = tempDir('affected-no-repository');

    fs.cpSync(project.root, copy, { recursive: true, filter: (source) => path.basename(source) !== '.git' });

    expect(project.probe(['--base', 'base'], copy)).toMatchObject({
      stdout: 'probe on everything (git cannot tell what changed since base).',
      run: { affected: '' },
    });
  });
});
