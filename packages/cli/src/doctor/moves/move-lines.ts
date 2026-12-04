import type { DoctorFinding } from '../doctor-finding';
import { lineOf } from '../line-of';
import { UPGRADE_MOVES } from './upgrade-moves';

/**
 * A move is said with its own fix, what its line of the changelog asks. What the table does
 * not look for is said each time: a list without a move is not a changelog without a step.
 */
export function moveLines(moves: readonly DoctorFinding[], since: string): string[] {
  const known = `it looks for ${UPGRADE_MOVES.length}, from ${UPGRADE_MOVES[0]?.version} on, those a pattern finds exactly, and node_modules/ddd-ts-kit/CHANGELOG.md holds every \`To move:\` line of each version`;

  if (moves.length === 0) {
    return [
      `No move of the versions after ${since} that doctor finds in the files of a project is left in this one: ${known}.`,
    ];
  }

  return [
    `What the versions after ${since} ask of this project, found in its files:`,
    ...moves.map(lineOf),
    '',
    `note: doctor lists the moves it finds in the files of a project: ${known}. \`npm run typecheck\` names each place that no longer compiles.`,
  ];
}
