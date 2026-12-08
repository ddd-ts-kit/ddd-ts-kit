import { readConfig } from '../config';
import { formatResume } from '../worker/format-resume';
import { openWorkerScope } from '../worker/open-worker-scope';
import { resumeWorker } from '../worker/resume-worker';
import type { WorkerScope } from '../worker/worker-scope';
import { defineCommand } from './command';
import { knownContext } from './known-context';
import { rowsOption } from './rows-option';
import { stdoutJson } from '../json/stdout-json';

/**
 * Prepares the place of one worker of a parallel build (worktree, branch, dependencies, scope file) and prints its briefing.
 * With `--resume`, reads where a stopped worker stands and prints the message or the briefing that resumes it, creating nothing.
 */
export const workerScopeCommand = defineCommand({
  name: 'worker-scope',
  positionals: '<context>',
  usage: [
    'ddd-ts-kit worker-scope <context> [--base <ref>] [--rows <id,...>] [--worktree <path>] [--branch <name>] [--no-install] [--dry-run]',
    'ddd-ts-kit worker-scope <context> --resume [--worktree <path> | --branch <name>] [--fresh]',
    'ddd-ts-kit worker-scope <context> --here [--rows <id,...>] [--base <ref>] [--dry-run]',
  ],
  options: {
    worktree: { type: 'string' },
    branch: { type: 'string' },
    base: { type: 'string' },
    rows: { type: 'string' },
    'dry-run': { type: 'boolean' },
    'no-install': { type: 'boolean' },
    resume: { type: 'boolean' },
    fresh: { type: 'boolean' },
    here: { type: 'boolean' },
  },
  run(args, io) {
    const root = args.projectRoot;
    const { config } = readConfig(root);
    const context = knownContext(config, args.positionals[0]);

    if (args.flag('resume')) {
      const resume = resumeWorker(root, { context, ...args.texts(['worktree', 'branch']), fresh: args.flag('fresh') });

      io.out(args.json ? stdoutJson(resume) : formatResume(resume));

      return 0;
    }

    const scope = openWorkerScope(root, config, {
      context,
      ...args.texts(['worktree', 'branch', 'base']),
      ...rowsOption(args.text('rows')),
      dryRun: args.flag('dry-run'),
      install: !args.flag('no-install'),
      here: args.flag('here'),
    });

    io.out(args.json ? stdoutJson(scope) : formatScope(scope));

    return 0;
  },
});

function formatScope(scope: WorkerScope): string {
  const would = scope.dryRun ? 'would be ' : '';
  const worktree = scope.created ? `${would}created` : 'kept';

  return [
    `worktree ${worktree}: ${scope.worktree} (branch ${scope.branch}, base ${scope.trunk})`,
    `scope ${would}written: ${scope.scopeFile}`,
    ...scope.notes.map((note) => `note: ${note}`),
    '',
    scope.briefing,
  ].join('\n');
}
