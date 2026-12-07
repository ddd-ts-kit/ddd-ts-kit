import { trunkExample } from '../commit/trunk-example';
import { changedPaths } from '../affected/changed-paths';
import { everything } from '../affected/everything';
import { formatSelection } from '../affected/format-selection';
import { runAffected } from '../affected/run-affected';
import { selectAffected } from '../affected/select-affected';
import type { Selection } from '../affected/selection';
import { uncommittedPaths } from '../affected/uncommitted-paths';
import { CliError } from '../cli-error';
import { commitOf } from '../commit/commit-of';
import { readConfig, type Config } from '../config';
import type { Arguments } from './arguments';
import { defineCommand } from './command';

const FORMATS = ['text', 'json', 'github', 'env'] as const;

/**
 * `affected`: what a pull request has to run, read from the context map and the paths that
 * differ between two commits. Without `--base` everything is selected, which is what the
 * default branch runs; so is it whenever git cannot give the difference, a ref that names no
 * commit included (`origin/HEAD` is read from origin/main, then origin/master, in a clone that never recorded it). A value
 * that starts with a dash is refused: no ref does, and git would read it as one of its options.
 * `--run <script>` runs
 * that script of the project on the selection, as the pipeline does: the pre-push hook of a
 * project tests the contexts its branch reaches, not every context. `--uncommitted` adds the
 * changes not committed yet, modified or new and not ignored, for a run on the files on disk:
 * `verify:affected` tests the contexts a correction reaches before it is committed. Without it the
 * selection is the commits alone, what a push or a pull request sends.
 */
export const affectedCommand = defineCommand({
  name: 'affected',
  usage: [
    'ddd-ts-kit affected [--base <git-ref>] [--head <git-ref>] [--format text|json|github|env]',
    'ddd-ts-kit affected --base <git-ref> [--uncommitted] --run <script>',
  ],
  options: {
    base: { type: 'string' },
    head: { type: 'string' },
    format: { type: 'string', values: FORMATS },
    run: { type: 'string' },
    uncommitted: { type: 'boolean' },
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

function selectionFor(root: string, config: Config, args: Arguments<'base' | 'head', 'uncommitted'>): Selection {
  const base = args.text('base');

  if (base === undefined || base === '') {
    return everything(config, 'no base to compare with');
  }

  const head = args.text('head') ?? 'HEAD';
  const onDisk = args.flag('uncommitted');

  refuseOption(root, 'base', base);
  refuseOption(root, 'head', head);

  if (onDisk && head !== 'HEAD') {
    throw new CliError(
      `--uncommitted counts the changes on disk, which sit on HEAD, not on ${head}.`,
      'Drop --head, or drop --uncommitted to compare two commits.',
    );
  }

  const changed = changedPaths(root, trunkFor(root, base), head);
  const uncommitted = onDisk ? uncommittedPaths(root) : [];

  return changed === undefined || uncommitted === undefined
    ? everything(config, `git cannot tell what changed since ${base}`)
    : selectAffected(config, [...changed, ...uncommitted]);
}

/** What a clone names its trunk when `origin/HEAD` was never set: `git remote set-head origin --auto` sets it. */
const TRUNKS = ['origin/main', 'origin/master'];

/**
 * The base to compare with: `origin/HEAD`, which the scripts and the pre-push hook of a project
 * name, stands for the trunk of origin, and a clone that never recorded it (a `git init` followed
 * by `git remote add`, a fetch of one branch) still has `origin/main` or `origin/master`. Without
 * this the selection was everything, and the check of a review loop as long as the whole gate.
 */
function trunkFor(root: string, base: string): string {
  if (base !== 'origin/HEAD' || commitOf(root, base) !== undefined) {
    return base;
  }

  return TRUNKS.find((trunk) => commitOf(root, trunk) !== undefined) ?? base;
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
