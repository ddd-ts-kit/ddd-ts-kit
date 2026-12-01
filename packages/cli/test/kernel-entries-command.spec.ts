import { beforeAll, describe, expect, it } from 'vitest';
import { readFromStatements } from '../src/kernel-entries/read-from-statements';
import { cli, DEFAULT_STACK, read, scaffoldEverything, tempDir, write } from './helpers';
import { kernelSources, toEarlierKernel } from './support/to-earlier-kernel';

const HANDLER = 'src/contexts/billing/application/commands/issue-invoice/issue-invoice.handler.ts';
const BINDING = 'src/platform/files/bind-files.ts';

interface Report {
  readonly dryRun: boolean;
  readonly rewritten: ReadonlyArray<{
    readonly file: string;
    readonly moved: ReadonlyArray<{ name: string; to: string }>;
  }>;
  readonly manual: readonly string[];
}

/** What every source of the project takes from the kernel: each name with its entry, whatever the statement that brings it. */
function kernelNames(root: string): string[] {
  return kernelSources(root)
    .flatMap((file) =>
      readFromStatements(read(root, file))
        .filter(({ specifier }) => specifier.startsWith('@ddd-ts-kit/kernel'))
        .flatMap(({ keyword, typeOnly, named, specifier }) =>
          named.map((name) => `${file}: ${keyword} ${typeOnly ? `type ${name}` : name} from ${specifier}`),
        ),
    )
    .sort();
}

describe('kernel-entries, on a project written when the root of the kernel exported every name', () => {
  let root: string;
  let generated: string[];

  beforeAll(() => {
    root = tempDir('kernel-entries');
    scaffoldEverything(root, { ...DEFAULT_STACK, storage: 'local' });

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

    generated = kernelNames(root);
    toEarlierKernel(root);
  }, 120_000);

  it('is refused by the layer rules until it moved: a use case names a port from the root no longer', () => {
    expect(read(root, HANDLER)).not.toContain('@ddd-ts-kit/kernel/application');
    expect(read(root, BINDING)).toContain('new FileStaging(');
    expect(kernelNames(root)).not.toEqual(generated);
  });

  it('writes nothing on a dry run, and says what it would rewrite', () => {
    const before = read(root, HANDLER);
    const dry = cli(root, 'kernel-entries', '--dry-run');
    const report = cli(root, 'kernel-entries', '--dry-run', '--json').json() as Report;

    expect(dry.code).toBe(0);
    expect(dry.stdout).toContain(`would rewrite ${HANDLER}`);
    expect(dry.stdout).toContain('-> @ddd-ts-kit/kernel/application');
    expect(report.dryRun).toBe(true);
    expect(report.rewritten.map(({ file }) => file)).toContain(BINDING);
    expect(read(root, HANDLER)).toBe(before);
  });

  it('takes each name from the entry a new project takes it from, and constructs the staging over a storage', () => {
    const moved = cli(root, 'kernel-entries');

    expect(moved.code).toBe(0);
    expect(moved.stdout).toContain(`rewrite       ${HANDLER}`);
    expect(moved.stdout).toContain('Left to you:');
    expect(moved.stdout).toContain('Run the formatter and the linter with its fixes');
    expect(kernelNames(root)).toEqual(generated);
    expect(read(root, BINDING)).toContain('new StorageFileStaging(');
  });

  it('leaves a project the checker accepts, layers included', () => {
    expect(cli(root, 'check', '--rule', 'layer/domain-purity').stdout).toContain('0 errors');
    expect(cli(root, 'check', '--rule', 'layer/application-inward').stdout).toContain('0 errors');
  });

  it('has nothing to do the second time', () => {
    expect(cli(root, 'kernel-entries').stdout).toBe('Nothing to do: every name of the kernel comes from its entry.');
    expect((cli(root, 'kernel-entries', '--json').json() as Report).rewritten).toEqual([]);
  });

  it('names, with its file and its line, what it does not read, and leaves it', () => {
    const file = 'src/platform/observability/kernel-names.ts';

    write(root, file, "import * as kernel from '@ddd-ts-kit/kernel';\n\nexport const names = Object.keys(kernel);\n");

    const report = cli(root, 'kernel-entries', '--json').json() as Report;

    expect(report.rewritten).toEqual([]);
    expect(report.manual).toEqual([expect.stringContaining(`${file}, line 1: names the root of the kernel in a form`)]);
    expect(read(root, file)).toContain("import * as kernel from '@ddd-ts-kit/kernel';");
  });
});
