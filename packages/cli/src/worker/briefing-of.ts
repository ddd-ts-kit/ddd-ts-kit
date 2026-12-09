import { inDialect } from '../package-manager/in-dialect';
import type { BriefedSlice } from './briefed-slice';
import { designLine } from './design-line';
import { staleNamesBlock } from './stale-names-block';
import type { WorkerPlace } from './worker-place';
import { prismaSchemaOf } from '../prisma-schema';
import { ownEntry } from '../config/values/own-entry';

/**
 * A need marked blocking stops the row until the conductor does it; a note waits for the merge
 * while the run goes on. Without the mark, every need stopped the run.
 */
const REPORT_LINES = [
  'Report, always, even when you stop early, in under 200 words: slices done (commit hashes),',
  'slices not done and why, with the files left modified by an unfinished one, needs on shared',
  "files or on another context's contract, each marked blocking (a slice cannot be finished",
  'without it: a migration, a contract field, a shared file, a dependency) or note (done at the',
  'merge: a permission to grant, a registration), glossary terms added, open business questions.',
  'No code, no file contents.',
];

/**
 * The guard counts the tool calls of a context-builder and gives two notices before its turn
 * limit; a host without it leaves the count to the slices. Whatever stops the agent, what it
 * leaves is read back by `worker-scope --resume`.
 */
const BUDGET_LINES = [
  "Budget: one row is one agent's work, two at most. The guard counts your tool calls and warns you twice,",
  'early rather than late: about 30 turns before your limit (finish the slice under way, start no other) and',
  'about 12 before (stop changing code, commit what verify-slice passed, end with your report). Without',
  'these notices (another host), stop after your second slice. Stopping loses nothing: your commits, the files',
  'you leave and your report are read by `worker-scope --resume`. When your context grows long, act as at the',
  'first notice.',
];

/**
 * The briefing of a context worker, as the parallel-work skill of the plugin writes it, with
 * what the project says filled in. What only the conductor knows stays between angle brackets.
 */
export function briefingOf(place: WorkerPlace): string {
  const { context, root, trunk } = place;
  const directory = `${place.config.contextsDir}/${context}`;

  return [
    `You build the bounded context ${context} of ${place.project}.`,
    '',
    `Worktree: ${root}   Branch: ${place.branch}   Trunk: ${trunk}`,
    `Run every command from the worktree (\`cd ${root} && ...\` or \`--cwd ${root}\`).`,
    `Without node_modules: \`${inDialect('npm ci', place.config.stack.packageManager)}\`, never an install that names a package.`,
    '',
    ...scopeLines(place, directory),
    '',
    `Slices, in this order (rows of ${plansOf(place)})`,
    ...sliceLines(place.slices),
    ...staleNamesBlock(place.citations),
    '',
    `Contracts you consume (read-only): ${contractsOf(place)}`,
    '',
    `Read first, and only: ${directory}/CONTEXT.md above its \`## Reference\`, then`,
    `\`npx ddd-ts-kit describe ${context}\`. Then the \`todos\` places each generator prints.`,
    '',
    ...stepLines(place),
    '',
    ...REPORT_LINES,
  ].join('\n');
}

function stepLines({ context, trunk }: WorkerPlace): string[] {
  return [
    'For each slice: generate with --local-only --json, fill the TODO(domain) markers, replace every it.todo',
    `by a test, then \`npx ddd-ts-kit verify-slice ${context} --base ${trunk}\` (regenerate, rules on your changed`,
    "files, tests of the context, files near the size limit; findings listed apart are the trunk's) until it passes,",
    'then stage the paths it lists,',
    'one by one, never one it leaves out, and commit with the command it prints:',
    `\`feat(${context}): <slice in business words>\` with the trailer \`Slice: <row>\`.`,
    'Format with `npm run format`, then `npm run lint:fix` (a blank line asked after a wrapped line is expected);',
    'never Prettier nor a bare `npx biome`.',
    `To bring the trunk in: \`npx ddd-ts-kit merge-trunk --trunk ${trunk}\` only, never \`git merge\` alone, \`-X theirs/ours\``,
    'or `checkout --theirs/--ours` on a source file. On a stop, resolve each hunk keeping the intent of both sides,',
    '`git add` it, then `npx ddd-ts-kit merge-trunk --continue`: it commits only once no line, row or test is lost.',
    'A spec of a delivered row that a change of this branch broke is adapted in this branch, in a commit of its own.',
    '',
    ...BUDGET_LINES,
    'Your report is your final message, in the form of the report below; never write a report file.',
    '',
    'Done when: every slice is committed, `npm run verify:affected` (the whole `verify` only where that script',
    `is missing) is green in the worktree, and \`npx ddd-ts-kit todo ${context} --brief\` lists nothing but`,
    '`TODO(review)` lines: those remarks of a review are followed by the conductor, leave them.',
  ];
}

function scopeLines({ config, context, generators }: WorkerPlace, directory: string): string[] {
  return [
    'Scope',
    `- You may write: ${directory}/**, test/e2e/<use-case>.e2e.spec.ts of your slices (split by behaviour into`,
    `  test/e2e/<use-case>-<behaviour>.e2e.spec.ts when one grows long), and their helpers and worlds in`,
    `  test/e2e/support/${context}/.`,
    ...(config.stack.orm === 'prisma'
      ? [
          `- The models of your context are yours too: ${prismaSchemaOf(context)}. A stored field changes its`,
          `  column there and the mapper in the same commit; then \`${inDialect('npm run db:client', config.stack.packageManager)}\`.`,
        ]
      : []),
    `- You may not write anything else. Shared files (config, ${config.platformDir}, ${config.sourceRoot}/main.ts,`,
    '  package.json, lockfile, migrations, docs/) and other contexts are refused by the guard:',
    '  report the need, do not work around it. The shell writes inside your scope only, as the editor tools do:',
    '  inline code, a script or a test that wrote outside it stops you. Never `db:generate`: a changed stored state is',
    '  a blocking need, and the conductor generates its working migration here. A decision taken in a slice is',
    '  recorded by `generate adr` (without --deviation), and committed with it. The derived files (generated',
    '  documents, barrels, context map, dependency rules) are written by `npm run regenerate`, never by hand.',
    `- Generators you may run: ${generators.join(', ')}.`,
    '  The others the conductor ran on your branch (`prepare-row`).',
  ];
}

/** The files that hold the rows briefed; the form of their path while the conductor has yet to name the rows. */
function plansOf({ plans }: WorkerPlace): string {
  return plans.length === 0 ? 'docs/architecture/slices/<code>.md' : plans.join(', ');
}

function sliceLines(slices: readonly BriefedSlice[]): string[] {
  if (slices.length === 0) {
    return ['- #<n> <slice>: <generator commands of the row> ; rules: <invariants and failures by name>'];
  }

  return slices.flatMap((row) => [
    `- #${row.id} ${row.slice}: ${row.startWith}${row.rules === undefined ? '' : ` ; rules: ${row.rules}`}`,
    ...designLine(row),
  ]);
}

function contractsOf({ config, context }: WorkerPlace): string {
  const upstreams = ownEntry(config.contexts, context)?.upstreams ?? [];

  return upstreams.length > 0
    ? upstreams.map((upstream) => `${config.contextsDir}/${upstream.context}/published-language/`).join(', ')
    : 'none';
}
