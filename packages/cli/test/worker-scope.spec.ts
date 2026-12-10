import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cli, exists, read, write } from './helpers';
import { committedProject } from './support/committed-project';
import { git } from './support/git';
import { jsonAt } from './support/json-at';
import { type StubInstallers, stubInstallers } from './support/stub-installers';

const SLICES = `# Slices

| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |
|---|---|---|---|---|---|---|---|
| 1 | billing | skeleton | Invoice | \`generate aggregate billing Invoice\` | | conductor | done |
| 2 | billing | slice | Issue invoice | \`generate command billing IssueInvoice --aggregate Invoice --permission invoice.issue\` | 1 | billing | todo |
| 3 | billing | slice | Cancel invoice | \`generate command billing CancelInvoice --permission invoice.cancel\` | 1 | billing | done |
| 4 | shipping | slice | Ship | \`generate command shipping Ship --public\` | | shipping | todo |

## Milestone 2

| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |
|---|---|---|---|---|---|---|---|
| 5 | billing | slice | Refund invoice | \`generate command billing RefundInvoice --aggregate Invoice --permission invoice.refund\` | 2 | billing | todo |
`;

/** The scope of the worker of billing: the context the guard reads, then what `status --workers` shows, with the commit of its base. */
const BILLING_SCOPE = { context: 'billing', rows: ['2'], base: 'main', branch: 'build/billing' };

let root: string;
let worktree: string;
let installers: StubInstallers;

beforeAll(() => {
  installers = stubInstallers();
  root = committedProject('shop', '--context', 'billing:core', '--context', 'shipping:supporting');
  worktree = path.join(fs.realpathSync(root), '.worktrees', 'billing');
  write(root, 'docs/architecture/slices.md', SLICES);
});

afterAll(() => installers.restore());

describe('worker-scope', () => {
  it('refuses a context the config does not know', () => {
    const unknown = cli(root, 'worker-scope', 'catalog');

    expect(unknown.code).toBe(2);
    expect(unknown.stderr).toContain('Unknown context "catalog".');
  });

  it('with --dry-run says what it would do and creates nothing', () => {
    const planned = cli(root, 'worker-scope', 'billing', '--dry-run', '--json').json();

    expect(planned).toMatchObject({
      dryRun: true,
      context: 'billing',
      project: 'shop',
      branch: 'build/billing',
      trunk: 'main',
      created: true,
    });

    expect(fs.existsSync(worktree)).toBe(false);
    expect(git(root, 'branch', '--list', 'build/billing').trim()).toBe('');
  });

  it('creates the worktree in .worktrees/ of the project, on the branch build/<context>, with the scope of the worker', () => {
    const scope = cli(root, 'worker-scope', 'billing', '--json');

    expect(scope.code).toBe(0);
    expect(fs.realpathSync(String(jsonAt(scope.json(), 'worktree')))).toBe(worktree);

    expect(jsonAt(scope.json(), 'notes')).toContainEqual(
      expect.stringMatching(
        /^dependencies installed in the worktree with `pnpm install --frozen-lockfile` \([\d.]+ s\)\.$/,
      ),
    );

    expect(scope.json()).toMatchObject({
      created: true,
      branch: 'build/billing',
      trunk: 'main',
      scopeFile: path.join(String(jsonAt(scope.json(), 'root')), '.ddd-ts-kit/worker.json'),
    });

    expect(JSON.parse(read(worktree, '.ddd-ts-kit/worker.json'))).toEqual({
      ...BILLING_SCOPE,
      baseCommit: git(root, 'rev-parse', 'main').trim(),
    });

    expect(git(worktree, 'branch', '--show-current').trim()).toBe('build/billing');
    expect(exists(worktree, 'ddd-ts-kit.config.json')).toBe(true);
    // The clean install of the package manager of the project, pnpm by default.
    expect(installers.calls()).toEqual([`pnpm install --frozen-lockfile in ${worktree}`]);
    expect(exists(worktree, 'node_modules')).toBe(true);
  });

  it('leaves the scope file out of git: init ignores .ddd-ts-kit/', () => {
    expect(read(root, '.gitignore')).toContain('.ddd-ts-kit/\n');
    expect(git(worktree, 'status', '--porcelain').trim()).toBe('');
  });

  it('prints the briefing with the context, the project, the worktree, the branch and the trunk filled in', () => {
    const briefing = String(jsonAt(cli(root, 'worker-scope', 'billing', '--json').json(), 'briefing'));

    expect(briefing).toContain('You build the bounded context billing of shop.');
    expect(briefing).toMatch(/^Worktree: \/.*\.worktrees\/billing {3}Branch: build\/billing {3}Trunk: main$/m);

    expect(briefing).toContain(
      '- You may write: src/contexts/billing/**, test/e2e/<use-case>.e2e.spec.ts of your slices, and their helpers and\n' +
        '  worlds in test/e2e/support/billing/.',
    );

    expect(briefing).toContain(
      '- Nothing else: shared files (config, src/platform, src/main.ts, package.json, lockfile,\n' +
        '  migrations, docs/) and other contexts are refused by the guard. Report the need, do not work around it.',
    );

    expect(briefing).toContain('`npx ddd-ts-kit verify-slice billing --base main`');

    expect(briefing).toContain(
      'until it passes, then the commit it prints: `feat(billing): <slice in business words>`, trailer `Slice: <row>`.',
    );
  });

  it('keeps what varies and the commands of this worker, and leaves the standing rules to the agent', () => {
    const briefing = String(jsonAt(cli(root, 'worker-scope', 'billing', '--json').json(), 'briefing'));

    expect(briefing).toContain('Without node_modules: `pnpm install --frozen-lockfile`');
    expect(briefing).toContain('`npm run verify:affected` is green in the worktree');

    expect(briefing).toContain(
      '`npx ddd-ts-kit todo billing --brief` lists nothing but `TODO(review)` lines: the conductor follows those, leave them.',
    );

    expect(briefing).toContain(
      'Report: your final message, always, even when you stop early, in the form your instructions give.',
    );

    for (const standing of ['Budget:', 'Generators you may run:', '`npm run format`', 'db:generate', '--continue']) {
      expect(briefing).not.toContain(standing);
    }
  });

  it('names, for a reader without the instructions of the agent, the command that prints the standing rules', () => {
    const briefing = String(jsonAt(cli(root, 'worker-scope', 'billing', '--json').json(), 'briefing'));

    expect(briefing).toContain(
      'Not the `context-builder` agent (a developer, a session of another host)? The standing rules of a worker, which\n' +
        'that agent has in its instructions: `npx ddd-ts-kit worker-scope billing --standing-rules --base main`. Read them first.',
    );
  });
});

describe('worker-scope, the generators of a worker', () => {
  it('lists the generators that write nothing shared, from what each kind declares', () => {
    const scope = cli(root, 'worker-scope', 'billing', '--json').json();
    const generators = jsonAt(scope, 'generators');

    expect(generators).toEqual([
      'aggregate',
      'builder',
      'test-world',
      'entity',
      'value-object (in its own context)',
      'property (once fast-check is installed)',
      'vocabulary',
      'state-machine',
      'domain-event',
      'error (in its own context)',
      'domain-error (in its own context)',
      'domain-service',
      'command (on an aggregate that has its repository, without --grant)',
      'query (without --grant)',
      'port',
      'route',
      'controller',
      'file-upload (without --grant)',
      'route-group (without --role, or with a role the vocabulary already holds)',
      'guard',
      'representation',
      'form',
      'schema (in its own context: generate schema <context> <Name>)',
      'integration-handler',
      'erasure-handler',
      'event-handler',
      'projection',
      'background-job',
      'process',
      'acl',
      'e2e',
      'adapter (once the project has its first adapter)',
      'adr (without --deviation: a decision of its slices)',
    ]);

    expect(cli(root, 'worker-scope', 'billing', '--standing-rules').stdout).toContain(
      '- Generators you may run: aggregate, builder, test-world, entity, value-object (in its own context), property (once fast-check is installed), vocabulary,',
    );
  });
});

describe('worker-scope, on slices, an existing worktree and other places', () => {
  it('asks the worker to bring the trunk in with merge-trunk only', () => {
    const briefing = String(jsonAt(cli(root, 'worker-scope', 'billing', '--json').json(), 'briefing'));

    expect(briefing).toContain('To bring the trunk in: `npx ddd-ts-kit merge-trunk --trunk main` only.');
  });

  it('briefs the first batch of the context still to do, from every table of the file, and names the next', () => {
    const scope = cli(root, 'worker-scope', 'billing', '--json').json();

    expect(jsonAt(scope, 'slices')).toEqual([
      expect.objectContaining({ id: '2', slice: 'Issue invoice', owner: 'billing', status: 'todo' }),
    ]);

    expect(String(jsonAt(scope, 'briefing'))).toContain(
      '- #2 Issue invoice: `generate command billing IssueInvoice --aggregate Invoice --permission invoice.issue`\n',
    );

    expect(String(jsonAt(scope, 'briefing'))).not.toContain('Cancel invoice');

    expect(jsonAt(scope, 'notes')).toContainEqual(
      expect.stringContaining('`npx ddd-ts-kit worker-scope billing --rows 5`'),
    );
  });

  it('keeps the briefing of one row short: under 250 words, the line of a package manager other than npm apart', () => {
    const briefing = String(jsonAt(cli(root, 'worker-scope', 'billing', '--rows', '2', '--json').json(), 'briefing'));
    const dialect = briefing.split('\n').filter((line) => line.startsWith('This project runs on '));
    const words = (text: string): number => text.split(/\s+/).length;

    expect(dialect).toEqual([
      'This project runs on pnpm, and your instructions are written for npm: where they write `npm`, run `pnpm` (`pnpm run <script>`); where they write `npx`, `pnpm exec <bin>`.',
    ]);

    expect(words(briefing) - words(dialect.join(' '))).toBeLessThan(250);
    expect(words(briefing)).toBeLessThan(300);
  });

  it('prints the line of the package manager as it is, in the words of the project', () => {
    const printed = cli(root, 'worker-scope', 'billing', '--rows', '2').stdout;

    expect(printed).toContain(
      'where they write `npm`, run `pnpm` (`pnpm run <script>`); where they write `npx`, `pnpm exec <bin>`.',
    );

    expect(printed).toContain('`pnpm exec ddd-ts-kit worker-scope billing --standing-rules --base main`');
  });

  it('keeps a worktree that exists: it only writes the scope again and prints', () => {
    fs.rmSync(path.join(worktree, '.ddd-ts-kit'), { recursive: true });

    const again = cli(root, 'worker-scope', 'billing');

    expect(again.code).toBe(0);
    expect(again.stdout).toContain(`worktree kept: `);
    expect(again.stdout).toContain('You build the bounded context billing of shop.');

    expect(JSON.parse(read(worktree, '.ddd-ts-kit/worker.json'))).toMatchObject({
      context: 'billing',
      base: 'main',
      baseCommit: git(root, 'rev-parse', 'main').trim(),
    });
  });

  it('takes another directory and another branch, and names the upstream contracts', () => {
    const config = 'ddd-ts-kit.config.json';

    write(
      root,
      config,
      read(root, config).replace('"upstreams": []\n    }\n  }', '"upstreams": ["billing"]\n    }\n  }'),
    );

    const scope = cli(
      root,
      'worker-scope',
      'shipping',
      '--worktree',
      '../elsewhere',
      '--branch',
      'feature/shipping',
      '--json',
    ).json();

    expect(git(path.join(path.dirname(root), 'elsewhere'), 'branch', '--show-current').trim()).toBe('feature/shipping');
    expect(scope).toMatchObject({ branch: 'feature/shipping', created: true });

    expect(String(jsonAt(scope, 'briefing'))).toContain(
      'Contracts you consume (read-only): src/contexts/billing/published-language/',
    );
  });

  it('asks the worker for what exists: describe as text, and the todos each generator prints', () => {
    const briefing = String(jsonAt(cli(root, 'worker-scope', 'shipping', '--dry-run', '--json').json(), 'briefing'));

    expect(briefing).toContain('then `npx ddd-ts-kit describe shipping`.');
    expect(briefing).not.toContain('describe shipping --json');
    expect(briefing).toContain('src/contexts/shipping/CONTEXT.md above its `## Reference`, then');
  });

  it('says what to do outside a git repository', () => {
    const plain = path.join(path.dirname(root), 'plain');

    cli(plain, 'init', '--context', 'billing:core');

    const refused = cli(plain, 'worker-scope', 'billing');

    expect(refused.code).toBe(2);
    expect(refused.stderr).toContain('is not inside a git repository.');
  });

  it('says what to do in a repository without a commit', () => {
    const unborn = path.join(path.dirname(root), 'unborn');

    cli(unborn, 'init', '--context', 'billing:core');
    git(unborn, 'init', '--quiet', '--initial-branch', 'main');

    const refused = cli(unborn, 'worker-scope', 'billing');

    expect(refused.code).toBe(2);
    expect(refused.stderr).toContain('error: The repository has no commit yet.');
    expect(refused.stderr).toContain('fix: Commit the bootstrap first: a worktree is cut from a commit.');
  });
});
