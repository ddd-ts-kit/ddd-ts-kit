import { boundarySignals } from '../boundaries/boundary-signals';
import { formatBoundaries } from '../boundaries/format-boundaries';
import { readBoundaryFacts } from '../boundaries/read-boundary-facts';
import { readConfig } from '../config';
import { mergeInProgress } from '../merge/merge-in-progress';
import { inDialect } from '../package-manager/in-dialect';
import { formatProgress } from '../progress/format-progress';
import type { Progress } from '../progress/progress';
import { readyRows } from '../progress/ready-rows';
import { readProgress } from '../progress/read-progress';
import { formatWorkers } from '../worker/format-workers';
import { landedRows } from '../worker/landed-rows';
import { readWorkers } from '../worker/read-workers';
import { rowsOnBranches } from '../worker/rows-on-branches';
import { Workspace } from '../workspace';
import { defineCommand } from './command';
import { stdoutJson } from '../json/stdout-json';

/**
 * Prints where the work stands: the next step of the plan, the slices by status and by owner, the markers left in each context.
 * Each slice not done says whether it is ready on the trunk, ready once a worker's branch merges, or waiting.
 * With `--ready`, only the rows a conductor can start now: not started, every dependency done.
 * With `--workers`, the workers of a parallel build instead: who builds what in which worktree, and the files two of them change.
 * With `--boundaries`, the boundary signals instead: the facts that suggest a boundary between contexts deserves a second look.
 * With `--archived`, the rows of the stories `story-check` closed and archived are listed too.
 * It exits 0 whatever it prints: a signal is a prompt to look, and `status` counts them in one line when there are some.
 */
export const statusCommand = defineCommand({
  name: 'status',
  usage: ['ddd-ts-kit status [--workers | --ready | --boundaries] [--archived]'],
  options: {
    workers: { type: 'boolean' },
    ready: { type: 'boolean' },
    boundaries: { type: 'boolean' },
    archived: { type: 'boolean' },
  },
  exclusive: [['workers', 'ready', 'boundaries']],
  run(args, io) {
    const root = args.projectRoot;

    const workers = readWorkers(root);

    if (args.flag('workers')) {
      io.out(args.json ? stdoutJson(workers) : formatWorkers(workers));

      return 0;
    }

    const rows = { onBranches: rowsOnBranches(workers), landed: landedRows(workers) };
    const { config } = readConfig(root);
    const ws = new Workspace(root, false);
    const signals = boundarySignals(readBoundaryFacts(ws, config));

    if (args.flag('boundaries')) {
      io.out(args.json ? stdoutJson({ signals }) : formatBoundaries(signals));

      return 0;
    }

    const all = readProgress(ws, config, { ...rows, archived: args.flag('archived') });
    const merge = mergeInProgress(root);

    const said: Said = {
      progress: args.flag('ready') ? readyRows(all) : all,
      signals: signals.length,
      merge: merge === undefined ? undefined : inDialect(merge, config.stack.packageManager),
    };

    io.out(args.json ? stdoutJson(asJson(said)) : asText(said));

    return 0;
  },
});

/** What `status` says: the progress, the merge under way when there is one, and how many boundary signals there are. */
interface Said {
  readonly progress: Progress;
  readonly signals: number;
  readonly merge: string | undefined;
}

function asJson({ progress, signals, merge }: Said): object {
  return {
    ...(merge === undefined ? {} : { mergeInProgress: merge }),
    ...progress,
    ...(signals === 0 ? {} : { boundarySignals: signals }),
  };
}

/** The boundaries get one last line, and only when a signal is there to read. */
function asText({ progress, signals, merge }: Said): string {
  const counted = signals === 0 ? '' : `\n\nBoundary signals: ${signals} (ddd-ts-kit status --boundaries lists them)`;

  return `${merge === undefined ? '' : `${merge}\n\n`}${formatProgress(progress)}${counted}`;
}
