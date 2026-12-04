import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cli, exists, read, tempDir, walk, write } from './helpers';
import { commitAll } from './support/commit-all';
import { expectOk } from './support/expect-ok';
import { git } from './support/git';
import { initProject } from './support/init-project';
import { VERSION } from '../src/version';

const CONFIG = 'ddd-ts-kit.config.json';

describe('init --diff on a project that is already initialised', () => {
  it('shows no file and writes nothing while the project holds what this version writes', () => {
    const root = initProject('--context', 'billing:core');

    commitAll(root);

    const said = expectOk(cli(root, 'init', '--diff'));

    expect(filesIn(said.stdout)).toEqual([]);

    expect(said.stdout).toMatch(
      /^init --force would change no file: the \d+ it writes hold its text already\. Nothing was written\.$/m,
    );

    expect(git(root, 'status', '--porcelain')).toBe('');
  });

  it('shows the file edited by hand and the one deleted, those two only, as a diff git applies to reach what --force writes', () => {
    const root = initProject('--context', 'billing:core');

    write(root, 'biome.json', read(root, 'biome.json').replace('"lineWidth": 120', '"lineWidth": 100'));
    fs.rmSync(path.join(root, 'lefthook.yml'));

    const diff = expectDiffIsWhatForceWrites(root);

    expect(filesIn(diff)).toEqual(['biome.json', 'lefthook.yml']);
    expect(changedLines(diff, 'biome.json')).toEqual(['-    "lineWidth": 100,', '+    "lineWidth": 120,']);
    expect(diff).toContain('--- a/biome.json\n+++ b/biome.json\n@@ -');

    expect(diff).toContain(
      'diff --git a/lefthook.yml b/lefthook.yml\nnew file mode 100644\n--- /dev/null\n+++ b/lefthook.yml\n@@ -0,0 +1,',
    );

    expect(diff).toMatch(
      /^init --force would change 1 file\(s\), create 1 and leave \d+ as they are\. Nothing was written\.$/m,
    );
  });

  it('is the same reading with --force, with --dry-run and with both', () => {
    const root = initProject();

    write(root, 'biome.json', read(root, 'biome.json').replace('"lineWidth": 120', '"lineWidth": 100'));
    commitAll(root);

    const alone = expectOk(cli(root, 'init', '--diff')).stdout;

    expect(filesIn(alone)).toEqual(['biome.json']);

    for (const more of [['--force'], ['--dry-run'], ['--force', '--dry-run']]) {
      expect(expectOk(cli(root, 'init', '--diff', ...more)).stdout, more.join(' ')).toBe(alone);
    }

    expect(git(root, 'status', '--porcelain')).toBe('');
  });
});

describe('init --diff and what --force merges, keeps or refuses', () => {
  it('shows what --force does to the files it merges, never their template: package.json, the ignore file, the config', () => {
    const root = initProject('--context', 'billing:core');
    const manifest = JSON.parse(read(root, 'package.json')) as { scripts: Record<string, string> };
    const { typecheck, ...scripts } = manifest.scripts;

    write(
      root,
      'package.json',
      `${JSON.stringify({ ...manifest, scripts: { ...scripts, mine: 'echo mine' } }, null, 2)}\n`,
    );

    write(root, '.gitignore', `${read(root, '.gitignore').replace('/coverage/\n', '')}my-notes/\n`);
    write(root, CONFIG, read(root, CONFIG).replace(/\n}\n$/, ',\n  "team": "payments"\n}\n'));
    write(root, 'README.md', `${read(root, 'README.md')}\nA line of the team.\n`);

    const diff = expectDiffIsWhatForceWrites(root, '--logger', 'pino');

    // The script of the team stays, the one of the kit comes back; the dependency of the logger joins.
    expect(changedLines(diff, 'package.json')).toEqual(
      expect.arrayContaining([
        `+    "typecheck": ${JSON.stringify(typecheck)}`,
        expect.stringContaining('+    "@ddd-ts-kit/pino"'),
      ]),
    );

    expect(changedLines(diff, 'package.json').filter((line) => line.includes('"mine"'))).toEqual([
      '-    "mine": "echo mine"',
      '+    "mine": "echo mine",',
    ]);

    // The line of the kit the file lacks, first, and no line of the team taken out.
    expect(changedLines(diff, '.gitignore')).toEqual([
      '+# Lines of ddd-ts-kit init: the lines of the team, below, have the last word.',
      '+/coverage/',
    ]);

    // The choice the flag names, and the key of the team left where it is.
    expect(changedLines(diff, CONFIG)).toEqual(['-    "logger": "stdout",', '+    "logger": "pino",']);

    // A file of the team is in no diff: --force leaves it, and the note says so.
    expect(filesIn(diff)).not.toContain('README.md');

    expect(diff).toMatch(
      /note: \d+ file\(s\) are yours since the first init and --force leaves them as they are, so no diff shows them: .*README\.md.*src\/main\.ts/,
    );
  });

  it('reads a file that differs from the last commit, where --force refuses to replace it, in a repository or outside one', () => {
    const root = initProject();

    write(root, 'biome.json', read(root, 'biome.json').replace('"lineWidth": 120', '"lineWidth": 100'));

    expect(cli(root, 'init', '--force').stderr).toContain('outside a git repository');
    expect(filesIn(expectOk(cli(root, 'init', '--diff')).stdout)).toEqual(['biome.json']);

    commitAll(root);
    write(root, 'biome.json', read(root, 'biome.json').replace('"lineWidth": 100', '"lineWidth": 80'));

    expect(cli(root, 'init', '--force').stderr).toContain('differ from the last commit');

    const said = expectOk(cli(root, 'init', '--diff'));

    expect(changedLines(said.stdout, 'biome.json')).toEqual(['-    "lineWidth": 80,', '+    "lineWidth": 120,']);
    expect(git(root, 'status', '--porcelain')).toBe(' M biome.json\n');
  });
});

describe('init --diff --json, and the refusals', () => {
  it('gives the same facts as data under --json: each file with its status and its hunks, the count of the others, the lists that hold something', () => {
    const root = initProject();

    write(root, 'biome.json', read(root, 'biome.json').replace('"lineWidth": 120', '"lineWidth": 100'));
    fs.rmSync(path.join(root, 'src/shared-kernel/.gitkeep'));
    commitAll(root);

    const said = expectOk(cli(root, 'init', '--diff', '--json'));

    const { files, unchanged, kept, notes, ...rest } = said.json() as {
      files: { file: string; status: string; hunks: { lines: string[] }[] }[];
      unchanged: number;
      kept: string[];
      notes: string[];
    };

    expect(rest).toEqual({ dryRun: true });
    expect(unchanged).toBeGreaterThan(50);
    expect(kept).toEqual(expect.arrayContaining(['README.md', 'src/main.ts']));
    expect(notes.join('\n')).toContain('are yours since the first init');

    expect(files).toEqual([
      {
        file: 'biome.json',
        status: 'changed',
        hunks: [
          {
            oldStart: expect.any(Number) as number,
            oldCount: 7,
            newStart: expect.any(Number) as number,
            newCount: 7,
            lines: expect.arrayContaining(['-    "lineWidth": 100,', '+    "lineWidth": 120,']) as string[],
          },
        ],
      },
      { file: 'src/shared-kernel/.gitkeep', status: 'created', hunks: [] },
    ]);

    expect(git(root, 'status', '--porcelain')).toBe('');
  });

  it('refuses what --force refuses of the flags, and an argument', () => {
    const root = initProject();
    const before = treeOf(root);

    const refused = cli(root, 'init', '--diff', '--http', 'nest');

    expect(refused.code).toBe(2);
    expect(refused.stderr).toContain('--http nest cannot be combined with --di tsyringe.');
    expect(refused.stdout).toBe('');

    expect(cli(root, 'init', '--diff', 'elsewhere').stderr).toContain('Unexpected argument "elsewhere".');
    expect(treeOf(root)).toEqual(before);
  });
});

describe('init --diff where no project is initialised yet', () => {
  it('shows every file as created, against /dev/null, and creates neither a file nor the directory', () => {
    const root = path.join(tempDir('init-diff-new'), 'not-there-yet');
    const diff = expectOk(cli(root, 'init', '--diff', '--context', 'billing:core')).stdout;

    expect(fs.existsSync(root)).toBe(false);

    expect(filesIn(diff)).toEqual(
      expect.arrayContaining([CONFIG, 'package.json', 'src/main.ts', 'src/shared-kernel/.gitkeep']),
    );

    expect(diff).toContain(
      'diff --git a/src/shared-kernel/.gitkeep b/src/shared-kernel/.gitkeep\nnew file mode 100644\ndiff --git',
    );

    expect(diff).toMatch(
      new RegExp(
        `^init --force would change 0 file\\(s\\), create ${filesIn(diff).length} and leave 0 as they are\\.`,
        'm',
      ),
    );

    // Applied in an empty repository, the diff is the project `init` writes there.
    fs.mkdirSync(root);
    git(root, 'init', '--quiet', '--initial-branch', 'main');
    fs.writeFileSync(path.join(root, '..', 'init.diff'), `${diff}\n`);
    git(root, 'apply', '../init.diff');

    const applied = treeOf(root);

    fs.rmSync(root, { recursive: true });
    fs.mkdirSync(root);
    expectOk(cli(root, 'init', '--context', 'billing:core'));
    expect(applied).toEqual(treeOf(root));
  });

  it('shows the files of an existing project as --force would merge and replace them, and says what init alone keeps', () => {
    const root = tempDir('init-diff-existing');

    write(root, 'package.json', `${JSON.stringify({ name: 'shop', scripts: { start: 'node .' } }, null, 2)}\n`);
    write(root, 'tsconfig.json', '{}\n');

    const diff = expectOk(cli(root, 'init', '--diff')).stdout;

    // As --force merges it: the scripts of the kit win, which `init` alone would not write over, and the note says so.
    expect(changedLines(diff, 'package.json').slice(0, 3)).toEqual([
      '-    "start": "node ."',
      '-  }',
      '+    "start": "node dist/src/main.js",',
    ]);

    expect(diff).toContain(
      'note: No project is initialised here yet: the diff is what `init --force` would write. `init` without --force creates the same files and keeps each one that exists, the values of your package.json included: `init --dry-run` lists them.',
    );

    expect(changedLines(diff, 'tsconfig.json')[0]).toBe('-{}');
    expect(exists(root, CONFIG)).toBe(false);
    expect(walk(root)).toEqual(['package.json', 'tsconfig.json']);
  });
});

describe('init --diff where a file cannot be written', () => {
  it.skipIf(process.getuid?.() === 0)(
    'leaves it out of the diff, names it with the command that writes for real, and exits 3 as the dry run does',
    () => {
      const root = initProject();

      write(root, '.claude/settings.json', '{}\n');
      commitAll(root);
      fs.chmodSync(path.join(root, '.claude/settings.json'), 0o444);
      fs.chmodSync(path.join(root, '.claude'), 0o555);

      try {
        const said = cli(root, 'init', '--diff', '--logger', 'pino');

        expect(said.code).toBe(3);
        expect(filesIn(said.stdout)).not.toContain('.claude/settings.json');
        expect(filesIn(said.stdout)).toContain(CONFIG);

        expect(said.stdout).toContain(
          `the owner runs it from a terminal outside the sandbox: \`npx ddd-ts-kit@${VERSION} init --force --logger pino --cwd ${root}\`.`,
        );
      } finally {
        fs.chmodSync(path.join(root, '.claude'), 0o755);
      }
    },
  );
});

/** Every file of the project outside the repository of git, with its bytes. */
function treeOf(root: string): Record<string, string> {
  const files = walk(root).filter((file) => !file.startsWith('.git/'));

  return Object.fromEntries(files.map((file) => [file, fs.readFileSync(path.join(root, file), 'latin1')]));
}

/** The files a printed diff names, in its order. */
function filesIn(diff: string): string[] {
  return [...diff.matchAll(/^diff --git a\/(\S+) b\/\S+$/gm)].flatMap(([, file]) => file ?? []);
}

/** The lines the diff adds to and takes out of one file. */
function changedLines(diff: string, file: string): string[] {
  const from = diff.indexOf(`diff --git a/${file} b/${file}\n`);
  const next = diff.indexOf('\ndiff --git ', from + 1);
  const own = diff.slice(from, next === -1 ? diff.indexOf('\n\ninit --force would', from) : next);

  return own.split('\n').filter((line) => /^[+-](?![+-]{2} )/.test(line));
}

/**
 * The proof of the diff: applied by git to the committed project, it gives the tree `init --force`
 * gives with the same flags, and reading it wrote nothing.
 */
function expectDiffIsWhatForceWrites(root: string, ...flags: string[]): string {
  commitAll(root);

  const before = treeOf(root);
  const diff = expectOk(cli(root, 'init', '--diff', ...flags)).stdout;

  expect(treeOf(root)).toEqual(before);
  expect(git(root, 'status', '--porcelain')).toBe('');

  const patch = path.join(tempDir('init-diff-patch'), 'init.diff');

  fs.writeFileSync(patch, `${diff}\n`);
  git(root, 'apply', patch);

  const applied = treeOf(root);

  git(root, 'reset', '--quiet', '--hard');
  git(root, 'clean', '--quiet', '-fd');
  expect(treeOf(root)).toEqual(before);
  expectOk(cli(root, 'init', '--force', ...flags));
  expect(applied).toEqual(treeOf(root));

  return diff;
}
