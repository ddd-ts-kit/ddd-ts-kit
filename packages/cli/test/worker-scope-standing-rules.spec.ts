import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { cli, write } from './helpers';
import { committedProject } from './support/committed-project';
import { git } from './support/git';
import { jsonAt } from './support/json-at';

let root: string;

beforeAll(() => {
  root = committedProject('shop', '--orm', 'prisma', '--context', 'billing:core');
});

/** The rules as the CLI holds them: its text output says each command in the dialect of the package manager. */
function standingRules(project: string, ...flags: readonly string[]): string {
  return String(
    jsonAt(cli(project, 'worker-scope', 'billing', '--standing-rules', ...flags, '--json').json(), 'standingRules'),
  );
}

describe('worker-scope --standing-rules', () => {
  it('prints what holds for every worker, for a reader without the instructions of the agent, and creates nothing', () => {
    const printed = cli(root, 'worker-scope', 'billing', '--standing-rules');

    expect(printed.code).toBe(0);
    expect(printed.stdout).toMatch(/^Standing rules of a worker of billing: /);
    expect(fs.existsSync(path.join(root, '.worktrees'))).toBe(false);
    expect(git(root, 'branch', '--list', 'build/billing').trim()).toBe('');
    expect(fs.existsSync(path.join(root, '.ddd-ts-kit/worker.json'))).toBe(false);
  });

  it('holds the scope in detail, with the models of the context on Prisma', () => {
    const rules = standingRules(root);

    expect(rules).toContain(
      '- You may write: src/contexts/billing/**, test/e2e/<use-case>.e2e.spec.ts of your slices (split by behaviour into\n' +
        '  test/e2e/<use-case>-<behaviour>.e2e.spec.ts when one grows long), and their helpers and worlds in\n' +
        '  test/e2e/support/billing/.',
    );

    expect(rules).toContain('- The models of your context are yours too: prisma/schema/billing.prisma.');
    expect(rules).toContain('column there and the mapper in the same commit; then `pnpm run db:client`.');
    expect(rules).toContain('Never `db:generate`: a changed stored state is');
    expect(rules).toContain('written by `npm run regenerate`, never by hand.');
    expect(rules).toContain('The others the conductor ran on your branch (`prepare-row`).');
    expect(rules).toContain('`npx ddd-ts-kit describe billing`. Then the `todos` places each generator prints.');
  });

  it('holds the steps of a slice, the formatter, the merge that stops, the budget and the report', () => {
    const rules = standingRules(root, '--base', 'main');

    expect(rules).toContain('`npx ddd-ts-kit verify-slice billing --base main` (regenerate, rules');
    expect(rules).toContain("findings listed apart are the trunk's");

    expect(rules).toContain(
      'one by one, never one it leaves out, and commit with the command it prints:\n`feat(billing): <slice in business words>` with the trailer `Slice: <row>`.',
    );

    expect(rules).toContain('Format with `npm run format`, then `npm run lint:fix`');
    expect(rules).toContain('never Prettier nor a bare `npx biome`');

    expect(rules).toContain(
      'To bring the trunk in: `npx ddd-ts-kit merge-trunk --trunk main` only, never `git merge` alone',
    );

    expect(rules).toContain('`git add` it, then `npx ddd-ts-kit merge-trunk --continue`');
    expect(rules).toContain('that a change of this branch broke is adapted in this branch');

    expect(rules).toContain(
      "Budget: one row is one agent's work, two at most. The guard counts your tool calls and warns you twice,",
    );

    expect(rules).toContain('you leave and your report are read by `worker-scope --resume`.');

    expect(rules).toContain(
      'Your report is your final message, in the form of the report below; never write a report file.',
    );

    expect(rules).toContain(
      '`npm run verify:affected` (the whole `verify` only where that script\nis missing) is green in the worktree',
    );

    expect(rules).not.toContain('`npm run verify`');
    expect(rules).toContain('each marked blocking (a slice cannot be finished');

    expect(rules).toContain(
      'A remark you leave for later is written `TODO(review): #<row id> <remark>`, its row first',
    );

    expect(rules).toContain('stops the work until it is put back as the guard says, with the command it names.');
  });

  it('names the trunk --base gives, else the base of the worker of this worktree, else its place', () => {
    const unnamed = cli(root, 'worker-scope', 'billing', '--standing-rules', '--json').json();

    expect(unnamed).toMatchObject({ context: 'billing', trunk: '<trunk>' });
    expect(String(jsonAt(unnamed, 'standingRules'))).toContain('`npx ddd-ts-kit merge-trunk --trunk <trunk>` only');

    write(root, '.ddd-ts-kit/worker.json', '{ "context": "billing", "base": "origin/main" }\n');

    expect(cli(root, 'worker-scope', 'billing', '--standing-rules', '--json').json()).toMatchObject({
      trunk: 'origin/main',
    });

    expect(
      cli(root, 'worker-scope', 'billing', '--standing-rules', '--base', 'develop', '--json').json(),
    ).toMatchObject({ trunk: 'develop' });
  });

  it('refuses the options of the other forms of worker-scope, which it would ignore', () => {
    const beside = [
      ['--resume'],
      ['--here'],
      ['--rows', '2'],
      ['--worktree', '../elsewhere'],
      ['--branch', 'feature/billing'],
      ['--no-install'],
      ['--dry-run'],
      ['--fresh'],
    ];

    for (const [option = '', ...value] of beside) {
      const refused = cli(root, 'worker-scope', 'billing', '--standing-rules', option, ...value);

      expect(refused.code).toBe(2);
      expect(refused.stderr).toContain(`--standing-rules and ${option} exclude each other.`);
    }

    expect(fs.existsSync(path.join(root, '.worktrees'))).toBe(false);
  });

  it('leaves the line of the models out of a project on another ORM', () => {
    const drizzle = committedProject('desk', '--orm', 'drizzle', '--context', 'billing:core');

    expect(standingRules(drizzle)).not.toContain('prisma/schema');
  });
});
