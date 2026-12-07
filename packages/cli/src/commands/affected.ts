import { trunkExample } from '../commit/trunk-example';
import { changedPaths } from '../affected/changed-paths';
import { everything } from '../affected/everything';
import { formatSelection } from '../affected/format-selection';
import { runAffected } from '../affected/run-affected';
import { selectAffected } from '../affected/select-affected';
import type { Selection } from '../affected/selection';
import { uncommittedPaths } from '../affected/uncommitted-paths';
import { CliError } from '../cli-error';
import { readConfig, type Config } from '../config';
import type { Arguments } from './arguments';
import { defineCommand } from './command';

const FORMATS = ['text', 'json', 'github', 'env'] as const;

/**
 * `affected`: what a pull request has to run, read from the context map and the paths that
 * differ between two commits. Without `--base` everything is selected, which is what the
 * default branch runs; so is it whenever git cannot give the difference, a ref that names no
 * commit included (the pre-push hook of a clone without origin/HEAD runs everything). A value
 * that starts with a dash is refused: no ref does, and git would read it as one of its options.
 * `--run <script>` runs
 * that script of the project on the selection, as the pipeline does: the pre-push hook of a
 * project tests the contexts its branch reaches, not every context, and `verify:affected` the
 * contexts a correction reaches. The script runs on the files on disk, so without `--head` its
 * selection also counts the changes not committed yet.
 */
export const affectedCommand = defineCommand({
  name: 'affected',
  usage: [
    'ddd-ts-kit affected [--base <git-ref>] [--head <git-ref>] [--format text|json|github|env]',
    'ddd-ts-kit affected --base <git-ref> --run <script>',
  ],
  options: {
    base: { type: 'string' },
    head: { type: 'string' },
    format: { type: 'string', values: FORMATS },
    run: { type: 'string' },
  },
  run(args, io) {
    const format = args.format('text');

    const root = args.projectRoot;
    const { config } = readConfig(root);
    const selection = selectionFor(root, config, args);
    const script = args.text('run');

    if (script !== undefined) {
      return runAffected({ root, manager: config.stack.packageManager, selection, script }, io);
    }

    io.out(formatSelection(selection, format));

    return 0;
  },
});

/** A script runs on the files on disk: without `--head`, its selection counts what is not committed yet. */
function selectionFor(root: string, config: Config, args: Arguments<'base' | 'head' | 'run'>): Selection {
  const base = args.text('base');

  if (base === undefined || base === '') {
    return everything(config, 'no base to compare with');
  }

  const head = args.text('head') ?? 'HEAD';
  const onDisk = args.text('run') !== undefined && args.text('head') === undefined;

  refuseOption(root, 'base', base);
  refuseOption(root, 'head', head);

  const changed = changedPaths(root, base, head);
  const uncommitted = onDisk ? uncommittedPaths(root) : [];

  return changed === undefined || uncommitted === undefined
    ? everything(config, `git cannot tell what changed since ${base}`)
    : selectAffected(config, [...changed, ...uncommitted]);
}

/** A value git would read as one of its options: `--base=--output=<file>` once wrote the difference into that file. */
function refuseOption(root: string, option: string, ref: string): void {
  if (ref.startsWith('-')) {
    throw new CliError(
      `${ref} is not a commit of this repository: no ref starts with a dash.`,
      `Name a branch, a tag or a commit: \`--${option} ${trunkExample(root)}\`.`,
    );
  }
}
