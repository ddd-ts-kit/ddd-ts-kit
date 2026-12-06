import { trunkExample } from '../commit/trunk-example';
import { loadProject } from '../check/project/load-project';
import { formatCitations } from '../citations/format-citations';
import { formatRemovals } from '../citations/format-removals';
import { openRows } from '../citations/open-rows';
import { staleNamesAt } from '../citations/stale-names-at';
import { staleNamesSince } from '../citations/stale-names-since';
import { CliError } from '../cli-error';
import { knownCommit } from '../commit/known-commit';
import { runGit } from '../commit/run-git';
import { readConfig } from '../config';
import { readSlices } from '../progress/read-slices';
import type { Slice } from '../progress/slice';
import { Workspace } from '../workspace';
import { defineCommand } from './command';
import { knownContext } from './known-context';
import { rowsOption } from './rows-option';
import { stdoutJson } from '../json/stdout-json';

/**
 * The names the design of rows not done cites that the code does not have: against a ref before
 * they are built, or, with --removed-since, those a change removes. Reads, never writes, and
 * exits 0: what it reports is for the conductor to correct in the documents.
 */
export const citedCommand = defineCommand({
  name: 'cited',
  positionals: '[<context>]',
  options: {
    rows: { type: 'string', value: '<id,...>' },
    base: { type: 'string', value: '<ref>' },
    'removed-since': { type: 'string', value: '<ref>' },
  },
  run(args, io) {
    const root = args.projectRoot;
    const { config } = readConfig(root);
    const [asked] = args.positionals;
    const slices = readSlices(new Workspace(root, false), { archived: true }) ?? [];
    const ids = rowsOption(args.text('rows')).rows;
    const rows = chosenRows(slices, asked === undefined ? undefined : knownContext(config, asked), ids);
    const since = args.text('removed-since');

    if (since !== undefined) {
      const open = openRows(root, slices);

      const selection = {
        rows: new Set(rows.filter((id) => open.has(id))),
        unlinked: asked === undefined && ids === undefined,
      };

      const removed = staleNamesSince(loadProject(root), knownRef(root, since), selection);

      io.out(args.json ? stdoutJson({ since, citations: removed }) : formatRemovals(removed, since));

      return 0;
    }

    const ref = args.text('base') ?? (runGit(root, ['branch', '--show-current'])?.trim() || 'HEAD');
    const report = staleNamesAt(root, config, { ref, commit: knownRef(root, ref), rows });

    io.out(args.json ? stdoutJson(report) : formatCitations(report, rows));

    return 0;
  },
});

/** The rows asked for, each of which must exist; by default every row not done, of the context when one is given. */
function chosenRows(
  slices: readonly Slice[],
  context: string | undefined,
  ids: readonly string[] | undefined,
): string[] {
  if (ids === undefined) {
    return slices
      .filter(
        (row) => row.status !== 'done' && (context === undefined || row.context === context || row.owner === context),
      )
      .map((row) => row.id);
  }

  const unknown = ids.find((id) => !slices.some((row) => row.id === id));

  if (unknown !== undefined) {
    throw new CliError(
      `Row #${unknown} is not in the plan, its archive counted.`,
      'Pass the ids of the # column as written (`--rows 4.15,4.16`); `npx ddd-ts-kit status` lists them.',
    );
  }

  return [...ids];
}

/** The commit a ref names, which git is given; the ref stays by its name in the report. Refused when it names none. */
function knownRef(root: string, ref: string): string {
  return knownCommit(
    root,
    ref,
    `Fetch it first (\`git fetch origin\`), or pass a branch, a tag or a commit: \`--base ${trunkExample(root)}\`.`,
  );
}
