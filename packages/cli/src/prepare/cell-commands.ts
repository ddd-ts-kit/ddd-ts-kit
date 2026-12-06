import { CliError } from '../cli-error';
import { type PlannedCommand, plannedCommands } from '../plan/planned-commands';
import type { Slice } from '../progress/slice';

/** A text between backquotes, or the text between two of them. */
const PIECES = /`([^`]*)`|[^`]+/g;

/** What may stand between two commands of a list: punctuation, `then`, `and`. */
const SEPARATOR = /^(?:[\s,;.]|\bthen\b|\band\b)*$/i;

/** A word that sends a command out of the worktree it is run in. */
const ELSEWHERE = /^--cwd(?:=|$)/;

/**
 * The generator commands of a `Start with` cell, in their order, when the cell is a list of them
 * and nothing else: each between backquotes, whole (`generate <kind> ...`, with or without `npx
 * ddd-ts-kit`), separated by commas, semicolons, `then` or `and`. Refused otherwise, naming the
 * first piece that is no such command, since running part of a cell would leave the rest to guess.
 */
export function cellCommands(row: Slice): PlannedCommand[] {
  const pieces = [...row.startWith.matchAll(PIECES)];
  const odd = pieces.find(([piece, quoted]) => (quoted === undefined ? !SEPARATOR.test(piece) : !isCommand(quoted)));
  const commands = plannedCommands(row.startWith);

  if (odd !== undefined || commands.length === 0) {
    throw new CliError(
      `The Start with cell of row #${row.id} is not a list of generate commands: ${oddPiece(odd, row)}.`,
      'prepare-row runs the cell as written: write each command whole between backquotes (`generate <kind> <context> ...`), separated by commas, semicolons or "then", or run the generators of the row by hand on the branch of its worker and commit them there.',
    );
  }

  return commands;
}

function isCommand(quoted: string): boolean {
  const [command] = plannedCommands(`\`${quoted}\``);

  return command !== undefined && !command.argv.some((word) => ELSEWHERE.test(word));
}

function oddPiece(odd: RegExpMatchArray | undefined, row: Slice): string {
  if (odd === undefined) {
    return `"${row.startWith}" holds none`;
  }

  const [piece, quoted] = odd;

  return quoted !== undefined && quoted.includes('--cwd')
    ? `\`${quoted}\` names its own place (--cwd)`
    : `"${piece.trim()}"`;
}
