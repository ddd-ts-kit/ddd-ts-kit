import { designOf } from '../citations/design-of';
import { rowDocuments } from '../citations/row-documents';
import { CliError } from '../cli-error';
import { planWaves } from '../plan/plan-waves';
import { readSliceRules } from '../progress/read-slice-rules';
import { readFiledSlices } from '../progress/read-filed-slices';
import type { Slice } from '../progress/slice';
import type { BriefedSlice } from './briefed-slice';
import type { RowsSource } from './rows-source';

/** The rows a worker is briefed on, with their rules, and what the conductor should know about them. */
export interface BriefedRows {
  readonly slices: readonly BriefedSlice[];
  /** The files of the plan that hold these rows, each once, by their path from the root of the project. */
  readonly plans: readonly string[];
  readonly notes: readonly string[];
  /** The root of the checkout the rows were read in. */
  readonly checkout: string;
}

/** Past this many rows, an agent runs out of turns or context before its report. */
const ROWS_PER_AGENT = 2;

/**
 * The rows of the plan for one worker, the archive read for the rows they wait for: the ids asked for, in the order given, or by
 * default the first batch `plan-waves` cuts for the context (one or two rows still to do on one
 * aggregate: one agent's work), with a note naming the next. A row asked for must exist once and
 * belong to the context. Ids are compared as text.
 */
export function briefedRows(source: RowsSource, context: string, ids: readonly string[] | undefined): BriefedRows {
  const { workspace: ws, file } = source;
  const filed = readFiledSlices(ws, { archived: true }) ?? [];
  const rows = filed.map(({ row }) => row);
  const rules = readSliceRules(ws, { archived: true });

  const batch =
    ids === undefined ? firstBatch(rows, context) : { rows: asked(rows, { context, file }, ids), notes: [] };

  const parts = batch.rows.length === 0 ? [] : rowDocuments(ws.root, rows);
  const slices = batch.rows.map((row) => ({ ...row, rules: rules.get(row.id), design: designOf(parts, row.id) }));

  const notes = [...source.notes, ...batch.notes, ...doneNotes(slices, ids), ...sizeNotes(slices, context)];

  const briefed = new Set(slices.map((row) => row.id));
  const plans = [...new Set(filed.filter(({ row }) => briefed.has(row.id)).map(({ file }) => file))];

  return { slices, plans, notes, checkout: ws.root };
}

/** The rows of the first batch of the context still to do; every row still to do when the plan cannot be ordered. */
function firstBatch(rows: readonly Slice[], context: string): { rows: Slice[]; notes: string[] } {
  const todo = rows.filter((row) => row.owner === context && row.status === 'todo');
  const plan = planWaves(rows, { context });

  if (plan.problems.length > 0) {
    return { rows: todo, notes: [] };
  }

  const batches = plan.waves
    .flatMap((wave) => wave.batches)
    .map((batch) =>
      todo.filter((row) => batch.owner === context && batch.rows.some((planned) => planned.id === row.id)),
    )
    .filter((batchRows) => batchRows.length > 0);

  const [first = [], second] = batches;

  if (second === undefined) {
    return { rows: first, notes: [] };
  }

  const ids = second.map((row) => row.id).join(',');

  return {
    rows: first,
    notes: [
      `Briefed the first of ${batches.length} batches of ${context} still to do, one agent's work; the next: \`npx ddd-ts-kit worker-scope ${context} --rows ${ids}\`, once this one is committed.`,
    ],
  };
}

function asked(
  rows: readonly Slice[],
  { context, file }: { context: string; file: string },
  ids: readonly string[],
): Slice[] {
  return ids.map((id) => {
    const matching = rows.filter((row) => row.id === id);
    const [row] = matching;

    if (row === undefined) {
      throw new CliError(
        `Row #${id} is not in ${file}.`,
        `Pass the ids of the # column as written (\`--rows 4.15,4.16\`); \`npx ddd-ts-kit status\` lists them. A row written on another branch is read from the worktree of that branch: \`--worktree <its path>\`.`,
      );
    }

    if (matching.length > 1) {
      throw new CliError(
        `Row #${id} appears ${matching.length} times in ${file}.`,
        'Number every row once across the files of the plan (`npx ddd-ts-kit status` names the numbers used twice), then brief again.',
      );
    }

    if (row.owner !== context) {
      throw new CliError(
        `Row #${id} is owned by ${row.owner || 'nobody'}, not by ${context}.`,
        `Brief that row to the worker of its owner, or change its Owner column to ${context} in ${file} first.`,
      );
    }

    return row;
  });
}

function doneNotes(slices: readonly BriefedSlice[], ids: readonly string[] | undefined): string[] {
  if (ids === undefined) {
    return [];
  }

  return slices
    .filter((row) => row.status === 'done')
    .map((row) => `Row #${row.id} is marked done in the plan: brief it again only to rework it.`);
}

function sizeNotes(slices: readonly BriefedSlice[], context: string): string[] {
  if (slices.length <= ROWS_PER_AGENT) {
    return [];
  }

  return [
    `${slices.length} rows in one briefing: an agent holds ${ROWS_PER_AGENT} at most before its turns or its context run out. Brief one agent per row, in sequence, with \`npx ddd-ts-kit worker-scope ${context} --rows <id>\`.`,
  ];
}
