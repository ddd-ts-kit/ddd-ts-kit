import { type ESLint, Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';
import plugin from '../../eslint-plugin/src';
import { runCheck } from '../src/check/engine/run-check';
import { loadProject } from '../src/check/project/load-project';
import { projectWith } from './rules-support';

const KERNEL = '@ddd-ts-kit/kernel';
const AUTH = '@ddd-ts-kit/auth';

const LAYERS = {
  domain: {
    rule: 'layer/domain-purity',
    file: 'src/contexts/billing/domain/services/probe.ts',
    allowList: 'domainAllowedPackages',
    inner: [KERNEL],
  },
  application: {
    rule: 'layer/application-inward',
    file: 'src/contexts/billing/application/commands/probe/probe.handler.ts',
    allowList: 'applicationAllowedPackages',
    inner: [KERNEL, `${KERNEL}/application`, `${KERNEL}/declarations`, AUTH],
  },
} as const;

type LayerName = keyof typeof LAYERS;

const ENTRIES = [
  KERNEL,
  ...['application', 'declarations', 'infrastructure', 'event-sourcing', 'files', 'read-model', 'testing'].map(
    (entry) => `${KERNEL}/${entry}`,
  ),
  AUTH,
  ...['jwt', 'passport', 'rebac', 'di', 'testing'].map((entry) => `${AUTH}/${entry}`),
];

const STYLES = ['explicit', 'declared'] as const;
const CONTEXTS = { billing: { classification: 'core', upstreams: [] } };

interface Probe {
  readonly layer: LayerName;
  readonly style: (typeof STYLES)[number];
  readonly entry: string;
  /** The allow-list of the layer, when the project writes one. */
  readonly allowed?: readonly string[];
}

const PROBES: readonly Probe[] = (['domain', 'application'] as const).flatMap((layer) =>
  STYLES.flatMap((style) => ENTRIES.map((entry) => ({ layer, style, entry }))),
);

/** An allow-list that names the kit and the entry itself: the entry escapes, but the declarations in the domain. */
const NAMED: readonly Probe[] = (['domain', 'application'] as const).flatMap((layer) =>
  ENTRIES.map((entry) => ({ layer, style: 'explicit' as const, entry, allowed: [KERNEL, AUTH, entry] })),
);

/**
 * layer/domain-purity and layer/application-inward have two analyzers fed by one table of entries:
 * this spec imports each entry of the kernel and of the authorization package from each inner
 * layer, in each style, and holds the checker and the ESLint plugin to the same verdict.
 */
describe('the layer rules of the checker and of the ESLint plugin, on the entries of the kit', () => {
  it.each(PROBES)('agree on "$entry" imported by the $layer layer, $style style', (probe) => {
    const refused = !(LAYERS[probe.layer].inner as readonly string[]).includes(probe.entry);

    expect(byTheChecker(probe)).toEqual(refused ? [`${LAYERS[probe.layer].rule}:1`] : []);
    expect(byThePlugin(probe)).toEqual(byTheChecker(probe));
  });

  it.each(NAMED)('agree on "$entry" imported by the $layer layer whose allow-list names it', (probe) => {
    const refused = probe.layer === 'domain' && probe.entry === `${KERNEL}/declarations`;

    expect(byTheChecker(probe)).toEqual(refused ? ['layer/domain-purity:1'] : []);
    expect(byThePlugin(probe)).toEqual(byTheChecker(probe));
  });
});

function byTheChecker(probe: Probe): string[] {
  const { file } = LAYERS[probe.layer];
  const root = projectWith({ [file]: sourceOf(probe) }, { ...configOf(probe), contexts: CONTEXTS });
  const rules = Object.values(LAYERS).map(({ rule }) => rule);

  return runCheck(loadProject(root), { rules }).violations.map(({ ruleId, line }) => `${ruleId}:${line}`);
}

function byThePlugin(probe: Probe): string[] {
  const found = new Linter({ configType: 'flat' }).verify(
    sourceOf(probe),
    {
      files: ['**/*.ts'],
      plugins: { 'ddd-ts-kit': plugin as ESLint.Plugin },
      languageOptions: { parser: tseslint.parser },
      settings: {
        'ddd-ts-kit': { config: { ...configOf(probe), contexts: CONTEXTS }, filename: LAYERS[probe.layer].file },
      },
      rules: { 'ddd-ts-kit/layer-domain-purity': 'error', 'ddd-ts-kit/layer-application-inward': 'error' },
    },
    { filename: 'sample.ts' },
  );

  return found.map(
    ({ ruleId, line }) => `${(ruleId ?? 'a parsing error').replace('ddd-ts-kit/layer-', 'layer/')}:${line}`,
  );
}

function sourceOf({ entry }: Probe): string {
  return `import type { Probed } from '${entry}';\nexport type Probe = Probed;\n`;
}

function configOf({ layer, style, allowed }: Probe): Record<string, unknown> {
  return { stack: { style }, ...(allowed === undefined ? {} : { [LAYERS[layer].allowList]: allowed }) };
}
