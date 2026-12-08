import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMMAND_INDEX } from '../src/command-index/command-index';
import type { Io } from '../src/commands/io';
import { run } from '../src/run';
import { runOnDemand } from '../src/run-on-demand';
import { VERSION } from '../src/version';
import { tempDir } from './helpers';

const SOURCES = path.resolve(import.meta.dirname, '../src');

/** What a run printed and answered. */
interface Answered {
  readonly code: number;
  readonly stdout: string;
  readonly stderr: string;
}

describe('the executable, which loads the one command its line names', () => {
  const cwd = tempDir('run-on-demand');

  it.each([
    [['--version']],
    [['-v']],
    [[]],
    [['--help']],
    [['help']],
    [['--help', '--json']],
    [['nothing-of-the-kind']],
    [['nothing-of-the-kind', '--json']],
    [['nothing-of-the-kind', '--help']],
    [['rules']],
    [['explain', 'layer/domain-purity', '--json']],
    [['describe', '--help']],
    [['help', 'worker-scope']],
    [['check', '--help', '--json']],
    [['g', 'vo', '--help']],
    [['generate', '--help', '--json']],
    [['status', '--bogus']],
    [['status', '--bogus', '--json']],
    [['g', 'vo', 'billing', 'Money', '--modul']],
    [['describe', 'billing']],
  ])('answers %j as the CLI with every command loaded does', async (argv) => {
    const line = [...argv, '--cwd', cwd];

    expect(await onDemand(line)).toEqual(loaded(line));
  });

  it('answers the version and the index of the commands', async () => {
    expect(await onDemand(['--version'])).toEqual({ code: 0, stdout: VERSION, stderr: '' });
    expect((await onDemand([])).stdout).toContain('\nStart a project\n  init ');
  });

  it('refuses on Windows a command that runs a script, before it does any work', async () => {
    const line = ['verify-slice', 'billing', '--since', 'main', '--cwd', cwd];

    expect((await onDemand(line, 'win32')).stderr).toContain('WSL 2');
    expect(await onDemand(line, 'win32')).toEqual(loaded(line, 'win32'));
  });

  it('says a fault of the kit as one, with the exit code 4', async () => {
    const err: string[] = [];

    const gone: Io = {
      out: () => {
        throw new TypeError('the terminal is gone');
      },
      err: (text) => void err.push(text),
    };

    expect(await runOnDemand(['--version'], gone)).toBe(4);
    expect(err.join('\n')).toContain(`internal error of ddd-ts-kit ${VERSION}: the terminal is gone`);
  });

  it('reads at its start the index and what answers a line, no command, no generator, no template and no checker', () => {
    const atStart = readAtStart();

    expect(atStart).toEqual(expect.arrayContaining(['run-on-demand.ts', 'command-index/command-index.ts']));
    expect(atStart.length).toBeLessThan(50);

    expect(
      atStart.filter((file) =>
        /^(commands\.ts|run\.ts|config\/index|generate\/|check\/|init\/|help\/help-for)/.test(file),
      ),
    ).toEqual([]);
  });

  it('loads each command from a file its start does not read', () => {
    const index = fs.readFileSync(path.join(SOURCES, 'command-index/command-index.ts'), 'utf8');
    const loaders = [...index.matchAll(/import\('\.\.\/([^']+)'\)/g)].map(([, file = '']) => `${file}.ts`);

    expect(loaders).toHaveLength(COMMAND_INDEX.flatMap(({ commands }) => commands).length);
    expect(loaders.filter((file) => readAtStart().includes(file))).toEqual([]);
  });
});

/** The CLI as its executable runs it: the command of the line loaded when the line is read. */
async function onDemand(argv: readonly string[], platform?: NodeJS.Platform): Promise<Answered> {
  const { io, answered } = listening();

  return answered(await runOnDemand(argv, io, platform === undefined ? undefined : { platform }));
}

/** The CLI with every command loaded, as the specs and a program that imports the package run it. */
function loaded(argv: readonly string[], platform?: NodeJS.Platform): Answered {
  const { io, answered } = listening();

  return answered(run(argv, io, platform === undefined ? undefined : { platform }));
}

function listening(): { io: Io; answered: (code: number) => Answered } {
  const out: string[] = [];
  const err: string[] = [];

  return {
    io: { out: (text) => out.push(text), err: (text) => err.push(text) },
    answered: (code) => ({ code, stdout: out.join('\n'), stderr: err.join('\n') }),
  };
}

/** Every file of `src` the executable reads before it knows which command its line names. */
function readAtStart(): string[] {
  const reached = new Set(['bin.ts']);

  for (const file of reached) {
    for (const imported of importedBy(file)) {
      reached.add(imported);
    }
  }

  return [...reached].sort();
}

/** The files a file imports to run, type-only imports and `import()` left out: what Node reads before the first line runs. */
function importedBy(file: string): string[] {
  const text = fs.readFileSync(path.join(SOURCES, file), 'utf8');
  const specifiers = [...text.matchAll(/^(?:import|export)\s+(?!type\s)(?:[^'";]*?\sfrom\s+)?'(\.{1,2}\/[^']+)'/gm)];

  return specifiers.map(([, specifier = '']) => {
    const target = path.join(path.dirname(file), specifier);

    return fs.existsSync(path.join(SOURCES, `${target}.ts`)) ? `${target}.ts` : path.join(target, 'index.ts');
  });
}
