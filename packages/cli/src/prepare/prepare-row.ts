import fs from 'node:fs';
import path from 'node:path';
import { CliError } from '../cli-error';
import { CONFIG_FILE } from '../config';
import { withGeneratorLock } from '../generator-lock';
import { gitProcess } from '../merge/git-process';
import type { PlannedCommand } from '../plan/planned-commands';
import { readSlices } from '../progress/read-slices';
import type { Slice } from '../progress/slice';
import { askedWorktree } from '../worker/asked-worktree';
import { Workspace } from '../workspace';
import { cellCommands } from './cell-commands';
import type { PreparedRow } from './prepared-row';
import { rowToPrepare } from './row-to-prepare';
import { refuseOtherWorker } from './refuse-other-worker';
import { worktreeChanges } from './worktree-changes';

/** Runs `generate` with the arguments that follow it; answers its exit code, throws what it refuses. */
export type Generate = (argv: readonly string[]) => number;

/** What `prepare-row` was asked. */
export interface PrepareRequest {
  /** The id of the row, as the `#` column writes it. */
  readonly id: string;
  /** The worktree of the worker, as given; the checkout of `root` when left out. */
  readonly worktree: string | undefined;
  readonly generate: Generate;
}

/** How many uncommitted paths a refusal names before it counts the rest. */
const NAMED_CHANGES = 5;

/**
 * Runs every generator of the `Start with` cell of one slice row, without `--local-only`, in the
 * worktree of its worker, then commits what they wrote on its branch, in one commit that names the
 * row without closing it (no `Slice:` trailer): the worker starts with its skeletons, the shared
 * files they register into included, which its own generators may not write. A command that writes
 * nothing new is left as it is: run again, it commits nothing. A refused command, or a refused
 * commit, leaves the worktree as it was.
 */
export function prepareRow(root: string, request: PrepareRequest): PreparedRow {
  const worktree = projectAt(request.worktree === undefined ? root : askedWorktree(root, request.worktree));
  const row = rowToPrepare(readSlices(new Workspace(worktree, false)), request.id);
  const commands = cellCommands(row);

  refuseOtherWorker(worktree, row);

  return withGeneratorLock({ root: worktree, command: `ddd-ts-kit prepare-row ${request.id}` }, () => {
    refuseChanges(worktree);

    return generated({ worktree, row, commands }, request.generate);
  });
}

/** The row to prepare, the commands of its cell, and the worktree they run in. */
interface Preparation {
  readonly worktree: string;
  readonly row: Slice;
  readonly commands: readonly PlannedCommand[];
}

function generated({ worktree, row, commands }: Preparation, generate: Generate): PreparedRow {
  for (const command of commands) {
    runInWorktree(worktree, command, generate);
  }

  const files = worktreeChanges(worktree);
  const message = `chore(${row.context}): prepare row #${row.id}, ${row.slice}`;

  const prepared = {
    row: row.id,
    context: row.context,
    slice: row.slice,
    worktree,
    branch: gitProcess(worktree, ['branch', '--show-current']).stdout.trim(),
    commands: commands.map(({ text }) => text),
    message,
  };

  if (files.length === 0) {
    return { ...prepared, files, commit: null, next: `Nothing left to generate: launch the worker on #${row.id}.` };
  }

  return { ...prepared, files, commit: committed(worktree, message), next: nextStep(row) };
}

/** What a command of the row was refused with. */
interface Refusal {
  readonly message: string;
  readonly fix: string;
}

const RUN_ALONE = 'Run it alone in the worktree to read why.';

function runInWorktree(worktree: string, command: PlannedCommand, generate: Generate): void {
  const refusal = refusalOf(() => generate([...command.argv, '--cwd', worktree]));

  if (refusal !== undefined) {
    restore(worktree);

    throw new CliError(
      `\`${command.text}\` was refused in ${worktree}: ${refusal.message}`,
      `Nothing was kept: the worktree is as it was. ${refusal.fix} Then correct the row or what the refusal names, and run prepare-row again.`,
    );
  }
}

/** Why a command did not write all it planned: what it threw, or the exit code it answered; undefined once it did. */
function refusalOf(run: () => number): Refusal | undefined {
  try {
    const code = run();

    return code === 0 ? undefined : { message: `it exited ${code}.`, fix: RUN_ALONE };
  } catch (error) {
    return error instanceof CliError
      ? { message: error.message, fix: error.fix }
      : { message: error instanceof Error ? error.message : String(error), fix: RUN_ALONE };
  }
}

function committed(worktree: string, message: string): string {
  gitProcess(worktree, ['add', '--all']);

  const commit = gitProcess(worktree, ['commit', '--quiet', '--message', message]);

  if (commit.status !== 0) {
    restore(worktree);

    throw new CliError(
      `git refused the commit of the prepared row in ${worktree}: ${`${commit.stdout}${commit.stderr}`.trim().split('\n').slice(-10).join('\n')}`,
      'Nothing was kept: the worktree is as it was. Settle what the hook of the project says, then run prepare-row again.',
    );
  }

  return gitProcess(worktree, ['rev-parse', '--short', 'HEAD']).stdout.trim();
}

/** The checkout as its last commit holds it: what the commands wrote is removed, the ignored files kept. */
function restore(worktree: string): void {
  gitProcess(worktree, ['reset', '--quiet', '--hard', 'HEAD']);
  gitProcess(worktree, ['clean', '--quiet', '--force', '-d']);
}

function nextStep(row: Slice): string {
  return `Launch the worker on #${row.id}: the files of its generators are there, it fills their TODO(domain) markers (\`npx ddd-ts-kit todo ${row.context}\`).`;
}

function projectAt(directory: string): string {
  if (!fs.existsSync(path.join(directory, CONFIG_FILE))) {
    throw new CliError(
      `${directory} holds no ddd-ts-kit project (${CONFIG_FILE}).`,
      'Give the worktree of the worker with --worktree <path>, as `npx ddd-ts-kit worker-scope <context>` printed it.',
    );
  }

  return fs.realpathSync(directory);
}

function refuseChanges(worktree: string): void {
  const changes = worktreeChanges(worktree);

  if (changes.length === 0) {
    return;
  }

  const more = changes.length > NAMED_CHANGES ? ` and ${changes.length - NAMED_CHANGES} more` : '';

  throw new CliError(
    `The worktree ${worktree} has uncommitted changes: ${changes.slice(0, NAMED_CHANGES).join(', ')}${more}.`,
    'prepare-row commits what the generators write and nothing else: commit or remove those changes first (left by a worker: `npx ddd-ts-kit worker-scope <context> --resume` says how to resume it), then run it again.',
  );
}
