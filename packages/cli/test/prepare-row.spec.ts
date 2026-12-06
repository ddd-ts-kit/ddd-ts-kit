import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { cellCommands } from '../src/prepare/cell-commands';
import { prepareRow } from '../src/prepare/prepare-row';
import { cli, exists, write } from './helpers';
import { committedProject } from './support/committed-project';
import { expectOk } from './support/expect-ok';
import { git } from './support/git';
import { withGitIdentity } from './support/git-identity';
import { initProject } from './support/init-project';
import { jsonAt } from './support/json-at';

/** The command of row 2 grants its permission to a role: it writes the roles of the platform, a shared file. */
const ISSUE =
  '`generate command billing IssueInvoice --aggregate Invoice --permission invoice.issue --grant accountant --term "Issue=Send an invoice to its customer"`';

const ROUTE = '`generate route billing IssueInvoice --method POST --path /invoices`';

const SLICES = `# Slices

| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |
|---|---|---|---|---|---|---|---|
| 1 | billing | skeleton | Invoice | \`generate aggregate billing Invoice\` then \`generate repository billing Invoice\` | | conductor | done |
| 2 | billing | slice | Issue invoice | ${ISSUE}; ${ROUTE} | 1 | billing | todo |
| 3 | billing | slice | Cancel invoice | \`generate command billing CancelInvoice --aggregate Invoice --permission invoice.cancel\` | 1 | billing | done |
| 4 | billing | slice | Pay invoice | fill \`PayInvoice\` by hand | 1 | billing | todo |
| 5 | billing | slice | Refund invoice | \`generate command billing RefundInvoice --aggregate Ghost --permission invoice.refund --term "Refund=Pay back"\` | 1 | billing | todo |
| 6 | billing | slice | Void invoice | \`generate command billing VoidInvoice --cwd /tmp --aggregate Invoice --permission invoice.void\` | 1 | billing | todo |
| 7 | billing | slice | Ship invoice | \`generate command shipping ShipInvoice --public\` | 1 | billing | todo |
| 8 | billing | slice | Reissue invoice | \`generate command billing ReissueInvoice --force --aggregate Invoice --permission invoice.reissue\` | 1 | billing | todo |
| 10 | billing | slice | Archive invoice | \`generate command billing ArchiveInvoice --aggregate Invoice --permission invoice.archive\` | 1 | billing | todo |
| 11 | ordering | slice | Place order | \`generate command ordering PlaceOrder --public\` | | ordering | todo |
`;

/** A slice row of billing, whose cell a case writes. */
const ROW = {
  id: '12',
  context: 'billing',
  kind: 'slice',
  slice: 'Twelve',
  startWith: '',
  dependsOn: [],
  owner: 'billing',
  status: 'todo',
};

const COMMAND_FILE = 'src/contexts/billing/application/commands/issue-invoice/issue-invoice.command.ts';

let root: string;
let worktree: string;

beforeAll(() => {
  withGitIdentity();
  root = committedProject('shop', '--context', 'billing:core');
  expectOk(cli(root, 'generate', 'aggregate', 'billing', 'Invoice', '--term', 'Invoice=What a customer owes'));
  expectOk(cli(root, 'generate', 'repository', 'billing', 'Invoice'));
  write(root, 'docs/architecture/slices.md', SLICES);
  git(root, 'add', '--all');
  git(root, 'commit', '--quiet', '--message', 'feat(billing): the invoice and its plan');
  expectOk(cli(root, 'worker-scope', 'billing', '--rows', '2,4,5,6,7,8', '--no-install'));
  worktree = path.join(fs.realpathSync(root), '.worktrees', 'billing');
});

describe('prepare-row', () => {
  it('runs the generators of the row in the worktree of its worker and commits them on its branch', () => {
    const before = git(worktree, 'rev-parse', 'HEAD').trim();
    const prepared = cli(root, 'prepare-row', '2', '--worktree', '.worktrees/billing');

    expect(prepared.code, prepared.stderr).toBe(0);
    expect(prepared.stdout).toMatch(/^row #2 prepared in .+\.worktrees\/billing \(branch build\/billing\): 2 commands/);
    expect(prepared.stdout).toContain('chore(billing): prepare row #2, Issue invoice');
    expect(exists(worktree, COMMAND_FILE)).toBe(true);
    expect(exists(root, COMMAND_FILE)).toBe(false);
    expect(git(worktree, 'status', '--porcelain').trim()).toBe('');
    expect(git(worktree, 'rev-list', '--count', `${before}..HEAD`).trim()).toBe('1');

    const committed = git(worktree, 'show', '--name-only', '--format=%s%n%b', 'HEAD');

    expect(committed).toMatch(/^chore\(billing\): prepare row #2, Issue invoice\n/);
    expect(committed).not.toContain('Slice:');
    expect(committed).toContain(COMMAND_FILE);
    expect(committed).toMatch(/src\/platform\/auth\/roles\//);
  });

  it('says nothing is left to generate when it runs again, and commits nothing', () => {
    const head = git(worktree, 'rev-parse', 'HEAD').trim();
    const again = cli(worktree, 'prepare-row', '2', '--json');

    expect(again.code, again.stderr).toBe(0);
    expect(again.json()).toMatchObject({ row: '2', context: 'billing', commit: null, files: [] });
    expect(String(jsonAt(again.json(), 'next'))).toContain('Nothing left to generate');
    expect(git(worktree, 'rev-parse', 'HEAD').trim()).toBe(head);

    expect(cli(worktree, 'prepare-row', '2').stdout).toContain('row #2: nothing left to generate in');
  });
});

describe('prepare-row, what it refuses in the project of the worker', () => {
  it('refuses a row the file does not have, with the rows it could prepare', () => {
    const unknown = cli(worktree, 'prepare-row', '9');

    expect(unknown.code).toBe(2);
    expect(unknown.stderr).toContain('No row of the plan has the id "9".');
    expect(unknown.stderr).toContain('2, 4, 5, 6');
  });

  it('refuses a row of another kind, and a row done', () => {
    const skeleton = cli(worktree, 'prepare-row', '1');

    expect(skeleton.code).toBe(2);
    expect(skeleton.stderr).toContain('Row #1 is a skeleton row: prepare-row prepares a slice row');

    const done = cli(worktree, 'prepare-row', '3');

    expect(done.code).toBe(2);
    expect(done.stderr).toContain('Row #3 is done: nothing is left to prepare.');
  });

  it('refuses a cell that is not a list of generate commands', () => {
    const prose = cli(worktree, 'prepare-row', '4');

    expect(prose.code).toBe(2);
    expect(prose.stderr).toContain('The Start with cell of row #4 is not a list of generate commands: "fill"');

    const elsewhere = cli(worktree, 'prepare-row', '6');

    expect(elsewhere.code).toBe(2);
    expect(elsewhere.stderr).toContain('names its own place (--cwd)');

    expect(cli(worktree, 'prepare-row', '7').stderr).toContain('writes in the context shipping, not billing.');

    expect(cli(worktree, 'prepare-row', '8').stderr).toContain(
      'writes over the files a worker filled, run again (--force)',
    );
  });

  it('takes a command of a kind that names no context, and one in the shared kernel', () => {
    const cell = '`generate adr "Round late fees"`, `generate value-object shared-kernel Money`';
    const commands = cellCommands({ ...ROW, startWith: cell });

    expect(commands.map(({ text }) => text)).toEqual([
      'generate adr "Round late fees"',
      'generate value-object shared-kernel Money',
    ]);
  });

  it('refuses a checkout that is not the worktree of the worker of the row', () => {
    const trunk = cli(root, 'prepare-row', '2');

    expect(trunk.code).toBe(2);
    expect(trunk.stderr).toContain('holds no scope of a worker (.ddd-ts-kit/worker.json)');
    expect(trunk.stderr).toContain('ddd-ts-kit worker-scope billing --rows 2` creates it');

    expect(cli(worktree, 'prepare-row', '11').stderr).toContain(
      'Row #11 is of the context ordering, and ' + worktree + ' is the worktree of the worker of billing.',
    );

    expect(cli(worktree, 'prepare-row', '10').stderr).toContain(
      'Row #10 is not among the rows of the worker in ' + worktree + ' (2, 4, 5, 6, 7, 8).',
    );
  });

  it('refuses a dirty worktree, naming what is uncommitted', () => {
    write(worktree, 'src/contexts/billing/notes.ts', 'export const note = 1;\n');

    const dirty = cli(worktree, 'prepare-row', '2');

    expect(dirty.code).toBe(2);
    expect(dirty.stderr).toContain('has uncommitted changes: src/contexts/billing/notes.ts.');

    fs.rmSync(path.join(worktree, 'src/contexts/billing/notes.ts'));
  });

  it('keeps nothing of a row whose command the generator refuses: the worktree is as it was', () => {
    const head = git(worktree, 'rev-parse', 'HEAD').trim();
    const refused = cli(worktree, 'prepare-row', '5', '--json');

    expect(refused.code).toBe(2);
    expect(String(jsonAt(refused.json(), 'error', 'message'))).toContain('`generate command billing RefundInvoice');
    expect(String(jsonAt(refused.json(), 'error', 'fix'))).toContain('Nothing was kept');
    expect(git(worktree, 'status', '--porcelain').trim()).toBe('');
    expect(git(worktree, 'rev-parse', 'HEAD').trim()).toBe(head);
  });

  it('refuses a call without an id, and a worktree that holds no project', () => {
    expect(cli(worktree, 'prepare-row').stderr).toContain('prepare-row needs the id of a row');

    const nowhere = cli(root, 'prepare-row', '2', '--worktree', 'missing');

    expect(nowhere.code).toBe(2);
    expect(nowhere.stderr).toContain('holds no ddd-ts-kit project');
  });

  it('leaves the worker its own generators: run again with --local-only, the command of the row writes nothing shared', () => {
    const local = cli(
      worktree,
      'generate',
      'command',
      'billing',
      'IssueInvoice',
      '--aggregate',
      'Invoice',
      '--permission',
      'invoice.issue',
      '--local-only',
    );

    expect(local.code, local.stderr).toBe(0);
    expect(git(worktree, 'status', '--porcelain').trim()).toBe('');
  });
});

describe('prepare-row, on a project of its own', () => {
  let bare: string;

  beforeAll(() => {
    bare = committedProject('bare', '--context', 'billing:core');
    write(bare, SCOPE_FILE, BILLING_SCOPE);
  });

  it('refuses a project without a slices table', () => {
    expect(cli(bare, 'prepare-row', '2').stderr).toContain(
      'No file of the plan, docs/architecture/slices/<code>.md (or docs/architecture/slices.md), has a slices table.',
    );
  });

  it('refuses an id two rows carry, and names no row when none is left to prepare', () => {
    commitSlices(bare, [row('7', 'done'), row('7', 'done')]);

    expect(cli(bare, 'prepare-row', '7').stderr).toContain('Two rows of the plan have the id "7".');
    expect(cli(bare, 'prepare-row', '#9').stderr).toContain('as the # column writes it: the plan has none.');
  });

  it('finds a row in the file of its story', () => {
    write(bare, 'docs/architecture/slices/US1.md', `# US1\n\n${HEADER}${row('US1.08', 'todo', 'fill it by hand')}`);
    git(bare, 'add', '--all');
    git(bare, 'commit', '--quiet', '--message', 'docs: the plan of US1');

    expect(cli(bare, 'prepare-row', 'US1.08').stderr).toContain('is not a list of generate commands');
  });

  it('refuses a cell that holds no command at all', () => {
    commitSlices(bare, [row('8', 'todo', '')]);

    expect(cli(bare, 'prepare-row', '8').stderr).toContain('is not a list of generate commands: "" holds none.');
  });

  it('keeps nothing when a command answers an exit code or throws, nor when the hook of the project refuses the commit', () => {
    commitSlices(bare, [row('8', 'todo')]);

    const writing = (code: number) => (argv: readonly string[]) => {
      write(String(argv.at(-1)), 'src/contexts/billing/prepared.ts', 'export {};\n');

      return code;
    };

    expect(() => prepareRow(bare, { id: '8', worktree: undefined, generate: writing(3) })).toThrow(/it exited 3\./);

    expect(() =>
      prepareRow(bare, {
        id: '8',
        worktree: undefined,
        generate: () => {
          throw new Error('the disk is full');
        },
      }),
    ).toThrow(/the disk is full/);

    const hook = path.join(bare, '.git', 'hooks', 'pre-commit');

    write(bare, '.git/hooks/pre-commit', '#!/bin/sh\necho "lint failed" >&2\nexit 1\n');
    fs.chmodSync(hook, 0o755);

    expect(() => prepareRow(bare, { id: '8', worktree: undefined, generate: writing(0) })).toThrow(
      /git refused the commit of the prepared row in .+: lint failed/,
    );

    fs.rmSync(hook);
    expect(git(bare, 'status', '--porcelain').trim()).toBe('');
  });

  it('refuses a project outside git', () => {
    const outside = initProject('--context', 'billing:core');

    write(outside, 'docs/architecture/slices.md', `${HEADER}${row('8', 'todo')}`);
    write(outside, SCOPE_FILE, BILLING_SCOPE);

    expect(cli(outside, 'prepare-row', '8').stderr).toContain('is not a git checkout with a commit');
  });
});

/** The scope of a worker of billing that lists no rows, as a file written by an older kit. */
const SCOPE_FILE = '.ddd-ts-kit/worker.json';
const BILLING_SCOPE = JSON.stringify({ context: 'billing' });

const HEADER =
  '| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |\n|---|---|---|---|---|---|---|---|\n';

function row(id: string, status: string, startWith = '`generate value-object billing Amount`'): string {
  return `| ${id} | billing | slice | Row ${id} | ${startWith} | | billing | ${status} |\n`;
}

function commitSlices(root: string, rows: readonly string[]): void {
  write(root, 'docs/architecture/slices.md', `${HEADER}${rows.join('')}`);
  git(root, 'add', '--all');
  git(root, 'commit', '--quiet', '--message', 'docs: the plan');
}
