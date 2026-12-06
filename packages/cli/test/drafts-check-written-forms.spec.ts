import { describe, expect, it } from 'vitest';
import { cli, tempDir, write } from './helpers';
import { ALL, CONTEXTS, DIR, DISCOVERY, GLOSSARY, MAP, findingsOf, repository } from './support/drafts-fixtures';

const ROW_3 = '| 3 | Accountant | Issue invoice | Invoice issued | | |';
const NO_WAREHOUSE_ROW = MAP.replace(/\| warehouse \| ordering .*\n/, '');

/** The contexts of the fixture, ordering owning the cell given and the others nothing. */
function orderingOwns(cell: string): string {
  return CONTEXTS.replace('| 1, 4 |', `| ${cell} |`).replace('| 2 |', '| |').replace('| 3 |', '| |');
}

describe('drafts-check, the Owns cell as it is written', () => {
  it.each([
    '1 to 4',
    '1 à 4',
    '1 au 4',
    '1 through 4',
    '1-4',
    '1..4',
    `1${String.fromCodePoint(0x2013)}4`,
    `1 ${String.fromCodePoint(0x2014)} 4`,
    '1 et 2, 3 and 4',
  ])('reads %s as the lines 1 to 4', (cell) => {
    expect(findingsOf(repository({ ...ALL, contexts: orderingOwns(cell) }))).toEqual([]);
  });

  it('warns of a cell with a word between its ids instead of reading them one by one', () => {
    const result = cli(repository({ ...ALL, contexts: orderingOwns('1 or 4') }), 'drafts-check');

    expect(result.stdout).toContain(
      'docs/architecture/contexts.md:5  warning  The Owns cell of ordering ("1 or 4") cannot be read as lines of the timeline.',
    );
  });

  it('reads an id inserted after a line, 3b, in the # column and in a cell or a range', () => {
    const discovery = DISCOVERY.replace(ROW_3, `${ROW_3}\n| 3B | Accountant | Send invoice | Invoice sent | | |`);
    const billing = (cell: string): string => CONTEXTS.replace('| 3 | accounting |', `| ${cell} | accounting |`);

    expect(findingsOf(repository({ ...ALL, discovery, contexts: billing('3') }))).toEqual([
      'docs/architecture/discovery.md:9 error ownership',
    ]);

    expect(findingsOf(repository({ ...ALL, discovery, contexts: billing('3, 3b') }))).toEqual([]);
    expect(findingsOf(repository({ ...ALL, discovery, contexts: orderingOwns('1 to 4') }))).toEqual([]);
  });
});

describe('drafts-check, the sections as they are written', () => {
  it('reads every table of the timeline and of the rules, under subheadings', () => {
    const discovery = DISCOVERY.replace(`${ROW_3}\n`, '')
      .replace(
        '| My orders |\n',
        '| My orders |\n\n### Billing\n| # | Command | Domain event |\n|---|---|---|\n| 3 | Issue invoice | Invoice issued |\n| 5 | Remind | Reminder sent |\n',
      )
      .replace(
        '## Hot spots',
        '### Later\n| Rule | Accepted | Refused |\n|---|---|---|\n| A late rule | x | |\n\n## Hot spots',
      );

    expect(findingsOf(repository({ ...ALL, discovery }))).toEqual([
      'docs/architecture/discovery.md:14 error ownership',
      'docs/architecture/discovery.md:24 error rule',
    ]);
  });

  it('leaves out the fenced code blocks', () => {
    const fenced = '```markdown\n| # | Command | Domain event |\n|---|---|---|\n| 9 | Ship | Shipped |\n```';

    const discovery = DISCOVERY.replace('| My orders |\n', `| My orders |\n${fenced}\n`).replace(
      '## Hot spots\n',
      '## Hot spots\n~~~\n- an example of a hot spot\n## Rules and examples\n~~~\n',
    );

    expect(findingsOf(repository({ ...ALL, discovery }))).toEqual([]);
  });

  it.each(['- None yet', '- none', '- Aucun', "- Aucun pour l'instant", '- Aucun pour l’instant.'])(
    'reads %s as no hot spot',
    (bullet) => {
      expect(findingsOf(repository({ discovery: `${DISCOVERY}${bullet}\n` }))).toEqual([]);
    },
  );

  it('refuses an example that holds the mark (proposed) alone', () => {
    const discovery = DISCOVERY.replace('| order 12, unpaid, paid 40.00 on 3 May |', '| (proposed) |');

    expect(findingsOf(repository({ discovery }))).toEqual(['docs/architecture/discovery.md:14 error rule']);
  });

  it('keeps two terms apart by what their parentheses say', () => {
    const glossary = GLOSSARY.replace('| Place |', '| Order (verb) |').replace('| Order |', '| Order (noun) |');

    expect(findingsOf(repository({ ...ALL, glossary }))).toEqual([]);
  });
});

describe('drafts-check, the policies as they are written', () => {
  it.each([
    'chaque fois que Order placed, alors Reserve stock',
    "dès qu'Order placed, Reserve stock",
    'quand Order placed, Reserve stock',
  ])('follows the French policy "%s"', (policy) => {
    const discovery = DISCOVERY.replace('whenever Order placed, Reserve stock', policy);

    expect(findingsOf(repository({ ...ALL, discovery, 'context-map': NO_WAREHOUSE_ROW }))).toEqual([
      'docs/architecture/discovery.md:6 error policy',
    ]);
  });

  it('counts in one warning the policies whose command is no cell of the Command column', () => {
    const discovery = DISCOVERY.replace(
      'whenever Order placed, Reserve stock',
      'chaque fois que Commande passée, Facturer; Reserve stock',
    );

    const result = cli(repository({ ...ALL, discovery }), 'drafts-check');

    expect(result.code).toBe(0);

    expect(result.stdout).toContain(
      'docs/architecture/discovery.md:6  warning  1 policy is not followed, their command being no cell of the Command column: "chaque fois que Commande passée, Facturer" (line 1).',
    );
  });
});

describe('drafts-check, where it reads', () => {
  it('reads the drafts of the root of a project from a folder under it', () => {
    const root = tempDir('drafts-check-root');

    write(root, 'ddd-ts-kit.config.json', '{}');
    write(root, 'src/main.ts', '');

    for (const [name, text] of Object.entries(ALL)) {
      write(root, `${DIR}/${name}.md`, text);
    }

    const result = cli(`${root}/src`, 'drafts-check');

    expect(result.code).toBe(0);
    expect(result.stdout).toBe('No problem found in discovery.md, contexts.md, glossary.md, context-map.md.');
  });
});
