import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { parseConfig } from '../src/config';
import { ProjectFiles } from '../src/doctor/moves/project-files';
import { ProjectSource } from '../src/doctor/moves/project-source';
import type { UpgradeMove } from '../src/doctor/moves/upgrade-move';
import { UPGRADE_MOVES } from '../src/doctor/moves/upgrade-moves';
import { cli, read, REPO_ROOT, tempDir, write } from './helpers';
import { APPLY_MOVES_CASES as CASES } from './support/apply-moves-cases';
import { FORMER_PROJECT, LEFT_FILES, LEFT_PLACES, REWRITTEN_BY } from './support/apply-moves-project';
import { jsonAt } from './support/json-at';

const SINCE = ['--since', '0.114.1'];

const WITH_A_REWRITE = UPGRADE_MOVES.filter(({ rewrite }) => rewrite !== undefined);

function rewrittenBy({ rewrite }: UpgradeMove, file: string, text: string): string {
  return rewrite?.(new ProjectSource(file, text)) ?? text;
}

/** The places a move finds in one source alone. */
function placesIn({ places }: UpgradeMove, file: string, text: string): string[] {
  const root = tempDir('apply-moves');

  write(root, file, text);

  return places(new ProjectFiles(root, parseConfig({})));
}

function projectOf(...files: readonly Readonly<Record<string, string>>[]): string {
  const root = tempDir('apply-moves');

  for (const [file, content] of files.flatMap((written) => Object.entries(written))) {
    write(root, file, content);
  }

  return root;
}

/** What a run answers under `--json`. */
interface Report {
  readonly dryRun: boolean;
  readonly since: string;
  readonly rewritten: ReadonlyArray<{ readonly file: string; readonly moves: readonly string[] }>;
  readonly left: ReadonlyArray<{
    readonly name: string;
    readonly version: string;
    readonly toMove: string;
    readonly places: readonly string[];
    readonly rewritable: boolean;
  }>;
  readonly manual: readonly string[];
}

function reportOf(root: string, ...flags: string[]): Report {
  return cli(root, 'apply-moves', ...SINCE, ...flags, '--json').json() as Report;
}

/** The moves `doctor --since` still finds, each with its places. */
function movesLeft(root: string): Record<string, unknown> {
  const findings = jsonAt(cli(root, 'doctor', ...SINCE, '--json').json(), 'findings') as ReadonlyArray<{
    readonly area: string;
    readonly name: string;
    readonly places?: readonly string[];
  }>;

  return Object.fromEntries(findings.filter(({ area }) => area === 'move').map(({ name, places }) => [name, places]));
}

describe('the rewrites of the upgrade moves', () => {
  it('have cases each way for every move that carries one, and no other', () => {
    expect(Object.keys(CASES)).toEqual(WITH_A_REWRITE.map(({ name }) => name));
  });

  describe.each(WITH_A_REWRITE)('$name', (move) => {
    const { rewritten = [], left = [] } = CASES[move.name] ?? {};

    it.each(rewritten)('$what', ({ file, before, after }) => {
      expect(rewrittenBy(move, file, before)).toBe(after);
    });

    it.each(rewritten)('leaves no place of the move, and changes nothing the second time: $what', ({ file, after }) => {
      expect(placesIn(move, file, after)).toEqual([]);
      expect(rewrittenBy(move, file, after)).toBe(after);
    });

    it.each(left)('leaves $what', ({ file, text }) => {
      expect(rewrittenBy(move, file, text)).toBe(text);
    });
  });
});

describe('apply-moves, on a project written for 0.114.1', () => {
  let root: string;

  beforeAll(() => {
    root = projectOf(FORMER_PROJECT, LEFT_FILES);
  });

  it('writes nothing on a dry run, and says what it would rewrite and what it would leave', () => {
    const before = Object.keys({ ...FORMER_PROJECT, ...LEFT_FILES }).map((file) => read(root, file));
    const dry = cli(root, 'apply-moves', ...SINCE, '--dry-run');
    const report = reportOf(root, '--dry-run');

    expect(dry.code).toBe(0);

    expect(dry.stdout).toContain(
      'would rewrite src/billing/domain/events/invoice-paid.event.ts\n              domain-event-constructor',
    );

    expect(dry.stdout).toContain('\n\nLeft to you:\n  - ');
    expect(report.dryRun).toBe(true);
    expect(report.since).toBe('0.114.1');
    expect(report.rewritten).toHaveLength(6);
    expect(Object.keys({ ...FORMER_PROJECT, ...LEFT_FILES }).map((file) => read(root, file))).toEqual(before);
    expect(fs.existsSync(path.join(root, '.ddd-ts-kit'))).toBe(false);
  });

  it('is said by doctor --since, with the places it makes', () => {
    const result = cli(root, 'doctor', ...SINCE);
    const findings = jsonAt(cli(root, 'doctor', ...SINCE, '--json').json(), 'findings') as readonly object[];

    expect(result.stdout).toContain(
      'src/billing/infrastructure/persistence/saved-version.ts:6; apply-moves makes 2 of them)',
    );

    expect(result.stdout).toContain(
      'fix: `npx ddd-ts-kit apply-moves --since 0.114.1` makes the moves whose new form is certain, 7 of the places above, and names each place it leaves to you (`--dry-run` shows what it would do).',
    );

    expect(findings).toContainEqual(expect.objectContaining({ name: 'recorded-events', rewritable: 3 }));
    expect(findings).toContainEqual(expect.objectContaining({ name: 'domain-event-constructor', rewritable: 2 }));
    expect(findings.filter((finding) => 'rewritable' in finding)).toHaveLength(3);
  });

  it('makes each move whose new form is certain, in the files that hold it', () => {
    const moved = cli(root, 'apply-moves', ...SINCE);

    expect(moved.code).toBe(0);
    expect(moved.stdout).toContain('rewrite       src/billing/infrastructure/persistence/in-memory-invoices.ts');
    expect(moved.stdout).toContain('              aggregate-version, recorded-events');
    expect(moved.stdout).not.toContain('would rewrite');

    for (const [name, files] of Object.entries(REWRITTEN_BY)) {
      for (const file of files) {
        expect(moved.stdout, `${name} in ${file}`).toContain(`rewrite       ${file}\n`);
      }
    }

    expect(read(root, 'src/billing/domain/events/invoice-paid.event.ts')).toBe(
      "import { NamedDomainEvent } from '@ddd-ts-kit/kernel';\n\nexport class InvoicePaid extends NamedDomainEvent('billing.invoice.paid') {}\n",
    );

    expect(read(root, 'test/builders/invoice.builder.ts')).toContain('  return withoutRecordedEvents(built);\n');

    expect(read(root, 'src/billing/infrastructure/persistence/in-memory-invoices.ts')).toContain(
      "import { loadedAt, takeRecordedEvents } from '@ddd-ts-kit/kernel/infrastructure';",
    );

    for (const [file, text] of Object.entries(LEFT_FILES)) {
      expect(read(root, file)).toBe(text);
    }
  });

  it('names under "Left to you:" each place it left, with what its move asks, and what to run', () => {
    const { stdout } = cli(root, 'apply-moves', ...SINCE);

    expect(stdout).toContain(
      'Left to you:\n  - src/platform/events/alerts.ts:1, src/platform/events/alerts.ts:3: `HELD_FOR_ORDER` is no longer exported by `@ddd-ts-kit/events`',
    );

    expect(stdout).toContain(
      '  - src/billing/domain/aggregates/invoice.steps.spec.ts:7, src/billing/domain/aggregates/invoice.steps.spec.ts:9: `aggregate.pullEvents()` no longer compiles (`TS2339`): in a spec,',
    );

    expect(stdout).toContain('`takeRecordedEvents(aggregate)` (recorded-events, 0.115.0).');
  });

  it('leaves to doctor --since the places it named, and no other', () => {
    const { left } = reportOf(root);

    expect(Object.fromEntries(left.map(({ name, places }) => [name, places]))).toEqual(LEFT_PLACES);
    expect(movesLeft(root)).toEqual(LEFT_PLACES);
    expect(left.map(({ name, rewritable }) => [name, rewritable])).toContainEqual(['outbox-held-for-order', false]);
    expect(left.map(({ name, rewritable }) => [name, rewritable])).toContainEqual(['recorded-events', true]);
  });

  it('rewrites nothing the second time, and says no more what to run', () => {
    const before = Object.keys(FORMER_PROJECT).map((file) => read(root, file));
    const again = reportOf(root);

    expect(again.rewritten).toEqual([]);
    expect(again.dryRun).toBe(false);
    expect(again.manual).toHaveLength(Object.keys(LEFT_PLACES).length);
    expect(Object.keys(FORMER_PROJECT).map((file) => read(root, file))).toEqual(before);
  });

  it('makes no move of the versions the project already passed', () => {
    const later = projectOf(FORMER_PROJECT);

    expect(cli(later, 'apply-moves', '--since', '0.115.0').stdout).toBe(
      'Nothing to do: no move of the versions after 0.115.0 that doctor finds is left in this project.',
    );

    expect(read(later, 'test/builders/invoice.builder.ts')).toContain('built.pullEvents();');
  });

  it('refuses a --since that is not a version, and a run without one', () => {
    const named = cli(root, 'apply-moves', '--since', 'last-month');
    const without = cli(root, 'apply-moves');

    expect(named.code).toBe(2);

    expect(named.stderr).toContain(
      '--since takes the version of the kit the project leaves, and "last-month" is not one.',
    );

    expect(named.stderr).toContain('`ddd-ts-kit apply-moves --since 0.114.1`');
    expect(without.code).toBe(2);
    expect(without.stderr).toContain('apply-moves takes --since <version>: the version of the kit the project leaves.');
  });
});

describe('a project whose every former form is certain, once apply-moves ran', () => {
  let root: string;

  /** The packages of the repository as a project installs them: the kernel and the test kit as built, the compiler and the runner. */
  function installed(project: string): void {
    fs.symlinkSync(path.join(REPO_ROOT, 'node_modules'), path.join(project, 'node_modules'), 'junction');
  }

  function typecheck(): { readonly code: number; readonly errors: string } {
    const { code, stdout, stderr } = cli(root, 'tsc', '-p', 'tsconfig.json');

    return { code, errors: `${stdout}${stderr}` };
  }

  beforeAll(() => {
    root = projectOf(FORMER_PROJECT);
    installed(root);
  });

  it('did not compile against the kit of today: the fixture holds the three former forms', () => {
    const { code, errors } = typecheck();

    expect(code).not.toBe(0);
    expect(errors).toContain("error TS2339: Property 'pullEvents' does not exist");
    expect(errors).toContain('error TS2540');
    expect(errors).toContain('invoice-issued.event.ts');
  });

  it('compiles against the kernel and the test kit as built, each move made', () => {
    const report = reportOf(root);

    expect(report.left).toEqual([]);

    expect(report.rewritten.map(({ file }) => file).sort()).toEqual(
      [...new Set(Object.values(REWRITTEN_BY).flat())].sort(),
    );

    expect(movesLeft(root)).toEqual({});
    expect(typecheck()).toEqual({ code: 0, errors: '' });
  }, 60_000);
});
