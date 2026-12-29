import { describe, expect, it } from 'vitest';
import { indexed } from '../src/command-index/indexed';
import { COMMANDS } from '../src/commands';
import { COMMON_FLAGS } from '../src/generate/generate-options';
import { findKind } from '../src/generate/find-kind';
import { KINDS } from '../src/generate/kinds';
import { commandHelp } from '../src/help/command-help';
import { commandHelpData } from '../src/help/command-help-data';
import { NOTES } from '../src/help/notes';
import { referenceText } from '../src/help/reference-text';
import { cli, read, tempDir } from './helpers';
import { jsonAt } from './support/json-at';

/** The help of each command, as text and as data, under its name. */
const HELPS = COMMANDS.map(({ spec }) => {
  const purpose = indexed(spec.name)?.purpose ?? '';

  return { command: spec.name, help: commandHelp(spec, purpose), data: commandHelpData(spec, purpose) };
});

/** What the config of a new project leaves out when nothing was asked for, by the flag that would write it. */
const LEFT_OUT: Readonly<Record<string, string>> = {
  'ci-extras': 'none',
  'ci-updates': 'platform',
  'agent-profile': 'none',
  tenancy: 'none',
};

describe('<command> --help', () => {
  it('prints what that command is for, then its usage and its note alone', () => {
    const help = cli(tempDir('help-describe'), 'describe', '--help').stdout;

    expect(help).toBe(
      [
        'ddd-ts-kit describe: one context as facts',
        '',
        'Usage',
        '  ddd-ts-kit describe <context>',
        '',
        '  describe         one context as facts: use cases, routes, events, ports, policies, gateways, dependencies',
        '',
        'Every command accepts --json (machine-readable output, on one line) and --cwd <dir> (project root).',
      ].join('\n'),
    );
  });

  it('prints every usage line of the command and the notes of the flags they name', () => {
    const help = cli(tempDir('help-check'), 'check', '--help').stdout;

    expect(help).toContain('  ddd-ts-kit check --baseline write|prune');
    expect(help).toContain('  ddd-ts-kit check --commit-size [--staged] [--strict]');
    expect(help).toContain('  --explain        check follows the violations');
    expect(help).toContain('  --commit-size    the files and lines about to be committed');
    expect(help).not.toContain('ddd-ts-kit check-file');
    expect(help).not.toContain('ddd-ts-kit describe');
  });

  it('prints the notes of the flags that open with the command, and its kinds under generate', () => {
    const help = cli(tempDir('help-generate'), 'g', '--help').stdout;

    expect(help).toContain('  --module         generate writes the files of the layers');
    expect(help).toContain('  --local-only     generate refuses');
    expect(help).toContain(`Kinds\n  context `);
    expect(help).toContain('  value-object <context|shared-kernel> <Name>');
    expect(help).not.toContain('ddd-ts-kit init');
  });

  it('prints, over all the commands, every note of the reference', () => {
    const helps = HELPS.map(({ help }) => help).join('\n');

    expect(HELPS.map(({ command }) => command)).toEqual(
      expect.arrayContaining(['init', 'generate', 'check', 'worker-scope', 'explain']),
    );

    const lines = referenceText().split('\n\nKinds')[0]?.split('\n\n').at(-1)?.split('\n') ?? [];

    expect(lines.length).toBeGreaterThan(300);
    expect(lines.filter((line) => !helps.includes(line))).toEqual([]);
  });

  it('prints for each command exactly the notes that name it as theirs', () => {
    for (const { command, help } of HELPS) {
      const [, , third = ''] = help.split('\n\n');

      const printed = third.startsWith('  ')
        ? third.split('\n').flatMap((line) => /^ {2}(\S+)/.exec(line)?.[1] ?? [])
        : [];

      expect(printed, command).toEqual(NOTES.filter((note) => note.command === command).map((note) => note.name));
    }
  });

  it('opens each list of values of init with what init takes without a flag, and says so', () => {
    const root = tempDir('help-init');
    const help = cli(root, 'init', '--help').stdout;

    cli(root, 'init');

    const config: unknown = JSON.parse(read(root, 'ddd-ts-kit.config.json'));
    const camel = (flag: string): string => flag.replaceAll(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

    const taken = (flag: string): unknown =>
      jsonAt(config, 'stack', camel(flag)) ?? jsonAt(config, camel(flag)) ?? LEFT_OUT[flag];

    const lists = [...help.matchAll(/\[--([a-z-]+) ([\w-]+)\|[^\]]+\]/g)].map(([, flag = '', first]) => [flag, first]);

    expect(lists.length).toBeGreaterThan(35);
    expect(lists.filter(([flag = '', first]) => taken(flag) !== first)).toEqual([]);
    expect(help).toContain('  init             writes a project in the working directory (--cwd <dir>)');
    expect(help).toContain('without a flag it takes the first value of each list');
  });

  it('gives the help of a command as data under --json, on one line', () => {
    const root = tempDir('help-json');
    const describeHelp = cli(root, 'describe', '--help', '--json').stdout;

    expect(describeHelp.split('\n')).toHaveLength(1);

    expect(JSON.parse(describeHelp)).toEqual({
      command: 'describe',
      purpose: 'one context as facts',
      usage: ['ddd-ts-kit describe <context>'],
      notes: [{ name: 'describe', text: expect.stringMatching(/^one context as facts: use cases, routes/) }],
    });

    expect(cli(root, 'check', '--help', '--json').json()).toEqual({
      command: 'check',
      purpose: expect.stringMatching(/^checks the project/),
      usage: expect.arrayContaining(['ddd-ts-kit check --baseline write|prune']),
      notes: [
        { name: '--commit-size', text: expect.stringContaining('600 lines by default, generated files not counted') },
        { name: '--explain', text: expect.stringContaining('check follows the violations') },
      ],
    });
  });

  it('answers help <command> as <command> --help', () => {
    const root = tempDir('help-command');

    expect(cli(root, 'help', 'worker-scope').stdout).toBe(cli(root, 'worker-scope', '--help').stdout);
    expect(cli(root, 'worker-scope', '--help').stdout).toContain('  --resume         worker-scope reads');
  });

  it('opens with what the command is for, whatever the command, in one line that is in its data too', () => {
    for (const { command, help, data } of HELPS) {
      const [first = '', second] = help.split('\n');

      expect(first, command).toMatch(new RegExp(`^ddd-ts-kit ${command}: \\S.{10,}$`));
      expect(second, command).toBe('');
      expect(data.purpose, command).toBe(first.slice(`ddd-ts-kit ${command}: `.length));
    }
  });
});

describe('generate <kind> --help', () => {
  it('prints that kind alone: its usage, its summary, what it writes outside its context and --module', () => {
    const help = cli(tempDir('help-kind'), 'generate', 'vo', '--help').stdout;

    expect(help.split('\n').slice(0, 2)).toEqual([
      'Usage',
      '  ddd-ts-kit generate value-object <context|shared-kernel> <Name> [--term "<Term>=<meaning>"]... [--module <module>]   (alias: vo)',
    ]);

    expect(help).toContain(`\n\n${findKind('vo')?.summary ?? 'a summary'}\n`);
    expect(help).toContain('Writes outside its context: <sharedKernelDir>/<name>.vo.ts and its spec;');
    expect(help).toContain('Only when the first argument is shared-kernel');
    expect(help).toContain('Takes [--module <module>]');
    expect(help).toContain(`Every kind also takes ${COMMON_FLAGS.map((flag) => `[--${flag}]`).join(' ')}`);
    expect(help).not.toContain('aggregate <context> <Name>');
  });

  it('reads the kind past the value of a flag placed before it', () => {
    const help = cli(tempDir('help-kind-after-flag'), 'generate', '--module', 'pricing', 'aggregate', '--help').stdout;

    expect(help.split('\n')[1]).toMatch(/^ {2}ddd-ts-kit generate aggregate <context> <Name>/);
  });

  it('says when a kind writes inside its context only and refuses --module', () => {
    const help = cli(tempDir('help-kind-inside'), 'generate', 'test-world', '--help').stdout;

    expect(help).toContain('Writes inside its context only.');
    expect(help).toContain('Refuses --module');
  });

  it('answers that kind as one object under --json, the entry generate --help --json lists for it', () => {
    const root = tempDir('help-kind-json');
    const kinds = jsonAt(cli(root, 'generate', '--help', '--json').json(), 'kinds');

    const kind = cli(root, 'generate', 'value-object', '--help', '--json').json();

    expect(kinds).toHaveLength(KINDS.length);
    expect(kinds).toContainEqual(kind);
    expect(kind).toEqual(expect.objectContaining({ name: 'value-object', writesInModules: true }));
  });

  it('says of each kind whether its names are held to the glossary, the kinds that take --term', () => {
    const kinds = jsonAt(cli(tempDir('help-kind-glossary'), 'generate', '--help', '--json').json(), 'kinds');
    const held = (kinds as readonly { name: string; heldToGlossary: boolean }[]).filter((kind) => kind.heldToGlossary);

    expect(held.map(({ name }) => name)).toEqual([
      'context',
      'module',
      'aggregate',
      'entity',
      'value-object',
      'state-machine',
      'domain-event',
      'error',
      'domain-error',
      'domain-service',
      'command',
      'query',
      'file-upload',
      'integration-event',
      'integration-handler',
      'event-handler',
      'projection',
      'read-model',
      'job',
      'background-job',
      'process',
      'policy',
    ]);
  });

  it('says it in one line of the text help, beside --module', () => {
    const root = tempDir('help-kind-glossary-text');

    expect(cli(root, 'generate', 'aggregate', '--help').stdout).toContain(
      '\nHeld to the glossary: a word of its names the glossary of the context does not define joins it with --term "<Term>=<meaning>", in the same command.\n',
    );

    expect(cli(root, 'generate', 'port', '--help').stdout).toContain(
      '\nRefuses --term: its names are not held to the glossary, they are read from the concept they serve or named by an earlier command.\n',
    );
  });

  it.each([
    [
      'representation',
      'After `generate route <context> <UseCase>` under "stack.routes": "controllers" or "nest", or `generate controller <context> <UseCase>`.',
    ],
    [
      'form',
      'After `generate route <context> <UseCase>` under "stack.routes": "controllers" or "nest", or `generate controller <context> <UseCase>`.',
    ],
    ['route', 'After `generate command <context> <UseCaseName>` or `generate query <context> <UseCaseName>`'],
    ['controller', 'After `generate command <context> <UseCaseName>` or `generate query <context> <UseCaseName>`'],
    ['repository', 'After `generate aggregate <context> <Aggregate>`.'],
    ['builder', 'After `generate aggregate <context> <Aggregate>`.'],
    ['state-machine', 'After `generate aggregate <context> <Aggregate>`.'],
    ['property', 'After `generate value-object <context> <ValueObject>`.'],
    ['adapter', 'After `generate port <context> <Port>`.'],
    ['job', 'After `generate command <context> <UseCaseName>` of its --command.'],
    ['background-job', 'After `generate command <context> <UseCaseName>` of its --command.'],
    ['projection', 'After `generate integration-event <context> <Aggregate> <Fact>` of its eventType'],
    [
      'integration-handler',
      'After `generate integration-event <upstreamContext> <Aggregate> <Fact>` of its eventType.',
    ],
    ['personal-fields', 'After the table is written in the schema of the context'],
    ['erasure-handler', 'After `generate repository <context> <Aggregate> --personal <column>,...`.'],
    [
      'route-group',
      'with --group <ParentName>, it refines that group and inherits from it, after `generate route-group <context> <Name>` of the parent.',
    ],
    ['module', 'After `generate context <name>`.'],
  ])('states in the summary of %s the command it comes after', (name, after) => {
    expect(findKind(name)?.summary).toContain(after);
  });
});

describe('a refused option', () => {
  it('is answered with the usage line of its command', () => {
    const refused = cli(tempDir('refused-option'), 'describe', 'billing', '--modul');

    expect(refused.code).toBe(2);
    expect(refused.stderr).toContain('error: Unknown option --modul for describe.');
    expect(refused.stderr).toContain('  fix: ddd-ts-kit describe <context>');
  });

  it('is answered with every usage line of a command that has several, aligned under the first', () => {
    const refused = cli(tempDir('refused-option-lines'), 'check', '--baselin');

    expect(refused.stderr).toContain('  fix: ddd-ts-kit check [paths...]');
    expect(refused.stderr).toContain('\n       ddd-ts-kit check --baseline write|prune');
  });

  it('is answered with the usage line of the kind under g, the kind read past the value of a flag', () => {
    const refused = cli(
      tempDir('refused-alias-option'),
      'g',
      '--module',
      'pricing',
      'vo',
      'billing',
      'Money',
      '--modul',
    );

    expect(refused.stderr).toContain('  fix: ddd-ts-kit generate value-object <context|shared-kernel> <Name>');
  });

  it('names the alias g among the commands when the command is unknown', () => {
    expect(cli(tempDir('unknown-command'), 'nothing-of-the-kind').stderr).toMatch(
      /fix: Use one of: init, drafts-check, survey, generate, .*kernel-entries\. g is generate\./,
    );
  });

  it('is answered with the usage line of the kind under generate, in JSON too', () => {
    const refused = cli(tempDir('refused-kind-option'), 'generate', 'vo', 'billing', 'Money', '--modul', '--json');

    expect(jsonAt(refused.json(), 'error')).toEqual({
      message: 'Unknown option --modul for generate.',
      fix: 'ddd-ts-kit generate value-object <context|shared-kernel> <Name> [--term "<Term>=<meaning>"]... [--module <module>]',
    });
  });
});
