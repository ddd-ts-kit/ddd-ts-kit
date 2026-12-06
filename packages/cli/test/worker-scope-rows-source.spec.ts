import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { cli, write } from './helpers';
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

let main: string;
let branch: string;

beforeAll(() => {
  main = committedProject('shop', '--context', 'billing:core');
  write(main, 'docs/architecture/slices.md', `${HEADER}${ISSUE}`);
  git(main, 'add', '--all');
  git(main, 'commit', '--quiet', '--message', 'docs: slices');
  branch = path.join(main, '.worktrees', 'refunds');
  git(main, 'worktree', 'add', '--quiet', '-b', 'refunds', branch);
  write(branch, 'docs/architecture/slices.md', `${HEADER}${ISSUE}${REFUND}`);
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

  it('reads the checkout it runs in when that one has every row asked for', () => {
    const scope = scopeOf('4.15', '--json').json();

    expect(jsonAt(scope, 'slices')).toEqual([expect.objectContaining({ id: '4.15' })]);
    expect(JSON.stringify(jsonAt(scope, 'notes'))).not.toContain('Rows read from');
  });

  it('refuses a row neither has, and names the worktree of a branch as where one is read', () => {
    const refused = scopeOf('7.01,9.99');

    expect(refused.code).toBe(2);
    expect(refused.stderr).toContain('Row #7.01 is not in docs/architecture/slices.md.');
    expect(refused.stderr).toContain('--worktree <its path>');
  });
});
