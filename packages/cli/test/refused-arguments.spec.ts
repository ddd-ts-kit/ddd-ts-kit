import { describe, expect, it } from 'vitest';
import { CliError } from '../src/cli-error';
import { COMMANDS } from '../src/commands';
import { Arguments } from '../src/commands/arguments';
import { ArgumentsError } from '../src/commands/arguments-error';
import { defineCommand } from '../src/commands/command';
import type { Io } from '../src/commands/io';
import { cli, tempDir, write } from './helpers';

const SILENT: Io = { out: () => undefined, err: () => undefined };

/** A directory holding a config, enough for a command to find its project. */
function bareProject(label: string): string {
  const root = tempDir(label);

  write(root, 'ddd-ts-kit.config.json', JSON.stringify({ contexts: {} }));

  return root;
}

/** What a command answers a command line it refuses. */
function refusalOf(act: () => unknown): { message: string; fix: string; usage: readonly string[] | undefined } {
  try {
    act();
  } catch (error) {
    if (error instanceof CliError) {
      return {
        message: error.message,
        fix: error.fix,
        usage: error instanceof ArgumentsError ? error.usage : undefined,
      };
    }
  }

  throw new Error('The command line was not refused.');
}

const OPTIONS = {
  workers: { type: 'boolean' },
  ready: { type: 'boolean' },
  base: { type: 'string' },
  rule: { type: 'string', multiple: true },
} as const;

const refused = (...argv: string[]): string => refusalOf(() => Arguments.declared(argv, OPTIONS, 'status')).message;

describe('an option the parser refuses', () => {
  it('is said in the words of the kit, with the command that does not know it', () => {
    expect(refused('--bogus')).toBe('Unknown option --bogus for status.');
    expect(refused('--bogus=1')).toBe('Unknown option --bogus for status.');
    expect(refused('-x')).toBe('Unknown option -x for status.');
    expect(refused('--workers', '--toString')).toBe('Unknown option --toString for status.');
  });

  it('names no command when the arguments are read for none', () => {
    expect(refusalOf(() => Arguments.declared(['--bogus'], OPTIONS))).toEqual({
      message: 'Unknown option --bogus.',
      fix: 'Run `ddd-ts-kit <command> --help` for the options it accepts.',
      usage: undefined,
    });
  });

  it('says of a text that it needs a value, and of the option that follows it that it is not one', () => {
    expect(refused('--base')).toBe('--base needs a value.');
    expect(refused('--workers', '--rule')).toBe('--rule needs a value.');

    expect(refused('--base', '--workers')).toBe(
      '--base needs a value, and --workers after it reads as an option: write --base=--workers when it is the value.',
    );
  });

  it('says of a switch that it takes no value', () => {
    expect(refused('--workers=yes')).toBe('--workers takes no value.');
  });

  it('accepts a value that starts with a dash once it is written after the equals sign, and a lone dash', () => {
    expect(Arguments.declared(['--base=--workers'], OPTIONS).text('base')).toBe('--workers');
    expect(Arguments.declared(['--base', '-'], OPTIONS).text('base')).toBe('-');
  });

  it('never ends on an open quote, whatever the command: the sentence of Node is not relayed', () => {
    const root = bareProject('refused-option');

    for (const { spec } of COMMANDS.filter((command) => !command.spec.passesArgumentsOn)) {
      const answered = cli(root, spec.name, '--bogus-option');

      expect(answered.code).toBe(2);
      expect(answered.stderr.split('\n')[0]).toBe(`error: Unknown option --bogus-option for ${spec.name}.`);
    }
  });

  it('is answered with the usage of the command, in JSON too', () => {
    const answered = cli(bareProject('refused-option-json'), 'status', '--bogus', '--json');

    expect(answered.json()).toEqual({
      error: {
        message: 'Unknown option --bogus for status.',
        fix: 'ddd-ts-kit status [--workers | --ready | --boundaries] [--archived]',
      },
    });
  });
});

/** A command that says what it was given, declared as the case needs. */
function given(spec: { positionals?: string; leftOver?: (word: string) => CliError }, ...argv: string[]): string[] {
  const seen: string[] = [];

  const command = defineCommand({
    name: 'probe',
    options: {},
    ...spec,
    run(args) {
      seen.push(...args.positionals);

      return 0;
    },
  });

  command(argv, SILENT);

  return seen;
}

describe('a word beyond the positional arguments a command names', () => {
  it('is refused by a command that names none, with its usage', () => {
    expect(refusalOf(() => given({}, 'extra'))).toEqual({
      message: '"extra" is not an argument of probe, which takes none.',
      fix: 'Run it without that word.',
      usage: ['ddd-ts-kit probe'],
    });
  });

  it('is refused past the last one it names, required or not', () => {
    expect(given({ positionals: '[<context>]' })).toEqual([]);
    expect(given({ positionals: '[<context>]' }, 'sales')).toEqual(['sales']);
    expect(given({ positionals: '<context> <module>' }, 'sales', 'pricing')).toEqual(['sales', 'pricing']);

    expect(refusalOf(() => given({ positionals: '[<context>]' }, 'sales', 'extra')).message).toBe(
      '"extra" is not an argument of probe, which takes [<context>] alone.',
    );

    expect(refusalOf(() => given({ positionals: '<context> <module>' }, 'sales', 'pricing', 'extra')).message).toBe(
      '"extra" is not an argument of probe, which takes <context> <module> alone.',
    );
  });

  it('is taken by a command that names any number of them', () => {
    expect(given({ positionals: '[paths...]' }, 'a', 'b', 'c')).toEqual(['a', 'b', 'c']);
    expect(given({ positionals: '<context> <module> <path>...' }, 'a', 'b', 'c', 'd')).toEqual(['a', 'b', 'c', 'd']);
  });

  it('is refused in the words of the command when it has some', () => {
    const leftOver = (word: string): CliError => new CliError(`Unexpected "${word}".`, 'Pass it with --cwd.');

    expect(refusalOf(() => given({ leftOver }, 'my-app'))).toEqual({
      message: 'Unexpected "my-app".',
      fix: 'Pass it with --cwd.',
      usage: undefined,
    });
  });

  it('names the mode of a command that is one', () => {
    const answered = cli(bareProject('refused-mode-word'), 'check', '--self', 'src');

    expect(answered.code).toBe(2);

    expect(answered.stderr).toBe(
      'error: "src" is not an argument of check --self, which takes none.\n  fix: ddd-ts-kit check --self',
    );
  });

  it.each([
    [['todo', 'sales', 'extra'], '"extra" is not an argument of todo, which takes [<context>] alone.'],
    [['describe', 'sales', 'extra'], '"extra" is not an argument of describe, which takes <context> alone.'],
    [['stories', 'extra'], '"extra" is not an argument of stories, which takes none.'],
    [['status', 'extra'], '"extra" is not an argument of status, which takes none.'],
    [['verify-slice', 'sales', 'extra'], '"extra" is not an argument of verify-slice, which takes <context> alone.'],
    [['worker-scope', 'sales', 'extra'], '"extra" is not an argument of worker-scope, which takes <context> alone.'],
    [['check-file', 'a.ts', 'b.ts'], '"b.ts" is not an argument of check-file, which takes <path> alone.'],
    [['explain', 'a/b', 'c/d'], '"c/d" is not an argument of explain, which takes <rule-id> alone.'],
    [['init', 'my-app'], 'Unexpected argument "my-app".'],
    [
      ['knex-generate', '--name', 'add', 'invoices'],
      '"invoices" is not an argument of db:generate, which takes one name.',
    ],
  ])('exits 2 before the command does anything: %j', (argv, message) => {
    const answered = cli(bareProject('refused-word'), ...argv);

    expect(answered.code).toBe(2);
    expect(answered.stdout).toBe('');
    expect(answered.stderr.split('\n')[0]).toBe(`error: ${message}`);
  });
});

/** A command of three switches and a text, of which two groups exclude each other. */
function chosen(...argv: string[]): number {
  const command = defineCommand({
    name: 'probe',
    options: {
      workers: { type: 'boolean' },
      ready: { type: 'boolean' },
      boundaries: { type: 'boolean' },
      archived: { type: 'boolean' },
      worktree: { type: 'string' },
      branch: { type: 'string' },
    },
    exclusive: [
      ['workers', 'ready', 'boundaries'],
      ['worktree', 'branch'],
    ],
    run: () => 0,
  });

  return command(argv, SILENT);
}

describe('two options a command declares as excluding each other', () => {
  it('are refused together, switches and texts, with the usage', () => {
    expect(refusalOf(() => chosen('--ready', '--workers'))).toEqual({
      message: '--workers and --ready exclude each other.',
      fix: 'Give one of them.',
      usage: [
        'ddd-ts-kit probe [--workers] [--ready] [--boundaries] [--archived] [--worktree <worktree>] [--branch <branch>]',
      ],
    });

    expect(refusalOf(() => chosen('--boundaries', '--ready', '--workers')).message).toBe(
      '--workers and --ready exclude each other.',
    );

    expect(refusalOf(() => chosen('--branch', 'b', '--worktree', 'w')).message).toBe(
      '--worktree and --branch exclude each other.',
    );
  });

  it('are taken one at a time, beside an option of no group or of another', () => {
    expect(chosen()).toBe(0);
    expect(chosen('--ready', '--archived')).toBe(0);
    expect(chosen('--workers', '--branch', 'b')).toBe(0);
  });

  it.each([
    [['status', '--workers', '--ready'], '--workers and --ready exclude each other.'],
    [['status', '--boundaries', '--ready'], '--ready and --boundaries exclude each other.'],
    [['status', '--boundaries', '--workers'], '--workers and --boundaries exclude each other.'],
    [['depcruise-config', '--write', '--check'], '--check and --write exclude each other.'],
    [['merge-trunk', '--abort', '--continue'], '--continue and --abort exclude each other.'],
  ])('exit 2 with the usage of the command: %j', (argv, message) => {
    const answered = cli(bareProject('refused-pair'), ...argv);

    expect(answered.code).toBe(2);
    expect(answered.stdout).toBe('');

    expect(answered.stderr.split('\n').slice(0, 2)).toEqual([
      `error: ${message}`,
      expect.stringContaining(`  fix: ddd-ts-kit ${argv[0] ?? ''}`),
    ]);
  });
});
