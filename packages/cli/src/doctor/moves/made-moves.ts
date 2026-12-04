import { newerThan } from './newer-than';
import type { ProjectFiles } from './project-files';
import type { UpgradeMove } from './upgrade-move';
import { UPGRADE_MOVES } from './upgrade-moves';

/** One move a project waits for: every place found, and the places still found once what is certain is written. */
export interface WaitingMove {
  readonly move: UpgradeMove;
  readonly places: readonly string[];
  /** The places a person makes: all of them for a move no rewrite makes. */
  readonly left: readonly string[];
}

/** What the moves of the versions after `since` ask of a project, and what making the certain ones writes. */
export interface MadeMoves {
  /** The moves the project waits for, in the order of the table. */
  readonly waiting: readonly WaitingMove[];
  /** The sources written again, by their path, each with the names of the moves made in it. */
  readonly rewritten: ReadonlyMap<string, { readonly text: string; readonly moves: readonly string[] }>;
}

/**
 * Makes, in memory, each move of the versions after `since` that has a rewrite, one after the
 * other on the sources the one before left. What is left of a move is what its places still find
 * in the project as rewritten: `doctor --since` and `apply-moves` read one list.
 */
export function madeMoves(project: ProjectFiles, since: string): MadeMoves {
  const moves = UPGRADE_MOVES.filter(({ version }) => newerThan(version, since));
  const rewritten = new Map<string, { text: string; moves: string[] }>();
  let written = project;

  for (const { name, rewrite } of moves) {
    if (rewrite === undefined) {
      continue;
    }

    for (const source of written.sources) {
      const text = rewrite(source);

      if (text !== source.text) {
        rewritten.set(source.file, { text, moves: [...(rewritten.get(source.file)?.moves ?? []), name] });
      }
    }

    written = project.rewritten(new Map([...rewritten].map(([file, { text }]) => [file, text])));
  }

  const waiting = moves
    .map((move) => ({ move, places: move.places(project), left: move.places(written) }))
    .filter(({ places }) => places.length > 0);

  return { waiting, rewritten };
}
