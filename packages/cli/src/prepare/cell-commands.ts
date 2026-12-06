import { CliError } from '../cli-error';
import { findKind } from '../generate/find-kind';
import { writesInAContext } from '../generate/writes-in-a-context';
import { type PlannedCommand, plannedCommands } from '../plan/planned-commands';
import type { Slice } from '../progress/slice';

/** A text between backquotes, or the text between two of them. */
const PIECES = /`([^`]*)`|[^`]+/g;

/** What may stand between two commands of a list: punctuation, `then`, `and`. */
const SEPARATOR = /^(?:[\s,;.]|\bthen\b|\band\b)*$/i;

/** The words a command of a cell may not carry, and why: one sends it out of the worktree, one writes over filled files. */
const REFUSED_FLAGS: readonly { readonly flag: RegExp; readonly because: string }[] = [
  { flag: /^--cwd(?:=|$)/, because: 'names its own place (--cwd)' },
  { flag: /^--force(?:=|$)/, because: 'writes over the files a worker filled, run again (--force)' },
];

/** The first argument of a kind that writes in a context, when it names the shared kernel rather than one. */
const SHARED_KERNEL = 'shared-kernel';

/**
 * The generator commands of a `Start with` cell, in their order, when the cell is a list of them
 * and nothing else: each between backquotes, whole (`generate <kind> ...`, with or without `npx
 * ddd-ts-kit`), separated by commas, semicolons, `then` or `and`, in the context of the row or the
 * shared kernel, without `--cwd` or `--force`. Refused otherwise, naming the first piece that is
 * no such command, since running part of a cell would leave the rest to guess.
 */
export function cellCommands(row: Slice): PlannedCommand[] {
  const odd = [...row.startWith.matchAll(PIECES)]
    .map(([piece, quoted]) => (quoted === undefined ? separatorProblem(piece) : commandProblem(quoted, row)))
    .find((problem) => problem !== undefined);

  const commands = plannedCommands(row.startWith);

  if (odd !== undefined || commands.length === 0) {
    throw new CliError(
      `The Start with cell of row #${row.id} is not a list of generate commands: ${odd ?? `"${row.startWith}" holds none`}.`,
      'prepare-row runs the cell as written: write each command whole between backquotes (`generate <kind> <context> ...`), in the context of the row, separated by commas, semicolons or "then", or run the generators of the row by hand on the branch of its worker and commit them there.',
    );
  }

  return commands;
}

function separatorProblem(piece: string): string | undefined {
  return SEPARATOR.test(piece) ? undefined : `"${piece.trim()}"`;
}

function commandProblem(quoted: string, row: Slice): string | undefined {
  const [command] = plannedCommands(`\`${quoted}\``);

  if (command === undefined) {
    return `"${quoted}"`;
  }

  const refused = REFUSED_FLAGS.find(({ flag }) => command.argv.some((word) => flag.test(word)));

  if (refused !== undefined) {
    return `\`${quoted}\` ${refused.because}`;
  }

  const context = otherContext(command, row);

  return context === undefined ? undefined : `\`${quoted}\` writes in the context ${context}, not ${row.context}`;
}

/** The context a command writes in, when it is neither the context of the row nor the shared kernel. */
function otherContext({ argv }: PlannedCommand, row: Slice): string | undefined {
  const [kindName = '', context] = argv;
  const kind = findKind(kindName);

  if (kind === undefined || !writesInAContext(kind) || context === undefined) {
    return undefined;
  }

  return context === row.context || context === SHARED_KERNEL ? undefined : context;
}
