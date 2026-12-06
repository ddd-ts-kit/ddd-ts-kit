import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CliError } from '../../cli-error';
import { forkOf } from '../../commit/fork-of';
import { runGit } from '../../commit/run-git';
import { writeTreeAt } from '../../commit/write-tree-at';
import type { CheckResult } from '../engine/check-result';
import { fingerprinted } from '../engine/fingerprinted';
import { runCheck } from '../engine/run-check';
import { summarize } from '../engine/summarize';
import type { Violation } from '../model/violation';
import { loadProject } from '../project/load-project';

/** The base a run is compared with: the project, the commit the branch left, and the rules run. */
export interface Base {
  readonly root: string;
  /** A commit of the trunk: the base is where the branch left it. */
  readonly commit: string;
  readonly rules: readonly string[];
}

type Severities = ReadonlyMap<string, Violation['severity']>;

/**
 * The findings reported since a commit, told apart by their fingerprint: one the base already
 * reported, at a severity as high, is listed apart in `before` and counts for nothing; the others
 * are the change's. A warning the change raises to an error is the change's. The base is read only
 * when a finding sits on a file it held: one on a new file cannot be the base's.
 */
export function apartFromBase(reported: Violation[], run: CheckResult, { root, commit, rules }: Base): CheckResult {
  const fork = reported.length === 0 ? undefined : forkOf(root, commit);

  const atBase: Severities =
    fork !== undefined && heldAt(root, fork, reported) ? severitiesAt(root, fork, rules) : new Map();

  const before: Violation[] = [];
  const kept: Violation[] = [];

  for (const { violation, fingerprint } of fingerprinted(reported)) {
    const had = atBase.get(fingerprint);

    (had === 'error' || had === violation.severity ? before : kept).push(violation);
  }

  return { ...summarize(kept, run), before };
}

/** Whether the fork held one of the files the findings sit on, paths relative to the project. */
function heldAt(root: string, fork: string, reported: readonly Violation[]): boolean {
  const files = [...new Set(reported.map(({ file }) => file))];

  return (runGit(root, ['ls-tree', '--name-only', fork, '--', ...files]) ?? '') !== '';
}

/**
 * The fingerprints of what the rules report on the project at the fork, with their severity. The
 * tree of that commit is written under the temporary directory of the system, as `digest` reads a
 * base, judged there with the config it held, and removed.
 */
function severitiesAt(root: string, fork: string, rules: readonly string[]): Severities {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'ddd-ts-kit-base-'));
  const tree = path.join(scratch, 'tree');

  try {
    const found = writeTreeAt(root, fork, tree) ? findingsIn(tree, rules) : [];

    return new Map(fingerprinted(found).map(({ violation, fingerprint }) => [fingerprint, violation.severity]));
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

/** The findings of the base; none when it holds no config this version reads: every finding is then the change's. */
function findingsIn(tree: string, rules: readonly string[]): Violation[] {
  try {
    return runCheck(loadProject(tree), { rules }).violations;
  } catch (error) {
    /* v8 ignore next 3 -- ADR-0001: reading a project refuses with a CliError: what is left is a fault of the kit */
    if (!(error instanceof CliError)) {
      throw error;
    }

    return [];
  }
}
