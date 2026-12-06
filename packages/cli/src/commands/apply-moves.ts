import { CliError } from '../cli-error';
import { readConfig } from '../config';
import { madeMoves, type WaitingMove } from '../doctor/moves/made-moves';
import { ProjectFiles } from '../doctor/moves/project-files';
import { versionLeft } from '../doctor/moves/version-left';
import { stdoutJson } from '../json/stdout-json';
import { MigrationDraft } from '../refusals/migration-draft';
import { Workspace } from '../workspace';
import { defineCommand } from './command';
import type { Io } from './io';

const MANUAL =
  'Run the formatter and the linter with its fixes, then the type-check and the tests: the compiler names each place that no longer compiles, and a spec says what a rewrite changed.';

/**
 * Makes the moves of the versions after the one a project leaves whose new form is certain, and
 * names each place it leaves: what `doctor --since` lists, written where the code decides what to write.
 */
export const applyMovesCommand = defineCommand({
  name: 'apply-moves',
  options: { since: { type: 'string', value: '<version>' }, 'dry-run': { type: 'boolean' } },
  usage: ['ddd-ts-kit apply-moves --since <version> [--dry-run]'],
  takesTheLock: true,
  run(args, io) {
    const since = required(versionLeft(args.text('since'), 'apply-moves'));
    const { config } = readConfig(args.projectRoot);
    const draft = new MigrationDraft(new Workspace(args.projectRoot, false));
    const { waiting, rewritten } = madeMoves(new ProjectFiles(args.projectRoot, config), since);
    const left = waiting.filter((move) => move.left.length > 0).map(leftOf);

    for (const [file, { text }] of rewritten) {
      if (text === undefined) {
        draft.remove(file);
      } else {
        draft.write(file, text);
      }
    }

    if (!args.flag('dry-run')) {
      draft.commit();
    }

    print(io, args.json, {
      dryRun: args.flag('dry-run'),
      since,
      rewritten: [...rewritten].map(([file, { text, moves }]) => ({
        file,
        moves,
        ...(text === undefined ? { removed: true as const } : {}),
      })),
      left,
      manual: [...left.map(lineOf), ...(rewritten.size > 0 ? [MANUAL] : [])],
    });

    return 0;
  },
});

/** The version the project leaves: the command makes the moves of the versions after it, and of no other. */
function required(since: string | undefined): string {
  if (since === undefined) {
    throw new CliError(
      'apply-moves takes --since <version>: the version of the kit the project leaves.',
      'Write it as package.json held it before the upgrade: `ddd-ts-kit apply-moves --since 0.114.1`.',
    );
  }

  return since;
}

/** A move the command leaves, in part or whole: what to write, and each place still found once the rewrites are made. */
interface LeftMove {
  readonly name: string;
  readonly version: string;
  readonly toMove: string;
  readonly places: readonly string[];
  /** Whether the command knows a rewrite for the move: its places are then the forms it would have had to guess. */
  readonly rewritable: boolean;
}

interface Outcome {
  readonly dryRun: boolean;
  readonly since: string;
  readonly rewritten: ReadonlyArray<{
    readonly file: string;
    readonly moves: readonly string[];
    readonly removed?: true;
  }>;
  readonly left: readonly LeftMove[];
  readonly manual: readonly string[];
}

function leftOf({ move, left }: WaitingMove): LeftMove {
  const { name, version, toMove, rewrite, files } = move;

  return { name, version, toMove, places: left, rewritable: rewrite !== undefined || files !== undefined };
}

function lineOf({ name, version, toMove, places }: LeftMove): string {
  return `${places.join(', ')}: ${toMove} (${name}, ${version}).`;
}

function print(io: Io, json: boolean, outcome: Outcome): void {
  if (json) {
    io.out(stdoutJson(outcome));

    return;
  }

  const verb = (removed: boolean | undefined): string =>
    `${outcome.dryRun ? 'would ' : ''}${removed === true ? 'remove' : 'rewrite'}`.padEnd(14);

  const rewritten = outcome.rewritten.flatMap(({ file, moves, removed }) => [
    `${verb(removed)}${file}`,
    `${' '.repeat(14)}${moves.join(', ')}`,
  ]);

  const left = outcome.manual.length > 0 ? ['Left to you:', ...outcome.manual.map((line) => `  - ${line}`)] : [];

  io.out(
    rewritten.length + left.length > 0
      ? [...rewritten, ...(rewritten.length > 0 && left.length > 0 ? [''] : []), ...left].join('\n')
      : `Nothing to do: no move of the versions after ${outcome.since} that doctor finds is left in this project.`,
  );
}
