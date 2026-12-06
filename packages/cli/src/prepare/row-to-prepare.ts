import { CliError } from '../cli-error';
import { THE_PLAN } from '../progress/plan-files/plan-places';
import { SLICE_STATUS, type Slice } from '../progress/slice';

/** The kind of row a worker builds, whose generators `prepare-row` runs. */
const SLICE_KIND = 'slice';

/**
 * The row of the plan `prepare-row` was asked for, in whichever of its files: one `slice` row not done, which its id
 * names alone. Refused otherwise, with the rows it could prepare.
 */
export function rowToPrepare(rows: readonly Slice[] | undefined, id: string): Slice {
  if (rows === undefined) {
    throw new CliError(
      `No file of the plan, ${THE_PLAN}, has a slices table.`,
      'Plan the slices first (the skill ddd-ts-kit:plan-slices writes the table), then run prepare-row again.',
    );
  }

  const named = rows.filter((row) => row.id === id.replace(/^#/, ''));
  const [row] = named;

  if (row === undefined || named.length > 1) {
    throw new CliError(
      named.length > 1 ? `Two rows of the plan have the id "${id}".` : `No row of the plan has the id "${id}".`,
      `Give the id of one slice row not done, as the # column writes it: ${preparable(rows)}.`,
    );
  }

  return refuseUnpreparable(row);
}

function refuseUnpreparable(row: Slice): Slice {
  if (row.kind !== SLICE_KIND) {
    throw new CliError(
      `Row #${row.id} is a ${row.kind} row: prepare-row prepares a slice row, which a worker builds.`,
      'A contract or skeleton row is the conductor\'s own: run its commands on the trunk and commit them there (skill ddd-ts-kit:parallel-work, "Prepare the trunk").',
    );
  }

  if (row.status === SLICE_STATUS.done) {
    throw new CliError(
      `Row #${row.id} is done: nothing is left to prepare.`,
      'Prepare a row not done: `npx ddd-ts-kit plan-waves` lists them, with the batch of each worker.',
    );
  }

  return row;
}

function preparable(rows: readonly Slice[]): string {
  const ids = rows.filter((row) => row.kind === SLICE_KIND && row.status !== SLICE_STATUS.done).map((row) => row.id);

  return ids.length === 0 ? 'the plan has none' : ids.join(', ');
}
