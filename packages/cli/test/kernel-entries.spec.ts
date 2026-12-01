import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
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
