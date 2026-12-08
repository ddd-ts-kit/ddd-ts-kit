import { describe, expect, it } from 'vitest';
import { onceTheRegistryServes } from './e2e/install-for-real';

const SETTLED = ['--before=2026-12-01T00:00:00.000Z'];
const NOT_SERVED_YET = 'npm error code E404\nnpm error 404 Not Found - GET https://registry.npmjs.org/core-11.23.0.tgz';
const NO_WAIT = [0, 0];

/** An install that fails with each text in turn, then passes, and remembers the arguments it was run with. */
function installFailing(...failures: readonly string[]) {
  const runs: (readonly string[])[] = [];

  const install = (settled: readonly string[]): string => {
    runs.push(settled);

    const failure = failures[runs.length - 1];

    if (failure !== undefined) {
      throw new Error(failure);
    }

    return 'added 512 packages';
  };

  return { install, runs };
}

describe('the install of a generated project, while the registry lists a version it does not serve yet', () => {
  it('is run once, as a team runs it, when it passes', () => {
    const { install, runs } = installFailing();

    expect(onceTheRegistryServes({ install, settled: SETTLED, waitsMs: NO_WAIT })).toBe('added 512 packages');
    expect(runs).toEqual([[]]);
  });

  it('is run again without the versions of the last day when a tarball is not served', () => {
    const { install, runs } = installFailing(NOT_SERVED_YET);

    expect(onceTheRegistryServes({ install, settled: SETTLED, waitsMs: NO_WAIT })).toBe('added 512 packages');
    expect(runs).toEqual([[], SETTLED]);
  });

  it('is run again as a team runs it after each wait, when leaving those versions out did not serve it', () => {
    const { install, runs } = installFailing(NOT_SERVED_YET, 'npm error code ETARGET', NOT_SERVED_YET);

    expect(onceTheRegistryServes({ install, settled: SETTLED, waitsMs: NO_WAIT })).toBe('added 512 packages');
    expect(runs).toEqual([[], SETTLED, [], []]);
  });

  it('only waits with a manager that leaves those versions out by itself', () => {
    const { install, runs } = installFailing('ERR_PNPM_FETCH_404', 'ERR_PNPM_FETCH_404');

    expect(onceTheRegistryServes({ install, settled: [], waitsMs: NO_WAIT })).toBe('added 512 packages');
    expect(runs).toEqual([[], [], []]);
  });

  it('fails with what the manager printed once the waits are spent', () => {
    const { install, runs } = installFailing(NOT_SERVED_YET, NOT_SERVED_YET, NOT_SERVED_YET, 'npm error code ETARGET');

    expect(() => onceTheRegistryServes({ install, settled: SETTLED, waitsMs: NO_WAIT })).toThrow('ETARGET');
    expect(runs).toHaveLength(4);
  });

  it('fails at once on any other failure', () => {
    const { install, runs } = installFailing('npm error code ERESOLVE');

    expect(() => onceTheRegistryServes({ install, settled: SETTLED, waitsMs: NO_WAIT })).toThrow('ERESOLVE');
    expect(runs).toEqual([[]]);
  });
});
