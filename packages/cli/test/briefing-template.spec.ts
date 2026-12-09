import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { type Config, parseConfig } from '../src/config';
import { KINDS } from '../src/generate/kinds';
import { briefingOf } from '../src/worker/briefing-of';
import { workerGenerators } from '../src/worker/worker-generators';
import type { WorkerPlace } from '../src/worker/worker-place';
import { REPO_ROOT } from './helpers';

const TEMPLATE = 'plugin/skills/parallel-work/briefing-template.md';

/** The one line the CLI fills with what git found, which the template can only describe. */
const NAME_OF_THE_DESIGN = /^- <document>:/;

/** The briefing as the parallel-work skill of the plugin gives it to fill by hand: the block of its page. */
function templateLines(): string[] {
  const page = fs.readFileSync(path.join(REPO_ROOT, TEMPLATE), 'utf8');
  const [, block = ''] = /^```text\n([^]*?)\n```$/m.exec(page) ?? [];

  return unwrapped(block.split('\n')).map((line) => line.replace(/^- On Prisma: the models/, '- The models'));
}

/** The list of generators on one line, as the CLI prints it: the page wraps it to stay readable. */
function unwrapped(lines: readonly string[]): string[] {
  const from = lines.findIndex((line) => line.startsWith('- Generators you may run:'));
  const to = lines.findIndex((line) => line.startsWith('  The others the conductor ran'));

  const list = lines
    .slice(from, to)
    .map((line) => line.trim())
    .join(' ');

  return [...lines.slice(0, from), list, ...lines.slice(to)];
}

/** A project on Prisma and npm, as the template says it, with one upstream to name a contract. */
function config(): Config {
  const parsed = parseConfig({
    contexts: { billing: { classification: 'core' } },
    stack: { orm: 'prisma', packageManager: 'npm' },
  });

  const upstreams = [{ context: '<upstream>', relationship: 'published-language' }];

  return {
    ...parsed,
    contexts: Object.fromEntries(Object.values(parsed.contexts).map((entry) => ['<context>', { ...entry, upstreams }])),
  };
}

/** What the CLI prints when every value it fills is the bracket the template writes in its place. */
function printedLines(): string[] {
  const place: WorkerPlace = {
    config: config(),
    context: '<context>',
    project: '<project>',
    root: '<absolute path>',
    branch: 'build/<context>',
    trunk: '<main>',
    generators: workerGenerators(KINDS),
    slices: [
      {
        id: '<n>',
        context: '<context>',
        kind: 'slice',
        slice: '<slice>',
        startWith: '<generator commands of the row>',
        dependsOn: [],
        owner: '<context>',
        status: 'todo',
        rules: '<invariants and failures by name>',
        design: [
          {
            document:
              '<docs/architecture/reviews/<topic>.md (section "#<n> <slice>"), when a document holds part of it>',
          },
        ],
      },
    ],
    plans: ['docs/architecture/slices/<code>.md'],
    citations: {
      base: '<main>',
      commit: '<commit>',
      counts: { present: 0, planned: 0 },
      citations: [
        {
          rows: ['<n>'],
          document: '<document>',
          line: 1,
          cited: '<name>',
          kind: 'symbol',
          state: 'removed',
          candidates: [],
        },
      ],
      notes: [],
    },
  };

  return briefingOf(place).split('\n');
}

describe('the briefing of a worker, in the CLI and in the plugin', () => {
  it('holds the same sentences, line for line, in the template of the parallel-work skill and in worker-scope', () => {
    const constant = (lines: readonly string[]): string[] => lines.filter((line) => !NAME_OF_THE_DESIGN.test(line));

    const template = templateLines();

    expect(template.length).toBeGreaterThan(50);
    expect(template.filter((line) => NAME_OF_THE_DESIGN.test(line))).toHaveLength(1);
    expect(constant(template)).toEqual(constant(printedLines()));
  });

  it('names the file of the plan that holds the rows, and the form of its path while no row is briefed', () => {
    const parsed = parseConfig({ contexts: { billing: { classification: 'core' } } });
    const none = { base: 'main', commit: 'abc1234', counts: { present: 0, planned: 0 }, citations: [], notes: [] };

    const place: WorkerPlace = {
      config: parsed,
      context: 'billing',
      project: 'shop',
      root: '/work/shop',
      branch: 'build/billing',
      trunk: 'main',
      generators: ['aggregate'],
      slices: [],
      plans: [],
      citations: none,
    };

    expect(briefingOf(place)).toContain('Slices, in this order (rows of docs/architecture/slices/<code>.md)');

    expect(
      briefingOf({ ...place, plans: ['docs/architecture/slices/US5.md', 'docs/architecture/slices.md'] }),
    ).toContain('Slices, in this order (rows of docs/architecture/slices/US5.md, docs/architecture/slices.md)');
  });
});
