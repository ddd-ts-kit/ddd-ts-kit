import type { DoctorFinding } from '../doctor-finding';
import { lineOf } from '../line-of';
import { UPGRADE_MOVES } from './upgrade-moves';

/**
 * A move is said with its own fix, what its line of the changelog asks, and the command that
 * makes some of them is named when it has a place to write. What the table does
 * not look for is said each time: a list without a move is not a changelog without a step.
 */
export function moveLines(moves: readonly DoctorFinding[], since: string): string[] {
  const known = `it looks for ${UPGRADE_MOVES.length}, from ${UPGRADE_MOVES[0]?.version} on, those a pattern finds exactly, and node_modules/ddd-ts-kit/CHANGELOG.md holds every \`To move:\` line of each version`;

  if (moves.length === 0) {
    return [
      `No move of the versions after ${since} that doctor finds in the files of a project is left in this one: ${known}.`,
    ];
  }

  const made = moves.reduce((count, { rewritable }) => count + (rewritable ?? 0), 0);

  return [
    `What the versions after ${since} ask of this project, found in its files:`,
    ...moves.map(lineOf),
    '',
    ...(made === 0
      ? []
      : [
          `fix: \`npx ddd-ts-kit apply-moves --since ${since}\` makes the moves whose new form is certain, ${made} of the places above, and names each place it leaves to you (\`--dry-run\` shows what it would do).`,
        ]),
    `note: doctor lists the moves it finds in the files of a project: ${known}. \`npm run typecheck\` names each place that no longer compiles.`,
  ];
}
