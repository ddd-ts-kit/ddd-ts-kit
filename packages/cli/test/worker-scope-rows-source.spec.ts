import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { cli, write } from './helpers';
import { commitFiles } from './support/commit-files';
import { committedProject } from './support/committed-project';
import { git } from './support/git';
import { jsonAt } from './support/json-at';

const HEADER = `# Slices

| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |
|---|---|---|---|---|---|---|---|
`;

const ISSUE =
  '| 4.15 | billing | slice | Issue invoice | `generate command billing IssueInvoice --public` | | billing | todo |\n';

const REFUND =
  '| 7.01 | billing | slice | Refund invoice | `generate command billing RefundInvoice --public` | | billing | todo |\n';

const SERVICE = 'src/contexts/billing/domain/services/refund-basis.service.ts';
const REVIEW = 'docs/architecture/reviews/refunds.md';

let main: string;
let branch: string;

beforeAll(() => {
  main = committedProject('shop', '--context', 'billing:core');
  write(main, 'docs/architecture/slices.md', `${HEADER}${ISSUE}`);
  git(main, 'add', '--all');
  git(main, 'commit', '--quiet', '--message', 'docs: slices');

  commitFiles(main, {
    message: 'feat(billing): compute the refund basis',
    files: { [SERVICE]: 'export class RefundBasisService {}\n' },
  });

  commitFiles(main, { message: 'fix(billing): drop the refund basis service', files: { [SERVICE]: null } });
  branch = path.join(main, '.worktrees', 'refunds');
  git(main, 'worktree', 'add', '--quiet', '-b', 'refunds', branch);
  write(branch, REVIEW, '# Refunds\n\n## #7.01 Refund invoice\n\nCall `RefundBasisService` from the handler.\n');
  write(branch, 'docs/architecture/slices.md', `${HEADER}${ISSUE.replace('Issue invoice', 'Issue again')}${REFUND}`);
  git(branch, 'add', '--all');
  git(branch, 'commit', '--quiet', '--message', 'docs: the rows of the refunds');
});

function scopeOf(rows: string, ...flags: string[]) {
  return cli(main, 'worker-scope', 'billing', '--worktree', '.worktrees/refunds', '--rows', rows, ...flags);
}

describe('worker-scope --rows on a worktree that exists', () => {
  it('reads a row its branch wrote and the checkout of the conductor does not have yet, and says so', () => {
    const scope = scopeOf('7.01', '--json').json();

    expect(jsonAt(scope, 'slices')).toEqual([expect.objectContaining({ id: '7.01' })]);
    expect(jsonAt(scope, 'notes')).toContainEqual(expect.stringContaining('this checkout does not have #7.01 yet'));
  });

  it('checks the design of that row, read in the worktree too, against the base', () => {
    const scope = scopeOf('7.01', '--base', 'main', '--dry-run', '--json').json();

    expect(jsonAt(scope, 'citations')).toMatchObject({
      citations: [{ rows: ['7.01'], document: REVIEW, cited: 'RefundBasisService', state: 'removed' }],
    });
  });

  it('reads the checkout it runs in when that one has every row asked for', () => {
    const scope = scopeOf('4.15', '--json').json();

    expect(jsonAt(scope, 'slices')).toEqual([expect.objectContaining({ id: '4.15', slice: 'Issue invoice' })]);
    expect(JSON.stringify(jsonAt(scope, 'notes'))).not.toContain('Rows read from');
  });

  it('refuses the row neither has, by the file it read', () => {
    const refused = scopeOf('7.01,9.99');

    expect(refused.code).toBe(2);
    expect(refused.stderr).toContain('Row #9.99 is not in docs/architecture/slices.md of the worktree');
    expect(refused.stderr).toContain('--worktree <its path>');
  });

  it('refuses a row no file has from the checkout it runs in', () => {
    const refused = scopeOf('9.99');

    expect(refused.code).toBe(2);
    expect(refused.stderr).toContain('Row #9.99 is not in docs/architecture/slices.md.');
  });
});
