import { CliError } from '../cli-error';
import { stdoutJson } from '../json/stdout-json';
import { prepareRow } from '../prepare/prepare-row';
import type { PreparedRow } from '../prepare/prepared-row';
import { defineCommand } from './command';
import { generate } from './generate';
import type { Io } from './io';

/**
 * Prepares one slice row for its worker: runs every generator of its `Start with` cell in the
 * worktree of the worker (by default the current checkout), shared files included, and commits
 * what they wrote on its branch. The conductor's step before it launches the worker on the row.
 */
export const prepareRowCommand = defineCommand({
  name: 'prepare-row',
  positionals: '<id>',
  options: { worktree: { type: 'string', value: '<path>' } },
  run(args, io) {
    const [id] = args.positionals;

    if (id === undefined) {
      throw new CliError(
        'prepare-row needs the id of a row of docs/architecture/slices.md.',
        'Usage: ddd-ts-kit prepare-row <id> [--worktree <path>]',
      );
    }

    const prepared = prepareRow(args.projectRoot, {
      id,
      worktree: args.text('worktree'),
      generate: (argv) => generate(argv, SILENT),
    });

    io.out(args.json ? stdoutJson(prepared) : formatPrepared(prepared));

    return 0;
  },
});

/** The generators print nothing: the report of prepare-row says what they wrote. */
const SILENT: Io = { out: () => undefined, err: () => undefined };

function formatPrepared(prepared: PreparedRow): string {
  const commands = `${prepared.commands.length} command${prepared.commands.length === 1 ? '' : 's'}`;

  if (prepared.commit === null) {
    return `row #${prepared.row}: nothing left to generate in ${prepared.worktree}: its ${commands} write nothing new.\nNext: ${prepared.next}`;
  }

  return [
    `row #${prepared.row} prepared in ${prepared.worktree} (branch ${prepared.branch}): ${commands} run, ${prepared.files.length} files committed in ${prepared.commit} "${prepared.message}".`,
    ...prepared.files.map((file) => `  ${file}`),
    `Next: ${prepared.next}`,
  ].join('\n');
}
