import { describe, expect, it } from 'vitest';
import { defineCommand } from '../src/commands/command';
import { cli, tempDir, write } from './helpers';

const SENTENCE = 'Next: `npx ddd-ts-kit story-check US5`, then `npm run verify`; package-lock.json is listed as it is.';

/** A directory holding a config that names its package manager, enough for a command to find its project. */
function projectOf(manager: 'npm' | 'pnpm'): string {
  const root = tempDir(`output-${manager}`);

  write(root, 'ddd-ts-kit.config.json', JSON.stringify({ contexts: {}, stack: { packageManager: manager } }));

  return root;
}

/** What a command that prints one sentence for npm, on both streams, is read saying. */
function printed(root: string, spec: { printsFiles?: true } = {}, ...argv: string[]): { out: string; err: string } {
  const said = { out: '', err: '' };

  const command = defineCommand({
    name: 'probe',
    options: { format: { type: 'string', values: ['text', 'env'] } },
    ...spec,
    run(_, io) {
      io.out(SENTENCE);
      io.err(SENTENCE);

      return 0;
    },
  });

  command([...argv, '--cwd', root], { out: (text) => (said.out = text), err: (text) => (said.err = text) });

  return said;
}

const IN_PNPM =
  'Next: `pnpm exec ddd-ts-kit story-check US5`, then `pnpm run verify`; package-lock.json is listed as it is.';

describe('what a command prints for a person', () => {
  it('names the commands of the package manager of the project, and the files as they are', () => {
    expect(printed(projectOf('pnpm'))).toEqual({ out: IN_PNPM, err: IN_PNPM });
    expect(printed(projectOf('pnpm'), {}, '--format', 'text').out).toBe(IN_PNPM);
  });

  it('stays as written on an npm project, and outside any project', () => {
    expect(printed(projectOf('npm'))).toEqual({ out: SENTENCE, err: SENTENCE });
    expect(printed(tempDir('output-no-project'))).toEqual({ out: SENTENCE, err: SENTENCE });
  });

  it('is left as it is for a program: under --json and under another --format', () => {
    expect(printed(projectOf('pnpm'), {}, '--json')).toEqual({ out: SENTENCE, err: IN_PNPM });
    expect(printed(projectOf('pnpm'), {}, '--format', 'env').out).toBe(SENTENCE);
  });

  it('is left as it is by a command that prints the text of a file', () => {
    expect(printed(projectOf('pnpm'), { printsFiles: true })).toEqual({ out: SENTENCE, err: SENTENCE });
  });
});

describe('the commands of the kit, on a pnpm project', () => {
  it('say pnpm exec in what they print as in the fix of a refusal', () => {
    const root = projectOf('pnpm');

    expect(cli(root, 'story').stderr).toContain('fix: Name it (`pnpm exec ddd-ts-kit story US5`)');

    expect(cli(root, 'status', '--workers').stdout).toContain(
      '`pnpm exec ddd-ts-kit worker-scope <context>` prepares one',
    );

    expect(cli(projectOf('npm'), 'status', '--workers').stdout).toContain('`npx ddd-ts-kit worker-scope <context>`');
  });

  it('say it in their help, which stays as written in JSON', () => {
    const root = projectOf('pnpm');

    expect(cli(projectOf('npm'), 'story', '--help').stdout).toContain('npm run verify');
    expect(cli(root, 'story', '--help').stdout).toContain('pnpm run verify');
    expect(cli(root, 'story', '--help').stdout).not.toMatch(/(?<!p)npm run verify/);

    expect(cli(root, 'story', '--help', '--json').stdout).toBe(
      cli(projectOf('npm'), 'story', '--help', '--json').stdout,
    );
  });

  it('print the file depcruise-config renders as it is written', () => {
    expect(cli(projectOf('pnpm'), 'depcruise-config').stdout).toBe(cli(projectOf('npm'), 'depcruise-config').stdout);
  });
});
