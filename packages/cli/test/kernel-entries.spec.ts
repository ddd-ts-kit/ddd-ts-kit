import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { outerEntry } from '@ddd-ts-kit/architecture';
import { shareOneBinding } from '../src/kernel-entries/share-one-binding';
import { REPO_ROOT } from './helpers';

const KERNEL = '@ddd-ts-kit/kernel';

function publishedEntries(): string[] {
  const manifest = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'packages/kernel/package.json'), 'utf8')) as {
    exports: Record<string, unknown>;
  };

  return Object.keys(manifest.exports).map((entry) => (entry === '.' ? KERNEL : `${KERNEL}/${entry.slice(2)}`));
}

describe('the entries of the kernel that share their names', () => {
  it('are every entry the kernel publishes but its declarations, each with every other and none with itself', () => {
    const sharing = publishedEntries().filter((entry) => shareOneBinding(KERNEL, entry) || entry === KERNEL);

    expect(sharing).toEqual(publishedEntries().filter((entry) => entry !== `${KERNEL}/declarations`));
    expect(shareOneBinding(`${KERNEL}/application`, `${KERNEL}/infrastructure`)).toBe(true);
    expect(shareOneBinding(KERNEL, KERNEL)).toBe(false);
  });

  it('are no entries of another package, nor two modules of a project', () => {
    expect(shareOneBinding('@ddd-ts-kit/auth', '@ddd-ts-kit/auth/rebac')).toBe(false);
    expect(shareOneBinding(KERNEL, '@ddd-ts-kit/auth')).toBe(false);
    expect(shareOneBinding('@/contexts/sales/orders.table', '@/contexts/shipping/orders.table')).toBe(false);
  });
});

describe('the entries of the kernel a layer imports', () => {
  const inner = (layer: 'domain' | 'application'): string[] =>
    publishedEntries().filter((entry) => outerEntry(layer, entry, [KERNEL]) === undefined);

  // The declarations entry is refused in the domain by the rule itself, with a sentence of its own.
  it('are its root for the domain, and its root, its application entry and its declarations for a use case: an entry the kernel adds is placed', () => {
    expect(inner('domain')).toEqual([KERNEL, `${KERNEL}/declarations`]);
    expect(inner('application').sort()).toEqual([KERNEL, `${KERNEL}/application`, `${KERNEL}/declarations`]);
  });
});
