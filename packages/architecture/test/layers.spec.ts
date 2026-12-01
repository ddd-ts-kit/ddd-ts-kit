import { describe, expect, it } from 'vitest';
import { outerEntry } from '../src';

const KERNEL = '@ddd-ts-kit/kernel';
const ALLOWED = [KERNEL, '@ddd-ts-kit/auth'];

describe('an entry of an allowed package of the kit', () => {
  it('is of every layer when it is the root of the kernel', () => {
    expect(outerEntry('domain', KERNEL, ALLOWED)).toBeUndefined();
    expect(outerEntry('application', KERNEL, ALLOWED)).toBeUndefined();
  });

  it('is outer for the domain and not for a use case when it is the application entry of the kernel', () => {
    expect(outerEntry('domain', `${KERNEL}/application`, ALLOWED)).toBe('the ports and the messages of the use cases');
    expect(outerEntry('application', `${KERNEL}/application`, ALLOWED)).toBeUndefined();
  });

  it.each(['infrastructure', 'event-sourcing', 'files', 'read-model', 'testing'])(
    'is outer for both inner layers when it is the %s entry of the kernel',
    (entry) => {
      expect(outerEntry('domain', `${KERNEL}/${entry}`, ALLOWED)).toBeDefined();
      expect(outerEntry('application', `${KERNEL}/${entry}`, ALLOWED)).toBeDefined();
    },
  );

  it('is outer when it holds an adapter, the wiring of a container or test doubles, a path below it included', () => {
    expect(outerEntry('application', '@ddd-ts-kit/auth/jwt', ALLOWED)).toBe('an authentication adapter');
    expect(outerEntry('application', '@ddd-ts-kit/auth/di', ALLOWED)).toBeDefined();
    expect(outerEntry('domain', `${KERNEL}/testing/fixed-clock`, ALLOWED)).toBe('test doubles');
    expect(outerEntry('application', '@ddd-ts-kit/auth', ALLOWED)).toBeUndefined();
  });

  it('is no longer outer once the allow-list names that entry itself', () => {
    expect(outerEntry('domain', `${KERNEL}/application`, [...ALLOWED, `${KERNEL}/application`])).toBeUndefined();
    expect(outerEntry('application', `${KERNEL}/files`, [...ALLOWED, `${KERNEL}/files`])).toBeUndefined();
    expect(outerEntry('application', `${KERNEL}/files`, [...ALLOWED, `${KERNEL}/read-model`])).toBeDefined();
  });
});
