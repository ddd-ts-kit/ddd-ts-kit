import { CliError } from '../cli-error';
import { resolvedTrunk } from '../commit/resolved-trunk';
import { readConfig } from '../config';
import { formatPlan } from '../plan/format-plan';
import { planWaves } from '../plan/plan-waves';
import { readyNow } from '../plan/ready-now';
import { replayPlan } from '../plan/replay-plan';
import type { WavePlan } from '../plan/wave-plan';
import { namedPlan } from '../progress/plan-files/named-plan';
import { planFiles } from '../progress/plan-files/plan-files';
import { THE_PLAN } from '../progress/plan-files/plan-places';
import { readSlices } from '../progress/read-slices';
import type { Slice } from '../progress/slice';
import { Workspace } from '../workspace';
import { defineCommand } from './command';
import { generate } from './generate';
import type { Io } from './io';
import { stdoutJson } from '../json/stdout-json';

/**
 * Orders the rows of the plan not done, of the project or of one context, in waves cut
 * into batches of one or two rows, with the command that briefs each batch and the order of the
 * merges. Exits 1, without waves, while a cycle, an unknown dependency, a row without owner or a row whose id or context is not one a command can carry
 * keeps the rows from being ordered, or while a planned command, replayed in a copy of the
 * project, introduces a name the glossary of its context does not hold or is refused by the
 * generator for any other reason. With `--ready`, only the first wave, whose dependencies are all done,
 * and the later ones counted.
 */
export const planWavesCommand = defineCommand({
  name: 'plan-waves',
  positionals: '[<context>]',
  options: { ready: { type: 'boolean' } },
  run(args, io) {
    const root = args.projectRoot;
    const ws = new Workspace(root, false);
    const rows = readSlices(ws, { archived: true });

    if (rows === undefined) {
      throw new CliError(
        `No file of the plan, ${THE_PLAN}, has a slices table.`,
        'Plan the slices first (the skill ddd-ts-kit:plan-slices writes the table), then run plan-waves again.',
      );
    }

    const context = contextOf(rows, args.positionals[0]);

    const plan = withReplay(
      root,
      rows,
      planWaves(rows, {
        context,
        contexts: Object.keys(readConfig(root).config.contexts),
        trunk: resolvedTrunk(root),
        file: namedPlan(planFiles(ws)),
      }),
    );

    const shown = args.flag('ready') ? readyNow(plan) : plan;

    io.out(args.json ? stdoutJson(shown) : formatPlan(shown));

    return plan.problems.length === 0 ? 0 : 1;
  },
});

/** The plan, once the rows can be ordered, with what the replay of its commands found: no waves while a worker would be refused. */
function withReplay(root: string, rows: readonly Slice[], plan: WavePlan): WavePlan {
  if (plan.problems.length > 0) {
    return plan;
  }

  const { problems, started } = replayPlan(root, rows, {
    context: plan.context,
    generate: (argv, probe) => void generate(argv, SILENT, probe),
  });

  return problems.length === 0
    ? { ...plan, started }
    : { ...plan, problems, waves: [], mergeOrder: [], otherStories: [], started };
}

/** The replayed commands print nothing: their report would describe a copy of the project. */
const SILENT: Io = { out: () => undefined, err: () => undefined };

/** The context asked for, which a row of the file must name; null when none is. */
function contextOf(rows: readonly Slice[], asked: string | undefined): string | null {
  if (asked === undefined) {
    return null;
  }

  const contexts = [...new Set(rows.map((row) => row.context))].sort();

  if (!contexts.includes(asked)) {
    throw new CliError(`No row of the plan is in the context "${asked}".`, `Use one of: ${contexts.join(', ')}.`);
  }

  return asked;
}
