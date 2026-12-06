import { beforeAll, describe, expect, it } from 'vitest';
import { cli, write } from './helpers';
import { committedProject } from './support/committed-project';
import { git } from './support/git';
import { initProject } from './support/init-project';
import { jsonAt } from './support/json-at';
import { commitFiles, onBranch } from './support/trunk-history';

const SLICES_FILE = 'docs/architecture/slices.md';

const SLICES = `# Slices

| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |
|---|---|---|---|---|---|---|---|
| M1.01 | billing | slice | Issue invoice | \`generate command billing IssueInvoice --public\` | | billing | done |
| M1.02 | billing | slice | Cancel invoice | \`generate command billing CancelInvoice --public\` | M1.01 | billing | in progress |
| M1.03 | billing | slice | Refund invoice | \`generate command billing RefundInvoice --public\` | M1.01 | billing | todo |
| M1.04 | billing | slice | Remind payer | \`generate command billing RemindPayer --public\` | M1.01 | billing | todo |
`;

const CANCELLED = 'feat(billing): cancel an invoice';

let root: string;
let issued: string;
let cancelled: string;

/**
 * On the trunk, M1.01 is done and its commit cites it; the commit of M1.02 reached the trunk while
 * its row stayed in progress; M1.03 is cited only by a commit of the branch checked out; M1.04 by none.
 */
beforeAll(() => {
  root = committedProject('shop', '--context', 'billing:core');
  write(root, SLICES_FILE, SLICES);
  commitFiles(root, {}, 'docs: slices');

  issued = commitFiles(
    root,
    { 'src/contexts/billing/issue.ts': 'export const issue = 1;\n' },
    'feat(billing): issue an invoice\n\nSlice: M1.01',
  );

  cancelled = commitFiles(
    root,
    { 'src/contexts/billing/cancel.ts': 'export const cancel = 1;\n' },
    `${CANCELLED}\n\nSlice: #M1.02`,
  );

  onBranch(root, 'refunds');

  commitFiles(
    root,
    { 'src/contexts/billing/refund.ts': 'export const refund = 1;\n' },
    'feat(billing): refund an invoice\n\nSlice: M1.03',
  );
});

describe('status, on a row not done that a commit of the trunk cites', () => {
  it('names the row, its status and the commit, with the fix', () => {
    const status = cli(root, 'status');

    expect(status.code).toBe(0);

    expect(status.stdout).toContain(
      `  #M1.02 is in progress while the trunk cites it in ${cancelled.slice(0, 7)} "${CANCELLED}": set it done in ${SLICES_FILE}, or say why it is not\n`,
    );
  });

  it('leaves out a row done, a row cited only on the current branch, and a row no commit cites', () => {
    const text = cli(root, 'status').stdout;

    expect(text).not.toMatch(/#M1\.0[134] is .* while the trunk cites it/);
  });

  it('gives each such row in --json, beside the rows that landed with a worker', () => {
    const slices = jsonAt(cli(root, 'status', '--json').json(), 'slices');

    expect(jsonAt(slices, 'citedOnTrunk')).toEqual([
      { id: 'M1.02', status: 'in progress', commit: cancelled.slice(0, 7), subject: CANCELLED },
    ]);

    expect(jsonAt(slices, 'landedNotDone')).toEqual([]);
  });

  it('reads the trunk on the remote first: a commit of the local main not on origin/main is not counted', () => {
    git(root, 'update-ref', 'refs/remotes/origin/main', issued);

    try {
      expect(cli(root, 'status').stdout).not.toContain('while the trunk cites it');

      git(root, 'update-ref', 'refs/remotes/origin/main', cancelled);

      expect(cli(root, 'status').stdout).toContain(
        `#M1.02 is in progress while the trunk cites it in ${cancelled.slice(0, 7)}`,
      );
    } finally {
      git(root, 'update-ref', '-d', 'refs/remotes/origin/main');
    }
  });
});

describe('status, in a project that git does not hold', () => {
  it('names no row the trunk cites, silently', () => {
    const plain = initProject('--context', 'billing:core');

    write(plain, SLICES_FILE, SLICES);

    const status = cli(plain, 'status');

    expect(status.code).toBe(0);
    expect(status.stdout).not.toContain('while the trunk cites it');
    expect(status.stderr).toBe('');
    expect(jsonAt(jsonAt(cli(plain, 'status', '--json').json(), 'slices'), 'citedOnTrunk')).toEqual([]);
  });
});
