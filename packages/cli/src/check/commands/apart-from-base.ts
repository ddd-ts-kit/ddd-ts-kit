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

/** Where the change moved each file it renamed since the fork, paths relative to the project. */
type Moves = ReadonlyMap<string, string>;

/** The commit the branch left the trunk at, in the project, and the files the change renamed since. */
interface Fork {
  readonly root: string;
  readonly commit: string;
  readonly moves: Moves;
}

/** A rename `git diff -M --name-status -z` prints: its status, then the two paths, each closed by a null character. */
const RENAME = /R\d*\0([^\0]*)\0([^\0]*)\0/g;

/**
 * The findings reported since a commit, told apart by their fingerprint: one the base already
 * reported, at a severity as high, is listed apart in `before` and counts for nothing; the others
 * are the change's. A warning the change raises to an error is the change's. A finding of the base
 * is read at the path the change moved its file to, and a number of a message (a line, a count of
 * lines) is not compared: it shifts when a line is added above. The base is read only when a
 * finding sits on a file it held: one on a new file cannot be the base's.
 */
export function apartFromBase(reported: Violation[], run: CheckResult, { root, commit, rules }: Base): CheckResult {
  const fork = reported.length === 0 ? undefined : forkFrom(root, commit);
  const atBase: Severities = fork !== undefined && heldAt(fork, reported) ? severitiesAt(fork, rules) : new Map();
  const before: Violation[] = [];
  const kept: Violation[] = [];

  for (const { violation, fingerprint } of fingerprinted(reported, withoutNumbers)) {
    const had = atBase.get(fingerprint);

    (had === 'error' || had === violation.severity ? before : kept).push(violation);
  }

  return { ...summarize(kept, run), before };
}

/** A finding as it is compared with the base: the numbers of its message left out. */
function withoutNumbers(violation: Violation): Violation {
  return { ...violation, message: violation.message.replace(/\b\d+\b/g, '#') };
}

/** The fork of the branch, and the files renamed since, staged or committed, as `git diff -M` recognises them. */
function forkFrom(root: string, commit: string): Fork {
  const fork = forkOf(root, commit);
  const renames = runGit(root, ['diff', '-M', '--name-status', '--relative', '--diff-filter=R', '-z', fork]) ?? '';

  return {
    root,
    commit: fork,
    moves: new Map([...renames.matchAll(RENAME)].map(([, from = '', to = '']) => [from, to])),
  };
}

/** Whether the fork held one of the files the findings sit on, under its name there. */
function heldAt({ root, commit, moves }: Fork, reported: readonly Violation[]): boolean {
  const formerly = new Map([...moves].map(([from, to]) => [to, from]));
  const files = [...new Set(reported.map(({ file }) => formerly.get(file) ?? file))];

  return (runGit(root, ['ls-tree', '--name-only', commit, '--', ...files]) ?? '') !== '';
}

/**
 * The fingerprints of what the rules report on the project at the fork, with their severity, each
 * at the path the change moved its file to. The tree of that commit is written under the temporary
 * directory of the system, as `digest` reads a base, judged there with the config it held, and removed.
 */
function severitiesAt({ root, commit, moves }: Fork, rules: readonly string[]): Severities {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'ddd-ts-kit-base-'));
  const tree = path.join(scratch, 'tree');

  const moved = (violation: Violation): Violation => ({
    ...withoutNumbers(violation),
    file: moves.get(violation.file) ?? violation.file,
  });

  try {
    const found = writeTreeAt(root, commit, tree) ? findingsIn(tree, rules) : [];

    return new Map(fingerprinted(found, moved).map(({ violation, fingerprint }) => [fingerprint, violation.severity]));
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
