import { expect, it } from 'vitest';
import { read } from './helpers';
import { initProject } from './support/init-project';

const BY_HAND = ['--di', 'manual', '--orm', 'knex'];
const REPORTED_AND_SOURCED = [...BY_HAND, '--errors', 'sentry', '--event-sourcing', 'on'];

/** The layouts are those of the formatter: `formatted.spec.ts` holds them to Biome on the stacks it generates. */
it.each([
  [
    'on the line of its name',
    BY_HAND,
    "type Founded = 'scope' | 'clock' | 'ids' | 'logger' | 'metrics' | 'cache' | 'jobs' | 'audit';",
  ],
  [
    'on a line below its name',
    REPORTED_AND_SOURCED,
    "type Founded =\n  'scope' | 'clock' | 'ids' | 'logger' | 'metrics' | 'errors' | 'cache' | 'jobs' | 'audit' | 'eventSourcing';",
  ],
  [
    'one member per line',
    [...REPORTED_AND_SOURCED, '--cache', 'redis'],
    "type Founded =\n  | 'scope'\n  | 'clock'\n  | 'ids'\n  | 'logger'\n  | 'metrics'\n  | 'errors'\n  | 'cache'\n  | 'jobs'\n  | 'rateLimiter'\n  | 'audit'\n  | 'eventSourcing';",
  ],
])('lays the union of the hand-wired foundations %s, the first layout that fits the width', (_layout, flags, union) => {
  const project = initProject(...flags);

  expect(read(project, 'src/platform/composition/lay-foundations.ts')).toContain(union);
});
