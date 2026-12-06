import fs from 'node:fs';
import path from 'node:path';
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
| M1.05 | billing | slice | Void invoice | \`generate command billing VoidInvoice --public\` | M1.01 | billing | todo |
`;

const STORY_FILE = '.ddd-ts-kit/story.json';

const CANCELLED = 'feat(billing): cancel an invoice';

let root: string;
let issued: string;
let cancelled: string;
let voided: string;

/**
 * On the trunk, M1.01 is done and its commit cites it; the commit of M1.02 reached the trunk while
 * its row stayed in progress; M1.03 is cited only by a commit of the branch checked out; M1.04
 * only by a commit older than the slices file; M1.05 only on the branch release/x.
 */
beforeAll(() => {
  root = committedProject('shop', '--context', 'billing:core');
  commitFiles(root, {}, 'chore: an older numbering\n\nSlice: M1.04');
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

  onBranch(root, 'release/x', issued);

  voided = commitFiles(
    root,
    { 'src/contexts/billing/void.ts': 'export const voided = 1;\n' },
    'feat(billing): void an invoice\n\nSlice: M1.05',
  );

  onBranch(root, 'main');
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

  it('leaves out a row done, a row cited only on another branch or before the slices file existed', () => {
    const text = cli(root, 'status').stdout;

    expect(text).not.toMatch(/#M1\.0[1345] is .* while the trunk cites it/);
  });

  it('gives each such row in --json, beside the rows that landed with a worker', () => {
    const slices = jsonAt(cli(root, 'status', '--json').json(), 'slices');

    expect(jsonAt(slices, 'citedOnTrunk')).toEqual([
      {
        id: 'M1.02',
        status: 'in progress',
        file: 'docs/architecture/slices.md',
        commit: cancelled.slice(0, 7),
        subject: CANCELLED,
      },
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

  it('reads the base the worktree of a story records, not main', () => {
    write(root, STORY_FILE, JSON.stringify({ story: 'M1', base: 'release/x', branch: 'refunds' }));

    try {
      const text = cli(root, 'status').stdout;

      expect(text).toContain(`#M1.05 is todo while the trunk cites it in ${voided.slice(0, 7)}`);
      expect(text).not.toContain('#M1.02 is in progress while the trunk cites it');
    } finally {
      fs.rmSync(path.join(root, STORY_FILE));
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
