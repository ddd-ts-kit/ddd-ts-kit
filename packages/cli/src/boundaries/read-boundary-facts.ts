import type { Config } from '../config';
import { contextSourcesOf } from '../describe/context-sources-of';
import { readConsumedEvents } from '../describe/read-consumed-events';
import { readContext } from '../docs/read-context';
import { filesUnder } from '../generate/files-under';
import { readFiledSlices } from '../progress/read-filed-slices';
import type { Workspace } from '../workspace';
import type { BoundaryFacts, Consumption, PlanRows } from './boundary-facts';

/** The facts `status --boundaries` judges, read from the handlers of the contexts, the tree and the plan. */
export function readBoundaryFacts(ws: Workspace, config: Config): BoundaryFacts {
  const contexts = ws.directories(config.contextsDir);

  return {
    contexts: contexts.map((context) => ({
      context,
      sourceFiles: sourceFilesIn(ws, `${config.contextsDir}/${context}`),
    })),
    consumptions: contexts.flatMap((consumer) => consumptionsOf(ws, config, { consumer, contexts })),
    sharedKernel: { directory: config.sharedKernelDir, sourceFiles: sourceFilesIn(ws, config.sharedKernelDir) },
    planRows: planRowsOf(ws, contexts),
  };
}

/** The `.ts` files below a directory that are no spec and sit in no `test/` folder. */
function sourceFilesIn(ws: Workspace, directory: string): number {
  return filesUnder(ws, directory).filter(
    (file) => file.endsWith('.ts') && !file.endsWith('.spec.ts') && !file.split('/').includes('test'),
  ).length;
}

/** What one context handles of each other context of the project: an event whose publisher is none of them is left out. */
function consumptionsOf(
  ws: Workspace,
  config: Config,
  { consumer, contexts }: { consumer: string; contexts: readonly string[] },
): Consumption[] {
  const consumed = readConsumedEvents(contextSourcesOf(ws, config, readContext(ws, config, consumer)));

  return contexts
    .filter((publisher) => publisher !== consumer)
    .map((publisher) => ({
      consumer,
      publisher,
      events: new Set(consumed.filter((event) => event.from === publisher).map((event) => event.type)).size,
    }))
    .filter(({ events }) => events > 0);
}

/** The rows of every file of the plan, the archive included, counted by context: a row of no context is left out. */
function planRowsOf(ws: Workspace, contexts: readonly string[]): PlanRows[] {
  const rows = readFiledSlices(ws, { archived: true }) ?? [];

  return contexts
    .map((context) => ({ context, rows: rows.filter(({ row }) => row.context === context).length }))
    .filter((count) => count.rows > 0);
}
