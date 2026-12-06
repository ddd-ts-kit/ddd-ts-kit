import { describe, expect, it } from 'vitest';
import { cli, tempDir, write } from './helpers';
import { ALL, CONTEXTS, DISCOVERY, MAP, findingsOf, repository } from './support/drafts-fixtures';
import { jsonAt } from './support/json-at';

describe('drafts-check, as a command', () => {
  it('passes four drafts written as the skills give them, without a project', () => {
    const result = cli(repository(ALL), 'drafts-check');

    expect(result.code).toBe(0);
    expect(result.stdout).toBe('No problem found in discovery.md, contexts.md, glossary.md, context-map.md.');
  });

  it('reads the folder given with --dir, from the working directory, and gives the report as data', () => {
    const root = tempDir('drafts-check-dir');

    write(root, 'drafts/contexts.md', CONTEXTS);
    write(root, 'drafts/context-map.md', `${MAP}| ordering | billing | conformist | x | y |\n`);

    const json = cli(root, 'drafts-check', '--dir', 'drafts', '--json');

    expect(json.code).toBe(1);
    expect(json.stdout.split('\n')).toHaveLength(1);

    expect(json.json()).toEqual({
      directory: 'drafts',
      read: ['drafts/contexts.md', 'drafts/context-map.md'],
      errors: 1,
      warnings: 0,
      findings: [
        {
          severity: 'error',
          check: 'cycle',
          file: 'drafts/context-map.md',
          line: 5,
          message: 'The context map closes a cycle, each downstream of the next: ordering -> billing -> ordering.',
          fix: 'Keep one direction: one language and one model makes one context with modules; else turn one direction into an integration event, or find the concept both fight over (docs/guides/cycle-between-contexts.md). context/no-cycle refuses the cycle after the bootstrap.',
        },
      ],
    });

    expect(jsonAt(cli(`${root}/drafts`, 'drafts-check', '--dir', '.', '--json').json(), 'directory')).toBe('.');
  });

  it('refuses a folder that holds none of the drafts, exit 2', () => {
    const result = cli(tempDir('drafts-check-empty'), 'drafts-check');

    expect(result.code).toBe(2);
    expect(result.stderr).toContain('docs/architecture holds none of the drafts of steps 1 to 4');
    expect(result.stderr).toContain('give the folder of the drafts with --dir <path>');
  });
});

describe('drafts-check, reading the drafts', () => {
  it('says once which section or table it cannot read, and runs the checks that need it not', () => {
    const drafts = {
      discovery: '# Domain discovery\n\n## Rules heard\n- An order is paid once.\n',
      contexts: CONTEXTS.replace(' Owns (events of the timeline) |', ' Events |'),
      glossary: '# Glossary\n\n## ordering\n- Order: a request\n',
      'context-map':
        '# Context map\n\n| Downstream | Pattern |\n|---|---|\n| billing | conformist |\n\n| a | b |\n| not a separator |\n',
    };

    expect(findingsOf(repository(drafts))).toEqual([
      'docs/architecture/discovery.md:1 warning section',
      'docs/architecture/discovery.md:1 warning section',
      'docs/architecture/discovery.md:1 warning section',
      'docs/architecture/contexts.md:1 warning section',
      'docs/architecture/glossary.md:1 warning section',
      'docs/architecture/context-map.md:1 warning section',
    ]);

    expect(cli(repository(drafts), 'drafts-check').stdout).toContain(
      'docs/architecture/contexts.md:1  warning  docs/architecture/contexts.md has no Owns column: the checks that read it are skipped.',
    );

    expect(findingsOf(repository({ contexts: '# Bounded contexts\n\nTo come.\n' }))).toEqual([
      'docs/architecture/contexts.md:1 warning section',
    ]);
  });

  it('finds the columns by the name of their header, in any order, with columns of its own', () => {
    const discovery = DISCOVERY.replace(
      '| # | Actor | Command | Domain event | Then (policy) | Needs to see (read model) |\n|---|---|---|---|---|---|',
      '| `Domain event` | Note | Command | Then (policy) | # |\n|:---|---|:---:|---|---:|',
    )
      .replace(
        '| 1 | Customer | Place order | Order placed | whenever Order placed, Reserve stock | Catalogue |',
        '| Order placed | x | Place order | whenever Order placed, Reserve stock | 1 |',
      )
      .replace('| 2 | Warehouse | Reserve stock | Stock reserved | | |', '| Stock reserved | | Reserve stock | | 2 |')
      .replace('| 3 | Accountant | Issue invoice | Invoice issued | | |', '| Invoice issued | | Issue invoice | | 3 |')
      .replace('| 4 | Customer | (reads) | | | My orders |', '| | | (reads) | | 4 |\n| | | | | total |')
      .replaceAll('\n', '\r\n');

    expect(
      findingsOf(repository({ ...ALL, discovery, 'context-map': MAP.replace(/\| warehouse \| ordering .*\n/, '') })),
    ).toEqual(['docs/architecture/discovery.md:6 error policy']);
  });
});
