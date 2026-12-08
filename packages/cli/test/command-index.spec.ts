import { describe, expect, it } from 'vitest';
import { COMMAND_INDEX } from '../src/command-index/command-index';
import { indexed } from '../src/command-index/indexed';
import { COMMANDS } from '../src/commands';
import { VERSION } from '../src/version';
import { run } from '../src/run';
import { cli, tempDir } from './helpers';

const ENTRIES = COMMAND_INDEX.flatMap(({ commands }) => commands);

describe('the index of the commands', () => {
  it('holds every command of the CLI once, and nothing else', () => {
    const declared = COMMANDS.map(({ spec }) => spec.name);

    expect(declared.filter((name) => indexed(name) === undefined)).toEqual([]);
    expect(ENTRIES.map(({ name }) => name).sort()).toEqual([...declared].sort());
  });

  it('says what each command is for in one line of the root help, which no line of 120 columns cuts', () => {
    for (const { name, purpose } of ENTRIES) {
      expect(purpose, name).toMatch(/^[a-z].{10,98}[^.\s]$/);
      expect(purpose, name).not.toContain('\n');
    }
  });

  it('answers a command under its name and under its alias, and none for a name no command has', () => {
    expect(indexed('g')).toBe(indexed('generate'));
    expect(indexed('nothing-of-the-kind')).toBeUndefined();
  });

  it('loads, for each entry, the command of that name, and says of it what its declaration says', async () => {
    for (const entry of ENTRIES) {
      const command = await entry.load();

      expect(command, entry.name).toBe(COMMANDS.find(({ spec }) => spec.name === entry.name));
      expect(entry.alias, entry.name).toBe(command.spec.alias);
      expect(entry.passesArgumentsOn ?? false, entry.name).toBe(command.spec.passesArgumentsOn);
    }
  });
});

describe('ddd-ts-kit --help', () => {
  const index = cli(tempDir('help-index'), '--help').stdout;

  it('prints the version, then each command with its purpose under its moment', () => {
    const lines = index.split('\n');

    expect(lines[0]).toBe(
      `ddd-ts-kit ${VERSION}: bootstrap, scaffold and verify DDD and Clean Architecture TypeScript projects.`,
    );

    expect(lines).toContain('Start a project');
    expect(lines).toContain('  describe         one context as facts');

    for (const { title, commands } of COMMAND_INDEX) {
      const from = lines.indexOf(title);

      expect(lines.slice(from + 1, from + 1 + commands.length).map((line) => line.trim().split(/\s+/)[0])).toEqual(
        commands.map(({ name }) => name),
      );
    }
  });

  it('stays an index: under a hundred lines and 8 kB, no usage line, no note of a flag', () => {
    expect(index.split('\n').length).toBeLessThan(100);
    expect(Buffer.byteLength(index)).toBeLessThan(8000);
    expect(index).not.toContain('ddd-ts-kit init [');
    expect(index).not.toMatch(/^ {2}--/m);
  });

  it('ends on where the detail is: the help of one command, and the guide', () => {
    expect(index).toContain('ddd-ts-kit <command> --help prints the usage, the flags and the notes of one command');
    expect(index.split('\n').at(-1)).toMatch(/docs\/guides\/commands\.md$/);
  });

  it.each([['help'], ['-h'], ['nothing-of-the-kind', '--help']])('is what %s %s prints too', (...argv) => {
    expect(cli(tempDir('help-index'), ...argv).stdout).toBe(index);
  });

  it('is what the CLI prints without any argument', () => {
    const out: string[] = [];

    expect(run([], { out: (text) => out.push(text), err: () => undefined })).toBe(0);
    expect(out.join('\n')).toBe(index);
  });

  it('gives the index as data under --json, on one line, for a name no command has too', () => {
    const data = cli(tempDir('help-index'), '--help', '--json');

    expect(data.stdout.split('\n')).toHaveLength(1);

    expect(data.json()).toEqual({
      version: VERSION,
      commands: expect.arrayContaining([
        { name: 'describe', moment: 'Model and build', purpose: 'one context as facts' },
      ]),
      guide: expect.stringMatching(/docs\/guides\/commands\.md$/),
    });

    expect(cli(tempDir('help-index'), 'nothing-of-the-kind', '--help', '--json').stdout).toBe(data.stdout);
  });
});
