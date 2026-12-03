import type { Config } from '../../config';
import type { DoctorFinding } from '../doctor-finding';
import { newerThan } from './newer-than';
import { ProjectFiles } from './project-files';
import { UPGRADE_MOVES } from './upgrade-moves';

/** The places a line of the diagnosis names before it counts the others; `--json` lists them all. */
const NAMED = 8;

/**
 * The moves of the versions after `since` that this project still has to make, each with the
 * places found: a move whose former form the project does not write is not said.
 */
export function moveFindings(root: string, config: Config, since: string): DoctorFinding[] {
  const project = new ProjectFiles(root, config);

  return UPGRADE_MOVES.filter(({ version }) => newerThan(version, since)).flatMap((move): DoctorFinding[] => {
    const places = move.places(project);

    return places.length === 0
      ? []
      : [
          {
            area: 'move',
            name: move.name,
            problem: move.compiles ? 'left to do' : 'no longer compiles',
            expected: `${move.version}: ${move.toMove}`,
            found: countedPlaces(places),
            version: move.version,
            places,
          },
        ];
  });
}

function countedPlaces(places: readonly string[]): string {
  const others = places.length - NAMED;
  const more = others > 0 ? `, and ${others} more that --json lists` : '';

  return `${places.length} ${places.length === 1 ? 'place' : 'places'}: ${places.slice(0, NAMED).join(', ')}${more}`;
}
