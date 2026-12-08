import { read, write } from '../helpers';
import { packedKit } from './packed-kit';
import { runIn } from './run-in';

export type Manager = 'npm' | 'pnpm';

type Manifest = Record<string, Record<string, string> | undefined>;

/** The install that writes the lockfile, then the one a pipeline runs, which refuses a lockfile that does not match. */
const INSTALLS: Readonly<Record<Manager, readonly [install: readonly string[], frozen: readonly string[]]>> = {
  npm: [
    ['install', '--no-audit', '--no-fund'],
    ['ci', '--no-audit', '--no-fund'],
  ],
  pnpm: [['install'], ['install', '--frozen-lockfile']],
};

/**
 * Installs a generated project with its own package manager, the kit taken from its packed
 * tarballs since no registry serves it yet: nothing is linked to the workspace, so the layout
 * of node_modules is the one a team gets. The frozen install of a pipeline, which proves that
 * the lockfile it just wrote is accepted, runs only where asked (`package-managers.spec.ts`
 * proves it, for the default stack and a heavy one, on both managers). Answers what the last
 * install printed.
 */
export function installForReal(root: string, manager: Manager, { frozen = false } = {}): string {
  pointAtTarballs(root, manager);

  const [install, frozenInstall] = INSTALLS[manager];
  const env = { COREPACK_ENABLE_DOWNLOAD_PROMPT: '0' };

  const printed = onceTheRegistryServes({
    install: (settled) => runIn(root, { command: manager, args: [...install, ...settled], env }),
    settled: SETTLED[manager](new Date()),
  });

  return frozen ? runIn(root, { command: manager, args: frozenInstall, env }) : printed;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * What makes an install leave out the versions published in the last day, or nothing when the manager needs none.
 * npm takes a date, `--before` (`npm help config`): it holds for the packages of the registry, and a package of the
 * kit, a `file:` tarball packed a minute ago, stays as it is. pnpm 12 leaves those versions out by itself (its
 * built-in `minimumReleaseAge` of 1440 minutes), and naming the setting would make it refuse where it now falls back.
 */
const SETTLED: Readonly<Record<Manager, (now: Date) => readonly string[]>> = {
  npm: (now) => [`--before=${new Date(now.getTime() - DAY_MS).toISOString()}`],
  pnpm: () => [],
};

/** What npm and pnpm print while the registry lists a version whose tarball it does not serve yet: a release in progress. */
const REGISTRY_LAG = /\b(ETARGET|E404|ERR_PNPM_FETCH_404|ERR_PNPM_NO_MATCHING_VERSION)\b/;
const WAITS_MS = [30_000, 60_000];

export interface RegistryInstall {
  /** Runs the install with these arguments added, and answers what it printed. */
  readonly install: (settled: readonly string[]) => string;
  /** The arguments that leave out the versions of the last day; none when the manager does so by itself. */
  readonly settled: readonly string[];
  readonly waitsMs?: readonly number[];
}

/**
 * A package published while the install runs is listed before its tarball is served, for four minutes
 * and more in the runs that failed on it: longer than the waits. The install is the one a team runs;
 * when it fails on such a version, and only then, it is run again at once without the versions of the
 * last day, among which no release is in progress, then as a team runs it after each wait. Any other
 * failure, and a version that is still missing after the waits, fail the spec with what the manager printed.
 */
export function onceTheRegistryServes({ install, settled, waitsMs = WAITS_MS }: RegistryInstall): string {
  const attempts = [
    () => install([]),
    ...(settled.length > 0 ? [() => install(settled)] : []),
    ...waitsMs.map((wait) => () => {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, wait);

      return install([]);
    }),
  ];

  return firstServed(attempts);
}

function firstServed(attempts: readonly (() => string)[]): string {
  const [attempt = () => '', ...next] = attempts;

  try {
    return attempt();
  } catch (error) {
    if (next.length === 0 || !REGISTRY_LAG.test(String(error))) {
      throw error;
    }

    return firstServed(next);
  }
}

/** Each manager has its own way to replace a package wherever it is asked for, a dependency of the kit on the kit included. */
function pointAtTarballs(root: string, manager: Manager): void {
  const kit = packedKit();
  const manifest = JSON.parse(read(root, 'package.json')) as Manifest;

  if (manager === 'pnpm') {
    const overrides = Object.entries(kit).map(([name, tarball]) => `  '${name}': '${tarball}'`);
    const workspace = read(root, 'pnpm-workspace.yaml');

    // init writes an overrides block of its own, and YAML refuses a second one: the tarballs join it.
    write(
      root,
      'pnpm-workspace.yaml',
      /^overrides:$/m.test(workspace)
        ? workspace.replace(/^overrides:$/m, `overrides:\n${overrides.join('\n')}`)
        : `${workspace}overrides:\n${overrides.join('\n')}\n`,
    );

    return;
  }

  write(root, 'package.json', `${JSON.stringify(withNpmOverrides(manifest, kit), null, 2)}\n`);
}

/** npm refuses an override that contradicts a direct dependency: the direct ones name the tarball, the override follows them. */
function withNpmOverrides(manifest: Manifest, kit: Readonly<Record<string, string>>): Manifest {
  const direct = { ...manifest['dependencies'], ...manifest['devDependencies'] };

  const pointed = (wanted: Record<string, string> = {}): Record<string, string> =>
    Object.fromEntries(Object.entries(wanted).map(([name, range]) => [name, kit[name] ?? range]));

  return {
    ...manifest,
    dependencies: pointed(manifest['dependencies']),
    devDependencies: pointed(manifest['devDependencies']),
    overrides: Object.fromEntries(
      Object.entries(kit).map(([name, tarball]) => [name, name in direct ? `$${name}` : tarball]),
    ),
  };
}
