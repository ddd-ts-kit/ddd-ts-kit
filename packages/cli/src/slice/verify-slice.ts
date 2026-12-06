import fs from 'node:fs';
import path from 'node:path';
import { apartFromBase } from '../check/commands/apart-from-base';
import { changedSince } from '../check/commands/changed-since';
import { citedRemovals } from '../citations/cited-removals';
import { runCheck } from '../check/engine/run-check';
import { loadProject } from '../check/project/load-project';
import { CliError } from '../cli-error';
import { isRecord } from '../config/values/is-record';
import { verifyMerges } from '../merge/lost/verify-merges';
import { nearTheLimit } from './near-the-limit';
import { changedEntries } from './changed-entries';
import { planStaging } from './plan-staging';
import { recordVerification } from './record-verification';
import { runScript } from './run-script';
import { storageOfSlice } from './storage-of-slice';
import type { SliceToVerify } from './slice-to-verify';
import type { SliceVerification } from './slice-verification';
import { workerSliceOf } from './worker-slice-of';

/** The scripts a slice runs; `regenerate` arrived in 0.21. */
const SCRIPTS = ['regenerate', 'test'];

/**
 * The steps that close a slice before its commit, in one run: the derived files regenerated,
 * the architecture rules on the files changed since `since` (new ones included; what the base
 * already reported is listed apart and fails nothing), the specs of
 * the context, the merges of the branch since `since` (what one of them lost is reported but does
 * not fail the slice in this version: the check reaches projects as a warning first); then the
 * changed files near the size limit and the paths to stage. Every step runs, so that one answer
 * tells everything that is left. In the worktree of a worker, the answer names the row being
 * closed and its commit command, and is kept in `.ddd-ts-kit/verification.json` for the conductor.
 */
export function verifySlice({ root, config, context, since, sinceCommit }: SliceToVerify): SliceVerification {
  requireScripts(root);

  const manager = config.stack.packageManager;
  const regenerate = runScript({ root, manager, script: 'regenerate' });
  const changed = changedSince(root, sinceCommit);
  const project = loadProject(root);
  const run = runCheck(project, { rules: [] });

  const check = apartFromBase(
    run.violations.filter((violation) => changed.has(violation.file)),
    run,
    { root, commit: sinceCommit, rules: [] },
  );

  const tests = runScript({ root, manager, script: 'test', args: [context] });
  const merges = verifyMerges({ root, since, sinceCommit });
  const entries = changedEntries(root);

  return closedByWorker(root, {
    context,
    since,
    regenerate,
    check,
    tests,
    merges,
    nearTheLimit: nearTheLimit(root, changed),
    ...planStaging(entries, { config, context, storage: storageOfSlice({ root, config, context }, entries) }),
    citedRemovals: citedRemovals(project, sinceCommit),
    ok: regenerate.ok && check.errorCount === 0 && tests.ok,
  });
}

/** In the worktree of a worker: the row it closes and its commit command, kept for the conductor. */
function closedByWorker(root: string, verification: SliceVerification): SliceVerification {
  const worker = workerSliceOf(root, verification.context, verification.since);

  if (worker === undefined) {
    return verification;
  }

  const named = { ...verification, ...worker };

  recordVerification(root, named);

  return named;
}

function requireScripts(root: string): void {
  const manifest: unknown = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const scripts = isRecord(manifest) && isRecord(manifest['scripts']) ? manifest['scripts'] : {};
  const missing = SCRIPTS.filter((script) => typeof scripts[script] !== 'string');

  if (missing.length > 0) {
    throw new CliError(
      `package.json has no ${missing.map((script) => `"${script}"`).join(' and no ')} script.`,
      'Run `npx ddd-ts-kit init --force` to add the scripts of this version, then verify the slice again.',
    );
  }
}
