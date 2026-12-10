import path from 'node:path';
import { WORKER_SCOPE_FILE } from '../commit/worker-scope-file';
import { readConfig } from '../config';
import { KINDS } from '../generate/kinds';
import { formatResume } from '../worker/format-resume';
import { openWorkerScope } from '../worker/open-worker-scope';
import { readWorkerFile } from '../worker/read-worker-file';
import { resumeWorker } from '../worker/resume-worker';
import { standingRulesOf } from '../worker/standing-rules-of';
import { workerGenerators } from '../worker/worker-generators';
import type { WorkerScope } from '../worker/worker-scope';
import { defineCommand } from './command';
import { knownContext } from './known-context';
import { rowsOption } from './rows-option';
import { stdoutJson } from '../json/stdout-json';

/**
 * Prepares the place of one worker of a parallel build (worktree, branch, dependencies, scope file) and prints its briefing.
 * With `--resume`, reads where a stopped worker stands and prints the message or the briefing that resumes it, creating nothing.
 * With `--standing-rules`, prints what holds for every worker and the briefing leaves to the agent, creating nothing.
 */
export const workerScopeCommand = defineCommand({
  name: 'worker-scope',
  positionals: '<context>',
  usage: [
    'ddd-ts-kit worker-scope <context> [--base <ref>] [--rows <id,...>] [--worktree <path>] [--branch <name>] [--no-install] [--dry-run]',
    'ddd-ts-kit worker-scope <context> --resume [--worktree <path> | --branch <name>] [--fresh]',
    'ddd-ts-kit worker-scope <context> --here [--rows <id,...>] [--base <ref>] [--dry-run]',
    'ddd-ts-kit worker-scope <context> --standing-rules [--base <ref>]',
  ],
  exclusive: [
    ['standing-rules', 'resume'],
    ['standing-rules', 'here'],
    ['standing-rules', 'rows'],
    ['standing-rules', 'worktree'],
    ['standing-rules', 'branch'],
    ['standing-rules', 'no-install'],
    ['standing-rules', 'dry-run'],
    ['standing-rules', 'fresh'],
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
    'standing-rules': { type: 'boolean' },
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

    if (args.flag('standing-rules')) {
      const trunk = args.text('base') ?? readWorkerFile(path.join(root, WORKER_SCOPE_FILE))?.base ?? '<trunk>';

      const standingRules = standingRulesOf({ config, context, trunk, generators: workerGenerators(KINDS) });

      io.out(args.json ? stdoutJson({ context, trunk, standingRules }) : standingRules);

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
