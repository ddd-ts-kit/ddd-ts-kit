import { beforeAll, describe, expect, it } from 'vitest';
import { cli, DEFAULT_STACK, scaffoldEverything, tempDir, type StackFlags } from '../helpers';
import { toEarlierKernel } from '../support/to-earlier-kernel';
import { ESLINT } from './analyzers';
import { expectNoFinding } from './expect-no-finding';
import { installAsPublished } from './install-as-published';
import { bin, findingsOf, runIn } from './run-in';
import { ABAC_ON_KNEX_BY_HAND, SLOW } from './stacks';
import { NATIVE_COMPILER } from './type-errors';

const TYPE_CHECK = { command: process.execPath, args: [NATIVE_COMPILER, '--noEmit', '-p', 'tsconfig.json'] };

/** The declared style and a platform wired by hand, each with files: the staging is bound in one and built in the other. */
const MOVED_STACKS: readonly (readonly [string, StackFlags])[] = [
  ['declared, files in a local directory', { ...DEFAULT_STACK, storage: 'local' }],
  ['wired by hand on knex, files in a bucket of the S3 protocol', { ...ABAC_ON_KNEX_BY_HAND, storage: 's3' }],
];

/**
 * Slow, opt-in (DDD_TS_KIT_E2E=1): a project with one of every generator, written back as a
 * version before the entries of the kernel wrote it, then moved by `kernel-entries` and held to
 * what a new project is held to: the compiler, the checker and the three analyzers.
 */
describe.runIf(SLOW).each(MOVED_STACKS)('a project moved to the entries of the kernel (%s)', (_label, stack) => {
  let root: string;

  beforeAll(() => {
    root = tempDir('kernel-entries');
    scaffoldEverything(root, stack);

    cli(
      root,
      'generate',
      'file-upload',
      'billing',
      'AttachInvoiceScan',
      '--path',
      '/invoices/:invoiceId/scan',
      '--public',
    );

    installAsPublished(root);
    toEarlierKernel(root);
  }, 240_000);

  it('no longer type-checks as the earlier version wrote it: the root exports the domain alone', () => {
    expect(findingsOf(root, TYPE_CHECK)).toContain("has no exported member 'Clock'");
  }, 240_000);

  it('type-checks once moved, formatted and linted with its fixes, its specs included', () => {
    expect(cli(root, 'kernel-entries').code).toBe(0);

    runIn(root, { command: bin('biome'), args: ['format', '--write', '.'] });
    findingsOf(root, { ...ESLINT, args: [...ESLINT.args, '--fix'] });

    expect(runIn(root, TYPE_CHECK)).toBe('');
  }, 240_000);

  it('has no finding: the checker, ESLint with the preset, dependency-cruiser, knip', () => {
    expectNoFinding(root);
  }, 480_000);

  it('has nothing left to move', () => {
    expect(cli(root, 'kernel-entries').stdout).toContain('Nothing to do');
  });
});
