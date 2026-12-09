#!/usr/bin/env node
/**
 * The end-to-end specs of the generated stacks, split between the runners of the pipeline by an
 * explicit assignment. The test runner shards by the hash of a file name, which put three long
 * files on one runner and two short ones on another (145, 257, 285 and 29 seconds); here each
 * file is given a runner by its measured duration, so that the longest runner is as short as
 * the longest file allows.
 *
 *   node pipeline/monorepo/e2e-shards.mjs                 every file, on one machine
 *   node pipeline/monorepo/e2e-shards.mjs --shard=2/5     the files of the second runner
 *
 * Any other argument is given to the test runner. A spec file that is assigned to no runner
 * stops every run: a new file is placed here, on the runner that has the most room.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const DIRECTORY = 'packages/cli/test/e2e';

/** Run by jobs of their own: the alias at run time on both Node lines, the real installs per package manager, the pairwise stacks and the first migrations and the roots of a service on a real PostgreSQL at night and before a release. */
export const ELSEWHERE = [
  /^alias-.*\.spec\.ts$/,
  /^pairwise\.spec\.ts$/,
  /^migrations-for-real\.spec\.ts$/,
  /^test-databases-.*\.spec\.ts$/,
  /^read-model-tables-of-a-service\.spec\.ts$/,
  /^package-managers\.spec\.ts$/,
  /^mutation-on-managers\.spec\.ts$/,
  /^first-minute(?:-proven|-js)?\.spec\.ts$/,
];

/**
 * One list per runner, with the seconds each file takes on a runner of the pipeline, each file given a
 * runner so that the longest is as short as the longest file allows. Measured again on 2026-12-09: the
 * seconds are the medians of three runs of the trunk (48215707825, 48233281233, 48241652952), which
 * generates every stack and where the four runners ended at 733, 540, 1,170 and 851 seconds. The trunk
 * takes first-minute-two-contexts.spec.ts 774 seconds, the night and a release take proven-stacks.spec.ts
 * 1,215: four runners cannot end under 835 seconds on the trunk, so there are five, and each of these two
 * files has a runner to itself. The others are placed so that a pull request and the merge queue, on a
 * cover of the stacks (the two first-minute sweeps at 188 and 152 seconds, proven-stacks at 510), end
 * together too: 510, 592, 188, 415 and 592 seconds, where four ended at 701, 754, 493 and 349. At night
 * the five end at 1,215, 696, 608, 851 and 603 seconds, where the first of four ended at 1,405.
 */
export const SHARDS = [
  {
    // With NestJS on Nest controllers and Passport. 1,215 seconds at night and on a release, on every proven stack.
    'proven-stacks.spec.ts': 525,
  },
  {
    'preset-identity.spec.ts': 168,
    // The spec `generate e2e` writes for a background job, run red, green and red on four stacks.
    'background-job-e2e.spec.ts': 93,
    'formatted.spec.ts': 76,
    'event-sourced.spec.ts': 69,
    'contract-pairs.spec.ts': 63,
    'file-uploads.spec.ts': 40,
    // Skipped where the run does not go deep, counted as the night runs it.
    'coverage-gate.spec.ts': 32,
    'error-reporting.spec.ts': 17,
    // Both sides of a merge added a table to one context, or a column to one table and one of them a table below it: the merged project type-checked on the four ORMs.
    'merge-trunk-both-sides-add-a-table.spec.ts': 17,
    'error-rule-violations.spec.ts': 15,
    'client-sdk.spec.ts': 10,
    'dev-reload.spec.ts': 10,
    'platform-error-mapper.spec.ts': 2,
    // A context that declares a store of OpenSearch, started by the end-to-end tests of its project with no node.
    'search-without-node.spec.ts': 2,
  },
  {
    // Every runnable stack on the trunk, a cover of them on a pull request (188 seconds).
    'first-minute-two-contexts.spec.ts': 774,
  },
  {
    // Every runnable stack on the trunk, a cover of them on a pull request (152 seconds).
    'first-minute-no-context.spec.ts': 591,
    // oRPC and tRPC on the four servers and on Nest controllers.
    'rpc-procedures.spec.ts': 89,
    'zero-violation.spec.ts': 60,
    'preset-identity-generated.spec.ts': 22,
    // Every route generator on Nest controllers, one project.
    'nest-controllers.spec.ts': 8,
    // A copy of the example application, merge-trunk run in two of its worktrees.
    'merge-trunk-example.spec.ts': 2,
  },
  {
    // The Jest stack too.
    'typecheck.spec.ts': 188,
    'first-class.spec.ts': 140,
    'new-rule-violations.spec.ts': 79,
    // A read model as generated, with its contract on the test database, on Drizzle and on Knex.
    'read-model.spec.ts': 76,
    // A project written back as before the entries of the kernel, moved by kernel-entries, type-checked and analysed on two wirings.
    'kernel-entries-moved.spec.ts': 52,
    // A multi-tenant project with a service, its roots composed.
    'service-composition.spec.ts': 19,
    'violations.spec.ts': 16,
    'manual-module.spec.ts': 13,
    // The personal columns of a table no aggregate owns, type-checked on the four ORMs.
    'personal-fields-of-table.spec.ts': 12,
    // A repository that declares personal columns, with the erasure of its context, installed as published.
    'personal-fields.spec.ts': 10,
  },
];

/**
 * On a workstation the projects these specs generate start two Vitest workers, not half the cores each (a family run
 * reached about 2.5 GB with two files at a time, docs/proposals/generated-project-families.md); a pipeline runner has its
 * own cores, and a value set in the environment wins.
 */
const WORKERS = process.env['CI'] ? {} : { VITEST_MAX_WORKERS: '2' };

/** The spec files of the directory that a shard has to run. */
export function specFiles(root = ROOT) {
  return fs
    .readdirSync(path.join(root, DIRECTORY))
    .filter((file) => file.endsWith('.spec.ts') && !ELSEWHERE.some((pattern) => pattern.test(file)))
    .sort();
}

/** What is wrong with the assignment for these files: one that no runner has, one that two have, one that is gone. */
export function problems(files, shards = SHARDS) {
  const assigned = shards.flatMap((shard) => Object.keys(shard));

  return [
    ...files.filter((file) => !assigned.includes(file)).map((file) => `${file} is assigned to no runner`),
    ...assigned.filter((file, index) => assigned.indexOf(file) !== index).map((file) => `${file} is assigned twice`),
    ...assigned.filter((file) => !files.includes(file)).map((file) => `${file} no longer exists`),
  ];
}

/** The files of `--shard=<index>/<count>`, every file without the flag; nothing when the flag names no runner. */
export function selected(args, shards = SHARDS) {
  const shard = args.map((arg) => /^--shard=(\d+)\/(\d+)$/.exec(arg)).find((found) => found !== null);

  if (shard === undefined) {
    return shards.flatMap((entry) => Object.keys(entry));
  }

  const [index, count] = [Number(shard[1]), Number(shard[2])];

  return count === shards.length && index >= 1 && index <= count ? Object.keys(shards[index - 1]) : undefined;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === import.meta.filename) {
  process.exit(main(process.argv.slice(2)));
}

function main(args) {
  const wrong = problems(specFiles());
  const files = selected(args);

  if (wrong.length > 0 || files === undefined) {
    console.error(
      wrong.length > 0
        ? `The end-to-end shards do not cover ${DIRECTORY}:\n  ${wrong.join('\n  ')}\nEdit SHARDS in pipeline/monorepo/e2e-shards.mjs.`
        : `--shard names one of ${SHARDS.length} runners, as --shard=<1 to ${SHARDS.length}>/${SHARDS.length}.`,
    );

    return 2;
  }

  const passed = args.filter((arg) => !arg.startsWith('--shard='));
  const runner = path.join(ROOT, 'node_modules/vitest/vitest.mjs');

  const run = spawnSync(
    process.execPath,
    [
      runner,
      'run',
      // One file at a time: these files run the specs of generated projects under coverage, which time out at
      // five seconds when two projects share the four cores of a runner (seen on the second shard, 2026-10-23);
      // the runners are balanced on measured seconds instead (SHARDS).
      '--no-file-parallelism',
      '--hookTimeout=180000',
      ...files.map((file) => `${DIRECTORY}/${file}`),
      ...passed,
    ],
    { cwd: ROOT, stdio: 'inherit', env: { ...WORKERS, ...process.env, DDD_TS_KIT_E2E: '1' } },
  );

  return run.status ?? 1;
}
