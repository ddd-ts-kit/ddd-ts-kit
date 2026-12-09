import { beforeAll, describe, expect, it } from 'vitest';
import { cli, exists, read, write } from './helpers';
import { commitFiles } from './support/commit-files';
import { committedProject } from './support/committed-project';
import { git } from './support/git';
import { jsonAt } from './support/json-at';

const HEADER =
  '| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |\n|---|---|---|---|---|---|---|---|\n';

const ONE_FILE = 'docs/architecture/slices.md';
const US2 = 'docs/architecture/slices/US2.md';
const US3 = 'docs/architecture/slices/US3.md';
const M0 = 'docs/architecture/slices/archive/M0.md';

/** The plan of one story: its title, its table, its rule lines. */
function plan(code: string, rows: readonly string[], rules: readonly string[] = []): string {
  return `# ${code}\n\n${HEADER}${rows.map((row) => `${row}\n`).join('')}${rules.length === 0 ? '' : `\n## Rules\n\n${rules.join('\n')}\n`}`;
}

/** `| <id> | billing | slice | <slice> | `generate command billing <slice> --public <terms>` | <dependsOn> | billing | <status> |` */
function row(id: string, slice: string, { dependsOn = '', status = 'todo', terms = '' } = {}): string {
  const command = `generate command billing ${slice} --public${terms === '' ? '' : ` ${terms}`}`;

  return `| ${id} | billing | slice | ${slice} | \`${command}\` | ${dependsOn} | billing | ${status} |`;
}

/** The words of the glossary a cancellation needs. */
const CANCEL_TERMS = '--term "Cancel=Withdraw an invoice before it is paid" --term "Invoice=What a customer owes"';

/**
 * A plan in three places: M1 in the one file of before (its rows done), US2 and US3 in files of
 * their own, M0 in the archive. US2.01 waits for an archived row, US3 for a row of the one file.
 */
function plannedProject(): string {
  const root = committedProject('desk', '--context', 'billing:core');

  commitFiles(root, {
    message: 'docs: the plan in three places',
    files: {
      [ONE_FILE]: `# Slices\n\nThe plan of the milestones.\n\n${HEADER}${row('M1.01', 'IssueInvoice', { status: 'done' })}\n\n## Rules per slice\n\n- #M1.01: an invoice has one line at least, see [the review](reviews/invoices.md).\n`,
      [US2]: plan(
        'US2',
        [row('US2.01', 'CancelInvoice', { dependsOn: 'M0.01', terms: CANCEL_TERMS })],
        ['- #US2.01: refuses a paid invoice.'],
      ),
      'docs/architecture/slices/US2.fr.md': plan('US2', [row('US2.99', 'AnnulerFacture')]),
      [US3]: plan('US3', [row('US3.01', 'RefundInvoice', { dependsOn: 'M1.01', status: 'done' })]),
      [M0]: plan('M0', [row('M0.01', 'OpenLedger', { status: 'done' })]),
    },
  });

  return root;
}

describe('the plan in a file per story, slices.md beside them, the archive apart', () => {
  let root: string;

  beforeAll(() => {
    root = plannedProject();
  });

  it('status reads slices.md and every file of slices/ as one plan, without the archive nor a translation', () => {
    const slices = jsonAt(cli(root, 'status', '--json').json(), 'slices');

    expect(jsonAt(slices, 'files')).toEqual([ONE_FILE, US2, US3]);

    expect(jsonAt(slices, 'rows')).toEqual([
      expect.objectContaining({ id: 'M1.01', status: 'done' }),
      expect.objectContaining({ id: 'US2.01', ready: 'trunk', waitingFor: [] }),
      expect.objectContaining({ id: 'US3.01' }),
    ]);

    expect(jsonAt(slices, 'duplicates')).toEqual([]);
  });

  it('status --archived lists the rows of the archive too', () => {
    const slices = jsonAt(cli(root, 'status', '--archived', '--json').json(), 'slices');

    expect(jsonAt(slices, 'files')).toEqual([ONE_FILE, US2, US3, M0]);

    expect((jsonAt(slices, 'rows') as readonly { id: string }[]).map(({ id }) => id)).toEqual([
      'M1.01',
      'US2.01',
      'US3.01',
      'M0.01',
    ]);

    expect(cli(root, 'status', '--archived').stdout).toContain(
      'Slices (4 files of the plan, in docs/architecture/slices/): 4',
    );
  });

  it('plan-waves orders a row that waits for an archived row, and names the files it read', () => {
    const waves = cli(root, 'plan-waves', '--json');

    expect(waves.code).toBe(0);
    expect(jsonAt(waves.json(), 'file')).toBe('3 files of the plan, in docs/architecture/slices/');
    expect(JSON.stringify(jsonAt(waves.json(), 'waves'))).toContain('US2.01');
  });

  it('briefs a row of a story file with its rule line, the row it waits for read in the archive', () => {
    const scope = cli(root, 'worker-scope', 'billing', '--rows', 'US2.01', '--base', 'main', '--dry-run', '--json');

    expect(scope.code).toBe(0);

    expect(jsonAt(scope.json(), 'slices')).toEqual([
      expect.objectContaining({ id: 'US2.01', rules: 'refuses a paid invoice.' }),
    ]);

    expect(String(jsonAt(scope.json(), 'briefing'))).toContain(
      'Slices, in this order (rows of docs/architecture/slices/US2.md)',
    );
  });

  it('cited resolves an archived row, and refuses an id no file has', () => {
    expect(cli(root, 'cited', '--rows', 'M0.01', '--base', 'main', '--json').code).toBe(0);

    expect(cli(root, 'cited', '--rows', 'M9.01', '--base', 'main').stderr).toContain(
      'Row #M9.01 is not in the plan, its archive counted.',
    );
  });

  it('counts an id twice across the files of the plan and the archive, in status and in plan-waves', () => {
    const reused = plannedProject();

    write(reused, US2, plan('US2', [row('US2.01', 'CancelInvoice'), row('M0.01', 'OpenLedgerAgain')]));

    expect(jsonAt(jsonAt(cli(reused, 'status', '--json').json(), 'slices'), 'duplicates')).toEqual(['M0.01']);

    const waves = cli(reused, 'plan-waves', '--json');

    expect(waves.code).toBe(1);

    expect(jsonAt(waves.json(), 'problems')).toEqual([
      expect.objectContaining({ kind: 'duplicate-id', rows: ['M0.01'] }),
    ]);
  });
});

describe('story-check --archive, once a story can close', () => {
  it('moves the file of the story to the archive with git mv, for the commit of the caller', () => {
    const root = plannedProject();
    const check = cli(root, 'story-check', 'US3', '--archive');

    expect(check.code).toBe(0);

    expect(check.stdout).toContain(
      `Archived: moved ${US3} to docs/architecture/slices/archive/US3.md (git mv), in the working tree; commit the move with the close of the story.`,
    );

    expect(exists(root, US3)).toBe(false);
    expect(git(root, 'status', '--porcelain')).toContain(`R  ${US3} -> docs/architecture/slices/archive/US3.md`);
    expect(jsonAt(jsonAt(cli(root, 'status', '--json').json(), 'slices'), 'files')).toEqual([ONE_FILE, US2]);
  });

  it('reads only without --archive, then moves nothing of a story archived already', () => {
    const root = plannedProject();
    const read = cli(root, 'story-check', 'US3', '--json');

    expect(read.code).toBe(0);
    expect(jsonAt(read.json(), 'archive')).toBeUndefined();
    expect(exists(root, US3)).toBe(true);

    const archived = cli(root, 'story-check', 'M0', '--archive');

    expect(archived.code).toBe(0);
    expect(archived.stdout).not.toContain('Archived');
  });

  it('takes the rows of a story out of slices.md, with their rule lines, the links written from the archive', () => {
    const root = plannedProject();

    expect(cli(root, 'story-check', 'M1', '--archive').code).toBe(0);

    expect(read(root, 'docs/architecture/slices/archive/M1.md')).toBe(
      plan(
        'M1',
        [row('M1.01', 'IssueInvoice', { status: 'done' })],
        ['- #M1.01: an invoice has one line at least, see [the review](../../reviews/invoices.md).'],
      ),
    );

    expect(read(root, ONE_FILE)).toBe('# Slices\n\nThe plan of the milestones.\n');
    expect(cli(root, 'status', '--json').code).toBe(0);
  });
});

describe('apply-moves on a project whose plan is one file', () => {
  it('moves the rows of each story to its file, and leaves the rest of slices.md', () => {
    const root = committedProject('ledger', '--context', 'billing:core');

    write(
      root,
      ONE_FILE,
      `# Slices\n\nOwners are contexts.\n\n${HEADER}${row('M1.01', 'IssueInvoice', { status: 'done' })}\n${row('US2.01', 'CancelInvoice')}\n${row('7', 'Unnumbered')}\n\n## Rules per slice\n\n- #US2.01: refuses a paid invoice.\n`,
    );

    const doctor = cli(root, 'doctor', '--since', '0.121.0', '--json').json();

    expect(jsonAt(doctor, 'findings')).toContainEqual(
      expect.objectContaining({ name: 'plan-per-story', places: [`${ONE_FILE}:7`, `${ONE_FILE}:8`] }),
    );

    expect(cli(root, 'apply-moves', '--since', '0.121.0').stdout).toContain(`rewrite       ${US2}`);

    expect(read(root, 'docs/architecture/slices/M1.md')).toBe(
      plan('M1', [row('M1.01', 'IssueInvoice', { status: 'done' })]),
    );

    expect(read(root, US2)).toBe(plan('US2', [row('US2.01', 'CancelInvoice')], ['- #US2.01: refuses a paid invoice.']));
    expect(read(root, ONE_FILE)).toBe(`# Slices\n\nOwners are contexts.\n\n${HEADER}${row('7', 'Unnumbered')}\n`);
    expect(cli(root, 'apply-moves', '--since', '0.121.0').stdout).toContain('Nothing to do');
  });
});
