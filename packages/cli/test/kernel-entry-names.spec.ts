import * as domain from '@ddd-ts-kit/kernel';
import * as application from '@ddd-ts-kit/kernel/application';
import * as eventSourcing from '@ddd-ts-kit/kernel/event-sourcing';
import * as files from '@ddd-ts-kit/kernel/files';
import * as infrastructure from '@ddd-ts-kit/kernel/infrastructure';
import * as readModel from '@ddd-ts-kit/kernel/read-model';
import * as testing from '@ddd-ts-kit/kernel/testing';
import { describe, expect, it } from 'vitest';
import { entryOfKernelName } from '../src/kernel-entries/entry-of-kernel-name';
import { KERNEL_ENTRY_NAMES } from '../src/kernel-entries/kernel-entry-names';
import { kernelExports } from './support/kernel-exports';

const KERNEL = '@ddd-ts-kit/kernel';

/** What each entry exports once loaded: its values, the types gone. */
const LOADED: Readonly<Record<string, object>> = {
  [KERNEL]: domain,
  [`${KERNEL}/application`]: application,
  [`${KERNEL}/infrastructure`]: infrastructure,
  [`${KERNEL}/event-sourcing`]: eventSourcing,
  [`${KERNEL}/files`]: files,
  [`${KERNEL}/read-model`]: readModel,
  [`${KERNEL}/testing`]: testing,
};

describe('the table of the names of the kernel, which kernel-entries moves imports with', () => {
  it('holds every name each entry exports in its sources, types included, and no other', () => {
    const written = Object.fromEntries(
      Object.entries(KERNEL_ENTRY_NAMES).map(([entry, names]) => [entry, [...names].sort()]),
    );

    expect(written).toEqual(kernelExports());
  });

  it('holds every value each entry exports once loaded, under that entry', () => {
    const missing = Object.entries(LOADED).flatMap(([entry, loaded]) =>
      Object.keys(loaded).filter((name) => entryOfKernelName(name) !== entry),
    );

    expect(Object.keys(LOADED)).toEqual(Object.keys(KERNEL_ENTRY_NAMES));
    expect(missing).toEqual([]);
  });

  it('gives a name one entry, and none to a name the kernel does not export', () => {
    const names = Object.values(KERNEL_ENTRY_NAMES).flat();

    expect(new Set(names).size).toBe(names.length);
    expect(entryOfKernelName('AggregateRoot')).toBe(KERNEL);
    expect(entryOfKernelName('Clock')).toBe(`${KERNEL}/application`);
    expect(entryOfKernelName('FileStaging')).toBe(`${KERNEL}/application`);
    expect(entryOfKernelName('StorageFileStaging')).toBe(`${KERNEL}/files`);
    expect(entryOfKernelName('FixedClock')).toBe(`${KERNEL}/testing`);
    expect(entryOfKernelName('Authorizer')).toBeUndefined();
  });
});
