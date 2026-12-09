import { beforeAll, describe, expect, it } from 'vitest';
import { cli, tempDir } from './helpers';
import { commitFiles } from './support/commit-files';
import { git } from './support/git';
import { jsonAt } from './support/json-at';

const CONFIG = JSON.stringify({ contexts: { billing: { classification: 'core' } } });

const SLICES = `# Slices

| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |
|---|---|---|---|---|---|---|---|
| M1.01 | billing | skeleton | Invoice | \`generate aggregate billing Invoice\` | | conductor | done |
| M1.02 | billing | slice | Issue invoice | \`generate command billing IssueInvoice --aggregate Invoice --permission invoice.issue\` | M1.01 | billing | todo |
| US2.01 | billing | slice | Cancel invoice | \`generate command billing CancelInvoice --aggregate Invoice --permission invoice.cancel\` | M1.02 | billing | in progress |
`;

const SPEC = 'src/contexts/billing/test/unit/invoice.aggregate.spec.ts';
const REVIEW = 'docs/architecture/reviews/invoices.md';
const INVOICE = 'src/contexts/billing/domain/aggregates/invoice.aggregate.ts';
const LONG = 'name the total after its term: the glossary says amount due, the code says total.';

/** M1 and US2 open in billing, with two remarks that name a row of M1, a test nobody owns and a marker of US2. */
function twoStories(): string {
  const root = tempDir('story-check-brief');

  git(root, 'init', '--quiet');

  commitFiles(root, {
    message: 'chore: plan the slices',
    files: {
      'ddd-ts-kit.config.json': CONFIG,
      'docs/architecture/slices.md': SLICES,
      [SPEC]: "it.todo('refuses an invoice without lines');\n",
      [REVIEW]: `# Invoices\n\n- TODO(review): #M1.01 ${LONG}\n- TODO(review): #M1.01 round a total once.\n`,
      [INVOICE]: 'export class Invoice {\n  // TODO(domain): #US2.01 the reason of a cancellation.\n}\n',
    },
  });

  return root;
}

describe('story-check --brief', () => {
  let root: string;

  beforeAll(() => {
    root = twoStories();
  });

  it('prints each marker as todo --brief does, why a group is its own once, and a row not done without its title', () => {
    const brief = cli(root, 'story-check', 'M1', '--brief');
    const gist = `${REVIEW}:3  #M1.01 name the total after its term\n`;

    expect(brief.code).toBe(1);
    expect(brief.stdout).toContain(`  names #M1.01:\n    ${gist}    ${REVIEW}:4  #M1.01 round a total once\n`);

    expect(brief.stdout).toContain(
      `  may belong to open US2:\n    ${SPEC}:1  it.todo  refuses an invoice without lines\n`,
    );

    expect(brief.stdout).toContain('  #M1.02 billing: todo\n');
    expect(cli(root, 'todo', '--brief').stdout).toContain(gist);

    const whole = cli(root, 'story-check', 'M1').stdout;

    expect(whole).toContain(`  names #M1.01:\n    ${REVIEW}:3  #M1.01 ${LONG}\n`);
    expect(whole).toContain('  #M1.02 billing "Issue invoice": todo\n');
    expect(whole.length).toBeGreaterThan(brief.stdout.length);
  });

  it('groups the markers in --json by kind and reason, where --json alone keeps each whole', () => {
    const json = cli(root, 'story-check', 'M1', '--brief', '--json').json();

    expect(jsonAt(json, 'brief')).toBe(true);
    expect(jsonAt(json, 'canClose')).toBe(false);
    expect(jsonAt(json, 'open')).toEqual([{ id: 'M1.02', context: 'billing', status: 'todo' }]);

    expect(jsonAt(json, 'markers')).toEqual([
      {
        kind: 'review',
        why: 'names #M1.01',
        sharedWith: [],
        fix: expect.stringContaining('handle it in a slice'),
        markers: [
          { file: REVIEW, line: 3, gist: '#M1.01 name the total after its term' },
          { file: REVIEW, line: 4, gist: '#M1.01 round a total once' },
        ],
      },
    ]);

    expect(jsonAt(json, 'unattributed', '0')).toMatchObject({
      kind: 'test',
      sharedWith: ['US2'],
      markers: [{ file: SPEC, line: 1, gist: 'refuses an invoice without lines' }],
    });

    expect(jsonAt(json, 'others')).toEqual({ count: 1, stories: ['US2'] });

    const whole = cli(root, 'story-check', 'M1', '--json').json();

    expect(jsonAt(whole, 'markers', '0')).toMatchObject({
      file: REVIEW,
      line: 3,
      text: `#M1.01 ${LONG}`,
      why: 'names #M1.01',
    });

    expect(jsonAt(whole, 'others', '0')).toMatchObject({ file: INVOICE, line: 2 });
  });
});
