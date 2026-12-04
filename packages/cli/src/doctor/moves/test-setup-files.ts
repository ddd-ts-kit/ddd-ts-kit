import type { Places } from './places';

/** The configs of each test runner as `init` names them, and the setup file each one lists. */
const RUNNERS = {
  vitest: {
    configs: ['vitest.config.ts', 'vitest.e2e.config.ts', 'vitest.mutation.config.ts'],
    setup: '@ddd-ts-kit/testing/setup/vitest',
  },
  jest: {
    configs: ['jest.config.js', 'jest.e2e.config.js', 'jest.mutation.config.js'],
    setup: '@ddd-ts-kit/testing/setup/jest',
  },
} as const;

/** Each config of the test runner of the project that does not name the setup file of the kit. */
export const testSetupFiles: Places = (project) => {
  const { configs, setup } = RUNNERS[project.config.stack.tests];

  return configs.filter((file) => project.textOf(file)?.includes(setup) === false);
};
