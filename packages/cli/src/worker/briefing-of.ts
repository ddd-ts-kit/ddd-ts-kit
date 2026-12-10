import { inDialect } from '../package-manager/in-dialect';
import type { BriefedSlice } from './briefed-slice';
import { designLine } from './design-line';
import { staleNamesBlock } from './stale-names-block';
import type { WorkerPlace } from './worker-place';
import { prismaSchemaOf } from '../prisma-schema';
import { ownEntry } from '../config/values/own-entry';

/**
 * The briefing of a context worker, as the parallel-work skill of the plugin writes it, with
 * what the project says filled in: what varies from one worker to the next, and the few commands
 * that carry its context and its trunk. What holds for every worker is in the instructions of the
 * `context-builder` agent and in `standingRulesOf`, which the last lines name for another reader.
 * What only the conductor knows stays between angle brackets.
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
    `Read first, and only: ${directory}/CONTEXT.md above its \`## Reference\`, then \`npx ddd-ts-kit describe ${context}\`.`,
    '',
    ...stepLines(place),
    '',
    'Not the `context-builder` agent (a developer, a session of another host)? The standing rules of a worker, which',
    `that agent has in its instructions: \`npx ddd-ts-kit worker-scope ${context} --standing-rules\`. Read them first.`,
  ].join('\n');
}

function stepLines({ context, trunk }: WorkerPlace): string[] {
  return [
    `Each slice: its commands with --local-only --json, then \`npx ddd-ts-kit verify-slice ${context} --base ${trunk}\``,
    `until it passes, then the commit it prints: \`feat(${context}): <slice in business words>\`, trailer \`Slice: <row>\`.`,
    `To bring the trunk in: \`npx ddd-ts-kit merge-trunk --trunk ${trunk}\` only.`,
    'Done when: every slice is committed, `npm run verify:affected` is green in the worktree and',
    `\`npx ddd-ts-kit todo ${context} --brief\` lists nothing but \`TODO(review)\` lines: the conductor follows those, leave them.`,
    'Report: your final message, always, even when you stop early, in the form your instructions give.',
  ];
}

function scopeLines({ config, context }: WorkerPlace, directory: string): string[] {
  return [
    'Scope',
    `- You may write: ${directory}/**, test/e2e/<use-case>.e2e.spec.ts of your slices, and their helpers and`,
    `  worlds in test/e2e/support/${context}/.`,
    ...(config.stack.orm === 'prisma'
      ? [
          `- The models of your context are yours too: ${prismaSchemaOf(context)}; then \`${inDialect('npm run db:client', config.stack.packageManager)}\`.`,
        ]
      : []),
    `- Nothing else: shared files (config, ${config.platformDir}, ${config.sourceRoot}/main.ts, package.json, lockfile,`,
    '  migrations, docs/) and other contexts are refused by the guard. Report the need, do not work around it.',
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
