import { describe, expect, it } from 'vitest';
import { read } from './helpers';
import { initProject } from './support/init-project';

/**
 * Dependabot gives a dependency two groups hold to the one it scores the most specific, and a group
 * by update type wins over a pattern with a wildcard: `@vitest/coverage-v8` left the group of
 * `vitest`, and the install failed on an exact peer.
 */
describe('the groups of Dependabot in a project', () => {
  it('keep what a named group holds out of the two groups by update type, which would take it', () => {
    const dependabot = read(initProject('--ci', 'github'), '.github/dependabot.yml');
    const [named = '', ...byUpdateType] = dependabot.split('exclude-patterns:');
    const held = quotedIn(named.split('groups:')[1] ?? '');

    expect(held).toContain('@vitest/*');
    expect(byUpdateType.map((group) => quotedIn(group.split(/\n {6}\S/)[0] ?? ''))).toEqual([held, held]);
  });
});

/** The names a block of YAML lists between quotes, in its order. */
function quotedIn(block: string): string[] {
  return [...block.matchAll(/^ +- '([^']+)'$/gm)].map(([, name = '']) => name);
}
