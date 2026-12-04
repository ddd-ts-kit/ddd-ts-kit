import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { outerEntries } from '@ddd-ts-kit/architecture';
import { describe, expect, it } from 'vitest';
import { parseConfig } from '../src/config';
import { entryPatterns } from '../src/depcruise/entry-patterns';
import { renderCruiseFile } from '../src/depcruise/render-cruise-file';
import { REPO_ROOT, tempDir, write } from './helpers';
import { jsonAt } from './support/json-at';
import { readJson } from './support/read-json';

const KERNEL = '@ddd-ts-kit/kernel';
const AUTH = '@ddd-ts-kit/auth';
const AGGREGATE = 'src/contexts/billing/domain/aggregates/invoice.aggregate.ts';
const HANDLER = 'src/contexts/billing/application/commands/issue-invoice/issue-invoice.handler.ts';
const JOB = 'src/contexts/billing/application/background/compile-statements.background-job.ts';
const SPEC = 'src/contexts/billing/test/unit/invoice.aggregate.spec.ts';

const ENTRIES = [
  KERNEL,
  ...['application', 'declarations', 'infrastructure', 'event-sourcing', 'files', 'read-model', 'testing'].map(
    (entry) => `${KERNEL}/${entry}`,
  ),
  AUTH,
  ...['jwt', 'passport', 'rebac', 'di', 'testing'].map((entry) => `${AUTH}/${entry}`),
];

const OUTER_FOR_A_USE_CASE = ENTRIES.filter(
  (entry) => ![KERNEL, AUTH, `${KERNEL}/application`, `${KERNEL}/declarations`].includes(entry),
);

describe('the dependency-cruiser file init writes, on the entries of the packages of the kit', () => {
  it('refuses the domain every entry of the two packages but the root of the kernel, each once', () => {
    const refused = ENTRIES.filter((entry) => entry !== KERNEL);

    expect(violationsOf(projectWith({}), AGGREGATE)).toEqual(
      refused.map((entry) => `layer-domain-purity: ${entry}`).sort(),
    );
  });

  it('refuses a use case and a background job the adapters, the wiring and the test doubles of the kernel and of the authorization package', () => {
    const root = projectWith({});
    const refused = OUTER_FOR_A_USE_CASE.map((entry) => `layer-application-inward: ${entry}`).sort();

    expect([violationsOf(root, HANDLER), violationsOf(root, JOB)]).toEqual([refused, refused]);
  });

  it('lets an entry through once the allow-list of the layer names it, but the declarations in the domain', () => {
    const root = projectWith({
      domainAllowedPackages: [KERNEL, `${KERNEL}/application`, `${KERNEL}/declarations`],
      applicationAllowedPackages: [KERNEL, AUTH, ...OUTER_FOR_A_USE_CASE],
    });

    expect(violationsOf(root, AGGREGATE)).not.toContain(`layer-domain-purity: ${KERNEL}/application`);
    expect(violationsOf(root, AGGREGATE)).toContain(`layer-domain-purity: ${KERNEL}/declarations`);
    expect(violationsOf(root, HANDLER)).toEqual([]);
  });

  it('refuses nothing to a test', () => {
    expect(violationsOf(projectWith({}), SPEC)).toEqual([]);
  });

  it('names each outer entry by the file its package resolves it to, under node_modules', () => {
    for (const entry of outerEntries('domain', [KERNEL, AUTH])) {
      const [scope, name, ...below] = entry.split('/');
      const exported = jsonAt(readJson(REPO_ROOT, `packages/${name}/package.json`), 'exports', `./${below.join('/')}`);

      const resolved = [jsonAt(exported, 'types'), jsonAt(exported, 'default')].map((file) =>
        path.posix.join(`node_modules/.pnpm/x/node_modules/${scope}/${name}`, String(file)),
      );

      const [installed] = entryPatterns([entry]);

      expect(resolved.filter((file) => new RegExp(String(installed)).test(file))).toEqual(resolved);
      expect(new RegExp(String(installed)).test(`node_modules/${scope}/${name}/dist/index.d.ts`)).toBe(false);
    }
  });
});

/** A project whose aggregate, handler, background job and spec each import every entry of the two packages. */
function projectWith(allowLists: Record<string, readonly string[]>): string {
  const root = tempDir('depcruise-entries');
  const config = parseConfig({ contexts: { billing: { classification: 'core' } }, ...allowLists });
  const imports = ENTRIES.map((entry) => `import '${entry}';\n`).join('');

  write(root, '.dependency-cruiser.cjs', renderCruiseFile(config));
  write(root, 'tsconfig.json', JSON.stringify({ compilerOptions: { module: 'esnext', moduleResolution: 'bundler' } }));

  for (const file of [AGGREGATE, HANDLER, JOB, SPEC]) {
    write(root, file, imports);
  }

  return root;
}

/** The module of each layer violation dependency-cruiser reports for the imports of one file, by rule, sorted. */
function violationsOf(root: string, file: string): string[] {
  const depcruise = path.join(REPO_ROOT, 'node_modules/.bin/depcruise');
  const args = [file, '--config', '.dependency-cruiser.cjs', '--output-type', 'json'];
  const { stdout } = spawnSync(depcruise, args, { cwd: root, encoding: 'utf8' });
  const { summary } = JSON.parse(stdout) as { summary: { violations: { rule: { name: string }; to: string }[] } };

  return summary.violations
    .filter((violation) => violation.rule.name.startsWith('layer-'))
    .map((violation) => `${violation.rule.name}: ${violation.to}`)
    .sort();
}
