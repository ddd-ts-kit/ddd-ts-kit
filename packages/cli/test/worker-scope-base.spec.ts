import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { cli, read, write } from './helpers';
import { committedProject } from './support/committed-project';
import { git } from './support/git';
import { jsonAt } from './support/json-at';

const SLICES = `# Slices

| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |
|---|---|---|---|---|---|---|---|
| 4.14 | billing | slice | Draft invoice | \`generate command billing DraftInvoice --public\` | | billing | done |
| 4.15 | billing | slice | Issue invoice | \`generate command billing IssueInvoice --public\` | | billing | todo |
| 4.16 | billing | slice | Cancel invoice | \`generate command billing CancelInvoice --public\` | | billing | todo |
| D4.01 | billing | slice | Refund invoice | \`generate command billing RefundInvoice --public\` | | billing | todo |
| 5.01 | shipping | slice | Ship | \`generate command shipping Ship --public\` | | shipping | todo |
| 5.02 | shipping | slice | Return | \`generate command shipping Return --public\` | | shipping | todo |
| 5.02 | shipping | slice | Return again | \`generate command shipping ReturnAgain --public\` | | shipping | todo |

Rules by slice

- #4.15: refuses an invoice without lines
- #4.15: refuses an invoice of a closed account
- #D4.01: refuses a refund above the amount paid
- 5.01: ships a paid order only
`;

let root: string;

beforeAll(() => {
  root = committedProject('shop', '--context', 'billing:core', '--context', 'shipping:supporting');
  write(root, 'docs/architecture/slices.md', SLICES);
  git(root, 'add', '--all');
  git(root, 'commit', '--quiet', '--message', 'docs: slices');
});

describe('worker-scope --rows', () => {
  it('briefs the rows asked for, in that order, ids kept as text, with the rules written under the tables', () => {
    const scope = cli(root, 'worker-scope', 'billing', '--rows', 'D4.01, #4.15', '--dry-run', '--json').json();
    const briefing = String(jsonAt(scope, 'briefing'));

    expect(jsonAt(scope, 'slices')).toEqual([
      expect.objectContaining({ id: 'D4.01', rules: 'refuses a refund above the amount paid' }),
      expect.objectContaining({
        id: '4.15',
        rules: 'refuses an invoice without lines; refuses an invoice of a closed account',
      }),
    ]);

    expect(briefing).toContain(
      '- #4.15 Issue invoice: `generate command billing IssueInvoice --public` ; rules: refuses an invoice without lines; refuses an invoice of a closed account',
    );

    expect(briefing).not.toContain('Cancel invoice');
    expect(briefing.indexOf('#D4.01')).toBeLessThan(briefing.indexOf('#4.15'));
  });

  it('reads a rule line written without the #', () => {
    const scope = cli(root, 'worker-scope', 'shipping', '--rows', '5.01', '--dry-run', '--json').json();

    expect(jsonAt(scope, 'slices')).toEqual([
      expect.objectContaining({ id: '5.01', rules: 'ships a paid order only' }),
    ]);
  });

  it('leaves the rules out of a row that has none, instead of a placeholder', () => {
    const briefing = String(
      jsonAt(cli(root, 'worker-scope', 'billing', '--rows', '4.16', '--dry-run', '--json').json(), 'briefing'),
    );

    expect(briefing).toContain('- #4.16 Cancel invoice: `generate command billing CancelInvoice --public`\n');
    expect(briefing).not.toContain('<invariants and failures by name>');
  });

  it('refuses a row the file does not have, a row of another context and a row numbered twice', () => {
    const unknown = cli(root, 'worker-scope', 'billing', '--rows', '4.1', '--dry-run');
    const other = cli(root, 'worker-scope', 'billing', '--rows', '5.01', '--dry-run');
    const twice = cli(root, 'worker-scope', 'shipping', '--rows', '5.02', '--dry-run');

    expect(unknown.code).toBe(2);
    expect(unknown.stderr).toContain('Row #4.1 is not in the plan.');
    expect(other.code).toBe(2);
    expect(other.stderr).toContain('Row #5.01 is owned by shipping, not by billing.');
    expect(twice.code).toBe(2);
    expect(twice.stderr).toContain('Row #5.02 appears 2 times in the plan.');
  });

  it('notes a row already done, and a briefing of more rows than an agent holds', () => {
    const done = jsonAt(cli(root, 'worker-scope', 'billing', '--rows', '4.14', '--dry-run', '--json').json(), 'notes');
    const all = cli(root, 'worker-scope', 'billing', '--rows', '4.15,4.16,D4.01', '--dry-run', '--json').json();

    expect(done).toContainEqual(expect.stringContaining('Row #4.14 is marked done'));

    expect(jsonAt(all, 'notes')).toContainEqual(
      expect.stringContaining('3 rows in one briefing: an agent holds 2 at most'),
    );
  });

  it('briefs by default the first batch plan-waves cuts for the context, and names the next', () => {
    const scope = cli(root, 'worker-scope', 'billing', '--dry-run', '--json').json();

    expect(jsonAt(scope, 'slices')).toEqual([expect.objectContaining({ id: '4.15' })]);

    expect(jsonAt(scope, 'notes')).toContainEqual(
      "Briefed the first of 3 batches of billing still to do, one agent's work; the next: `npx ddd-ts-kit worker-scope billing --rows 4.16`, once this one is committed.",
    );
  });
});

describe('worker-scope --base', () => {
  it('cuts the worktree from the base and gives it as the trunk of the checks', () => {
    git(root, 'branch', 'release', 'HEAD');
    git(root, 'commit', '--quiet', '--allow-empty', '--message', 'chore: ahead of release');

    const scope = cli(root, 'worker-scope', 'billing', '--base', 'release', '--no-install', '--json');
    const worktree = String(jsonAt(scope.json(), 'worktree'));

    expect(scope.code).toBe(0);
    expect(scope.json()).toMatchObject({ trunk: 'release', created: true });
    expect(git(worktree, 'rev-parse', 'HEAD')).toBe(git(root, 'rev-parse', 'release'));
    expect(String(jsonAt(scope.json(), 'briefing'))).toContain('`npx ddd-ts-kit verify-slice billing --since release`');
  });

  it('reads a base whose name starts with a dash as the commit it names, never as an option of git', () => {
    git(root, 'update-ref', 'refs/heads/-x', 'HEAD');
    git(root, 'branch', 'build/shipping', 'HEAD');

    const scope = cli(root, 'worker-scope', 'shipping', '--base=-x', '--dry-run', '--json');

    git(root, 'branch', '--delete', 'build/shipping');
    git(root, 'update-ref', '-d', 'refs/heads/-x');

    expect(scope.stderr).toBe('');
    expect(scope.code).toBe(0);
    expect(scope.json()).toMatchObject({ trunk: '-x' });
  });

  it('refuses a base that names no commit', () => {
    const refused = cli(root, 'worker-scope', 'shipping', '--base', 'origin/nowhere', '--dry-run');

    expect(refused.code).toBe(2);
    expect(refused.stderr).toContain('error: origin/nowhere is not a commit of this repository.');
  });

  it('refuses a worktree that exists and does not contain the base, and keeps one that does', () => {
    const stale = cli(root, 'worker-scope', 'billing', '--no-install');

    expect(stale.code).toBe(2);

    expect(stale.stderr).toContain(
      'The branch build/billing does not contain main: its worker would build on a stale base.',
    );

    expect(cli(root, 'worker-scope', 'billing', '--base', 'release').code).toBe(0);
  });

  it('refuses a branch that exists without a worktree and does not contain the base', () => {
    git(root, 'branch', 'build/shipping', 'release');

    const refused = cli(root, 'worker-scope', 'shipping', '--dry-run');

    expect(refused.code).toBe(2);
    expect(refused.stderr).toContain('The branch build/shipping does not contain main');
  });

  it("refuses to take a worker's branch as the base when run from its worktree without --base", () => {
    const worktree = path.join(fs.realpathSync(root), '.worktrees', 'billing');

    expect(read(worktree, '.ddd-ts-kit/worker.json')).toContain('billing');

    const refused = cli(worktree, 'worker-scope', 'shipping', '--dry-run');

    expect(refused.code).toBe(2);
    expect(refused.stderr).toContain('is the worktree of a worker (.ddd-ts-kit/worker.json is present)');
    expect(refused.stderr).toContain('`--base <branch, tag or commit>`');
  });

  it('refuses a directory that exists and is not a worktree of the repository', () => {
    const elsewhere = path.join(path.dirname(root), 'elsewhere');

    fs.mkdirSync(elsewhere);

    const refused = cli(root, 'worker-scope', 'shipping', '--worktree', elsewhere, '--no-install');

    expect(refused.code).toBe(2);
    expect(refused.stderr).toContain(`${elsewhere} exists and is not a worktree of this repository.`);
    expect(refused.stderr).toContain('Pass another directory with --worktree <path>, or remove that one.');
  });

  it('says that git could not add the worktree when its branch is checked out elsewhere', () => {
    const refused = cli(root, 'worker-scope', 'shipping', '--branch', 'main', '--no-install');

    expect(refused.code).toBe(2);
    expect(refused.stderr).toContain('on the branch main.');
    expect(refused.stderr).toContain('a branch checked out elsewhere takes --branch <name>.');
  });
});
