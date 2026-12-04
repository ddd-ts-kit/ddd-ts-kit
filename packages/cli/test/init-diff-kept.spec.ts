import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cli, read, tempDir, walk, write } from './helpers';
import { commitAll } from './support/commit-all';
import { expectOk } from './support/expect-ok';
import { git } from './support/git';
import { initProject } from './support/init-project';

const WORKFLOW = '.github/workflows/copilot-setup-steps.yml';

const HEADING =
  '# Yours since the first init: --force leaves the files below and nothing writes them. Each diff is what a project generated today holds in the file, to take by hand.';

describe('init --diff --kept on a project that is already initialised', () => {
  it('shows a file of the team edited by hand under its own heading, that hunk alone, and nothing in what --force would do', () => {
    const root = initProject('--context', 'billing:core');

    write(root, WORKFLOW, read(root, WORKFLOW).replace('runs-on: ubuntu-26.04', 'runs-on: ubuntu-24.04'));
    commitAll(root);

    const before = treeOf(root);
    const said = expectOk(cli(root, 'init', '--diff', '--kept')).stdout;
    const { forced, kept } = sectionsOf(said);

    expect(treeOf(root)).toEqual(before);
    expect(git(root, 'status', '--porcelain')).toBe('');
    expect(filesIn(forced)).toEqual([]);
    expect(forced).toContain('init --force would change no file');
    expect(filesIn(kept)).toEqual([WORKFLOW]);
    expect(changedLines(kept)).toEqual(['-    runs-on: ubuntu-24.04', '+    runs-on: ubuntu-26.04']);

    expect(kept).toContain(
      '1 of your 7 file(s) differ from what a project generated today holds. Nothing was written.',
    );

    // The lists the project fills are compared with nothing, and said.
    expect(said).toContain(
      'note: Not compared: migrations/meta/_journal.json, test/support/test-database-kept.ts. init writes them empty and the project fills them: what a new project holds in them says nothing of this one.',
    );
  });

  it('gives, applied alone by git, each file of the team as a project generated today holds it', () => {
    const flags = ['--context', 'billing:core', '--logger', 'pino'];
    const root = shopIn(tempDir('init-diff-kept'), flags);
    const today = shopIn(tempDir('init-diff-today'), flags);

    write(root, WORKFLOW, read(root, WORKFLOW).replace('runs-on: ubuntu-26.04', 'runs-on: ubuntu-24.04'));
    write(root, 'README.md', `${read(root, 'README.md')}\nA line of the team.\n`);
    write(root, 'src/main.ts', read(root, 'src/main.ts').replace(/^import .*\n/m, ''));
    commitAll(root);

    const { kept } = sectionsOf(expectOk(cli(root, 'init', '--diff', '--kept')).stdout);
    const patch = path.join(tempDir('init-diff-kept-patch'), 'kept.diff');

    expect(filesIn(kept)).toEqual([WORKFLOW, 'README.md', 'src/main.ts']);
    fs.writeFileSync(patch, `${kept}\n`);
    git(root, 'apply', patch);

    expect(git(root, 'status', '--porcelain')).toBe(` M ${WORKFLOW}\n M README.md\n M src/main.ts\n`);
    expect(treeOf(root)).toEqual(treeOf(today));
  });

  it('leaves the Dockerfile to the first section: --force rewrites it, so it is no file of the team', () => {
    const root = initProject();

    write(root, 'Dockerfile', read(root, 'Dockerfile').replaceAll('node:26-slim', 'node:24-slim'));
    commitAll(root);

    const { forced, kept } = sectionsOf(expectOk(cli(root, 'init', '--diff', '--kept')).stdout);

    expect(filesIn(forced)).toEqual(['Dockerfile']);
    expect(changedLines(forced)).toContain('+FROM node:26-slim AS build');
    expect(filesIn(kept)).toEqual([]);
    expect(kept).toContain('0 of your 7 file(s) differ');
  });
});

describe('init --diff, --kept and what they say of each other', () => {
  it('names --kept in the note of --diff alone, which keeps its output otherwise', () => {
    const root = initProject();

    write(root, WORKFLOW, read(root, WORKFLOW).replace('runs-on: ubuntu-26.04', 'runs-on: ubuntu-24.04'));
    commitAll(root);

    const alone = expectOk(cli(root, 'init', '--diff')).stdout;

    expect(alone).not.toContain(HEADING);
    expect(filesIn(alone)).toEqual([]);

    expect(alone).toMatch(
      /note: 9 file\(s\) are yours since the first init and --force leaves them as they are, so no diff shows them: .*README\.md.*\. `init --diff --kept` adds what this version writes in them, to take by hand\.$/m,
    );
  });

  it('gives the files of the team as data under keys of their own with --json', () => {
    const root = initProject();

    write(root, WORKFLOW, read(root, WORKFLOW).replace('runs-on: ubuntu-26.04', 'runs-on: ubuntu-24.04'));
    commitAll(root);

    const { files, keptFiles, keptUnchanged } = expectOk(cli(root, 'init', '--diff', '--kept', '--json')).json() as {
      files: unknown[];
      keptFiles: { file: string; status: string; hunks: { lines: string[] }[] }[];
      keptUnchanged: number;
    };

    expect(files).toEqual([]);
    expect(keptUnchanged).toBe(6);
    expect(keptFiles.map(({ file, status }) => ({ file, status }))).toEqual([{ file: WORKFLOW, status: 'changed' }]);

    expect(keptFiles[0]?.hunks[0]?.lines).toEqual(
      expect.arrayContaining(['-    runs-on: ubuntu-24.04', '+    runs-on: ubuntu-26.04']),
    );

    expect(Object.keys(Object(expectOk(cli(root, 'init', '--diff', '--json')).json()))).not.toContain('keptFiles');
  });

  it('refuses --kept without --diff, and writes nothing', () => {
    const root = initProject();
    const before = treeOf(root);
    const refused = cli(root, 'init', '--kept');

    expect(refused.code).toBe(2);

    expect(refused.stderr).toContain(
      '--kept reads the files of the team beside what this version writes in them: it goes with --diff.',
    );

    expect(refused.stderr).toContain('Run `ddd-ts-kit init --diff --kept`.');
    expect(treeOf(root)).toEqual(before);
  });
});

/** A project named after its folder, `shop`, wherever it is: two of them hold the same files. */
function shopIn(directory: string, flags: readonly string[]): string {
  const root = path.join(directory, 'shop');

  expectOk(cli(root, 'init', ...flags));

  return root;
}

/** Every file of the project outside the repository of git, with its bytes. */
function treeOf(root: string): Record<string, string> {
  const files = walk(root).filter((file) => !file.startsWith('.git/'));

  return Object.fromEntries(files.map((file) => [file, fs.readFileSync(path.join(root, file), 'latin1')]));
}

/** What the command printed for `--force`, and what it printed under the heading of the files of the team, its notes left out. */
function sectionsOf(printed: string): { forced: string; kept: string } {
  const [forced = '', rest = ''] = printed.split(`\n${HEADING}\n`);

  return { forced, kept: rest.split('\n\nnote: ')[0] ?? '' };
}

function filesIn(diff: string): string[] {
  return [...diff.matchAll(/^diff --git a\/(\S+) b\/\S+$/gm)].flatMap(([, file]) => file ?? []);
}

function changedLines(diff: string): string[] {
  return diff.split('\n').filter((line) => /^[+-](?![+-]{2} )/.test(line));
}
