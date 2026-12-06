import { describe, expect, it } from 'vitest';
import { cli } from './helpers';
import { ALL, CONTEXTS, DISCOVERY, GLOSSARY, MAP, findingsOf, repository } from './support/drafts-fixtures';

describe('drafts-check, the timeline and the contexts', () => {
  it('refuses a line of the timeline owned by no context or by two, and a number that is no line', () => {
    const contexts = (warehouse: string): string =>
      `${CONTEXTS.replace('| 1, 4 |', '| 1, 3 |').replace('| 2 | logistics |', `| ${warehouse} | logistics |`)}| shipping | generic | Ships. | most of them | logistics |\n`;

    const root = repository({ ...ALL, contexts: contexts('') });
    const result = cli(root, 'drafts-check');

    expect(result.code).toBe(1);

    expect(result.stdout).toBe(
      [
        'docs/architecture/discovery.md:7  error  line 2 of the timeline (Stock reserved) is owned by no context of docs/architecture/contexts.md.',
        '  fix: Add 2 to the Owns cell of the context whose language it speaks.',
        'docs/architecture/discovery.md:8  error  line 3 of the timeline (Invoice issued) is owned by 2 contexts: ordering, billing.',
        '  fix: Keep 3 in the Owns cell of one of them, the one whose rules decide it.',
        'docs/architecture/contexts.md:8  warning  The Owns cell of shipping ("most of them") cannot be read as lines of the timeline.',
        '  fix: Write the ids of the # column of the timeline it owns, joined by commas and ranges: 1 to 4, 9, 15b.',
        'docs/architecture/contexts.md:8  warning  The context shipping has no section ## shipping in docs/architecture/glossary.md.',
        '  fix: Write its terms under ## shipping: one row per noun, verb, fact and role of its lines of the timeline.',
        '',
        '2 errors, 2 warnings in discovery.md, contexts.md, glossary.md, context-map.md.',
      ].join('\n'),
    );

    expect(findingsOf(repository({ ...ALL, contexts: contexts('2-9') }))).toEqual([
      'docs/architecture/discovery.md:8 error ownership',
      'docs/architecture/contexts.md:6 error ownership',
      'docs/architecture/contexts.md:8 warning ownership',
      'docs/architecture/contexts.md:8 warning glossary',
    ]);
  });

  it('reads a line without a domain event as owning nothing, and ranges written with to', () => {
    const contexts = CONTEXTS.replace('| 1, 4 |', '| 1 |').replace('| 2 |', '| 2 to 2 |');

    expect(findingsOf(repository({ ...ALL, contexts }))).toEqual([]);
  });

  it('refuses a policy between two contexts with no row of the context map, in either direction', () => {
    const map = MAP.replace(/\| warehouse \| ordering .*\n/, '');
    const result = cli(repository({ ...ALL, 'context-map': map }), 'drafts-check');

    expect(result.code).toBe(1);

    expect(result.stdout).toContain(
      'docs/architecture/discovery.md:6  error  The policy "whenever Order placed, Reserve stock" goes from ordering to warehouse, and docs/architecture/context-map.md has no row between them.\n  fix: Add a row to docs/architecture/context-map.md with warehouse downstream of ordering, its pattern and what crosses, or move one of the two lines into the other context.',
    );

    const reversed = `${map}| ordering | warehouse | customer-supplier | the stock | ordering asks |\n`;

    expect(findingsOf(repository({ ...ALL, 'context-map': reversed }))).toEqual([]);
  });

  it('follows a policy written on another line, in clauses, and leaves alone a command the timeline does not have', () => {
    const discovery = DISCOVERY.replace('whenever Order placed, Reserve stock', 'notify the shop')
      .replace('| Invoice issued | |', '| Invoice issued | whenever Order placed, then Issue invoice; Reserve stock |')
      .replace('| Stock reserved | |', '| Stock reserved | whenever Stock reserved, Place order |');

    const map = `${MAP.replace(/\| warehouse \| ordering .*\n/, '').replace(/\| billing \| ordering .*\n/, '')}| warehouse | billing | conformist | x | y |\n`;

    expect(findingsOf(repository({ ...ALL, discovery, 'context-map': map }))).toEqual([
      'docs/architecture/discovery.md:6 warning policy',
      'docs/architecture/discovery.md:7 error policy',
      'docs/architecture/discovery.md:8 error policy',
      'docs/architecture/discovery.md:8 error policy',
    ]);
  });
});

describe('drafts-check, the rules and the hot spots', () => {
  it('refuses a rule without its accepted or refused example, and warns of one still proposed', () => {
    const discovery = DISCOVERY.replace(
      '| An order cannot be paid twice |',
      [
        '| A shop orders one product at least | an order of 2 chairs (proposed) | - |',
        '| | an order of 3 chairs | an empty order |',
        '| A refund needs a reason | TBD | a refund of 3 May without reason (Proposed). |',
        '| | | |',
        '| An order cannot be paid twice |',
      ].join('\n'),
    );

    const result = cli(repository({ ...ALL, discovery }), 'drafts-check');

    expect(result.code).toBe(1);

    expect(result.stdout).toContain(
      'discovery.md:14  error  The rule "A shop orders one product at least" has no refused example.',
    );

    expect(result.stdout).toContain(
      'discovery.md:14  warning  The accepted example of the rule "A shop orders one product at least" is still (proposed).',
    );

    expect(result.stdout).toContain('discovery.md:15  error  A row of the rules has no rule.');

    expect(result.stdout).toContain(
      'discovery.md:16  error  The rule "A refund needs a reason" has no accepted example.',
    );

    expect(findingsOf(repository({ ...ALL, discovery }))).toEqual([
      'docs/architecture/discovery.md:14 error rule',
      'docs/architecture/discovery.md:14 warning rule',
      'docs/architecture/discovery.md:15 error rule',
      'docs/architecture/discovery.md:16 error rule',
      'docs/architecture/discovery.md:16 warning rule',
    ]);
  });

  it('lists each open hot spot as a warning, with their count', () => {
    const discovery = `${DISCOVERY}- Can a shop cancel after payment? Sales.\n  more on it\n1. Who pays the delivery? Finance.\n`;
    const result = cli(repository({ discovery }), 'drafts-check');

    expect(result.code).toBe(0);

    expect(result.stdout).toBe(
      [
        'docs/architecture/discovery.md:17  warning  Hot spot 1 of 2, still open: Can a shop cancel after payment? Sales.',
        '  fix: The owner decides whether it blocks the next step: answer it in the drafts, or keep it open on purpose.',
        'docs/architecture/discovery.md:19  warning  Hot spot 2 of 2, still open: Who pays the delivery? Finance.',
        '  fix: The owner decides whether it blocks the next step: answer it in the drafts, or keep it open on purpose.',
        '',
        '0 errors, 2 warnings in discovery.md.',
      ].join('\n'),
    );

    expect(findingsOf(repository({ discovery: `${DISCOVERY}- None.\n` }))).toEqual([]);
  });
});

describe('drafts-check, the glossary and the context map', () => {
  it('refuses a term given twice in one section, and warns of a context without its section', () => {
    const glossary = GLOSSARY.replace(
      '| Place | To submit an order | |',
      '| Place | To submit an order | |\n| `order` | A line of a list | |',
    ).replace(/## billing[\s\S]*$/, '');

    const result = cli(repository({ ...ALL, glossary }), 'drafts-check');

    expect(result.code).toBe(1);

    expect(result.stdout).toContain(
      'docs/architecture/glossary.md:8  error  The term "`order`" is given twice in the section ordering, here and on line 6.',
    );

    expect(findingsOf(repository({ ...ALL, glossary }))).toEqual([
      'docs/architecture/contexts.md:7 warning glossary',
      'docs/architecture/glossary.md:8 error glossary',
    ]);

    expect(findingsOf(repository({ discovery: DISCOVERY, glossary }))).toEqual([
      'docs/architecture/glossary.md:8 error glossary',
    ]);
  });

  it('refuses a context the glossary or the context map names that contexts.md does not hold', () => {
    const glossary = `${GLOSSARY}\n## shipping\n| Term | Meaning |\n|---|---|\n| Parcel | What leaves |\n`;
    const map = `${MAP}| shipping | ordering | conformist | the orders | it follows |\n`;
    const result = cli(repository({ ...ALL, glossary, 'context-map': map }), 'drafts-check');

    expect(result.code).toBe(1);

    expect(result.stdout).toContain(
      'docs/architecture/glossary.md:19  error  "shipping" is no context of docs/architecture/contexts.md.\n  fix: Name one of its contexts (ordering, warehouse, billing), or add the context to docs/architecture/contexts.md first.',
    );

    expect(findingsOf(repository({ contexts: CONTEXTS, glossary, 'context-map': map }))).toEqual([
      'docs/architecture/glossary.md:19 error context-name',
      'docs/architecture/context-map.md:6 error context-name',
    ]);
  });

  it('refuses a cycle of the context map, of two contexts or longer', () => {
    const two = `${MAP}| ordering | billing | customer-supplier | the invoices | ordering shows them |\n`;
    const result = cli(repository({ 'context-map': two }), 'drafts-check');

    expect(result.code).toBe(1);

    expect(result.stdout).toContain(
      'docs/architecture/context-map.md:5  error  The context map closes a cycle, each downstream of the next: ordering -> billing -> ordering.',
    );

    const three = `${MAP}| ordering | shipping | conformist | x | y |\n| shipping | warehouse | conformist | x | y |\n| billing | billing | conformist | x | y |\n`;

    expect(findingsOf(repository({ 'context-map': three }))).toEqual([
      'docs/architecture/context-map.md:7 error cycle',
      'docs/architecture/context-map.md:8 error cycle',
    ]);
  });
});
