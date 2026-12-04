import type { Config } from '../../config';
import type { DoctorFinding } from '../doctor-finding';
import { madeMoves } from './made-moves';
import { ProjectFiles } from './project-files';

/** The places a line of the diagnosis names before it counts the others; `--json` lists them all. */
const NAMED = 8;

/**
 * The moves of the versions after `since` that this project still has to make, each with the
 * places found: a move whose former form the project does not write is not said. A move that
 * `apply-moves` makes in part or in whole says in how many of its places.
 */
export function moveFindings(root: string, config: Config, since: string): DoctorFinding[] {
  return madeMoves(new ProjectFiles(root, config), since).waiting.map(({ move, places, left }) => ({
    area: 'move',
    name: move.name,
    problem: move.compiles ? 'left to do' : 'no longer compiles',
    expected: `${move.version}: ${move.toMove}`,
    found: `${countedPlaces(places)}${madeByTheCommand(places.length - left.length)}`,
    version: move.version,
    places,
    ...(move.rewrite === undefined ? {} : { rewritable: places.length - left.length }),
  }));
}

/** What `apply-moves` makes of the places of a move, said where it makes some. */
function madeByTheCommand(made: number): string {
  return made === 0 ? '' : `; apply-moves makes ${made} of them`;
}

function countedPlaces(places: readonly string[]): string {
  const others = places.length - NAMED;
  const more = others > 0 ? `, and ${others} more that --json lists` : '';

  return `${places.length} ${places.length === 1 ? 'place' : 'places'}: ${places.slice(0, NAMED).join(', ')}${more}`;
}
