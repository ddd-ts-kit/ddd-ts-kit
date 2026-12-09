#!/usr/bin/env node
/**
 * Prepares a release in the checkout it runs in, and checks where its tag goes. It commits, pushes,
 * tags, opens and publishes nothing: each of those is a command it prints for a maintainer to run.
 *
 *   node pipeline/monorepo/release-branch.mjs <version> [--dry-run]
 *     Refuses a tree that is not clean, then runs, each step announced on one line: the version
 *     everywhere (`release-version.mjs --set`, which refuses a version before it writes anything), the
 *     lockfile, the build, the SDK client of the example (it states the version, and the build made
 *     the CLI that writes it), then the checks. It stops at the first step that fails, and before
 *     the commit: what is left to do is printed. `--dry-run` refuses the same tree and prints the
 *     steps without running one.
 *
 *   node pipeline/monorepo/release-branch.mjs --check-tag <version> [<commit>]
 *     Fetches `origin/main`, finds on it the commit whose subject starts with
 *     `chore(release): <version>` (or takes `<commit>`, for a release fixed on `main` after its
 *     commit), checks that it is an ancestor of `origin/main` and that the tree at that commit states
 *     the version (its own `release-version.mjs --expect`, what the `Release` workflow runs on the
 *     tag), and prints the `git tag` and `git push` commands. Only an administrator creates a `v*`
 *     tag, and the publication waits for the owner: this script creates no tag.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SEMVER = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
const EXAMPLE = 'examples/scheduling';
const USAGE =
  'Usage: release-branch.mjs <major.minor.patch> [--dry-run]\n       release-branch.mjs --check-tag <major.minor.patch> [<commit>]';

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2), system()));
}

/** `io` is what the script asks of the machine: `system()` here, a recorder in the test. */
export function main(args, io) {
  const dryRun = args.includes('--dry-run');
  const [first, second, third] = args.filter((arg) => arg !== '--dry-run');
  const version = first === '--check-tag' ? second : first;

  if (!SEMVER.test(version ?? '')) {
    io.error(USAGE);

    return 2;
  }

  return first === '--check-tag' ? checkTag(version, third, io) : prepare(version, dryRun, io);
}

function prepare(version, dryRun, io) {
  const dirty = io.read('git', ['status', '--porcelain']);

  if (dirty.status !== 0 || dirty.stdout.trim() !== '') {
    io.error(
      `The tree is not clean: a release is prepared from a checkout of origin/main that holds nothing else, since everything the steps write goes in its commit.\n${dirty.stdout.trimEnd()}`,
    );

    return 1;
  }

  if (io.read('git', ['rev-parse', 'HEAD']).stdout !== io.read('git', ['rev-parse', 'origin/main']).stdout) {
    io.log('note: HEAD is not origin/main as last fetched; a release branch is cut from it.');
  }

  const planned = steps(version, io.has('claude'));

  for (const [index, step] of planned.entries()) {
    const status =
      announced(step, `[${index + 1}/${planned.length}]${dryRun ? ' dry run, not run:' : ''}`, io) && !dryRun
        ? io.run(step.command, step.args)
        : 0;

    if (status !== 0) {
      io.error(
        `Stopped at "${step.title}" (exit ${status}). Nothing is committed; \`git status --short\` shows what the steps before it wrote, to put back before another run.`,
      );

      return 1;
    }
  }

  io.log(leftToDo(version, dryRun, io.read('git', ['branch', '--show-current']).stdout.trim()));

  return 0;
}

/** Says the step on one line, and whether it is one to run: a skipped one says why instead. */
function announced(step, position, io) {
  io.log(
    step.skipped === undefined
      ? `${position} ${step.title}: ${shown(step)}`
      : `${position} ${step.title}: skipped, ${step.skipped}`,
  );

  return step.skipped === undefined;
}

function shown(step) {
  return [step.command === process.execPath ? 'node' : step.command, ...step.args].join(' ');
}

/** The steps of a release, in their order. The SDK client comes after the build: the built CLI writes it. */
export function steps(version, hasClaude) {
  const node = (title, ...args) => ({ title, command: process.execPath, args });
  const validated = (target) =>
    hasClaude
      ? { title: 'check, the plugin', command: 'claude', args: ['plugin', 'validate', target, '--strict'] }
      : {
          title: 'check, the plugin',
          skipped: `claude is not installed: \`claude plugin validate ${target} --strict\` is left to a machine that has it.`,
        };

  return [
    node(
      'the version everywhere, changes/ folded into CHANGELOG.md',
      'pipeline/monorepo/release-version.mjs',
      '--set',
      version,
    ),
    { title: 'the lockfile', command: 'npm', args: ['install', '--package-lock-only'] },
    { title: 'the build', command: 'npm', args: ['run', 'build'] },
    {
      title: `the SDK client of ${EXAMPLE}`,
      command: 'npm',
      args: ['run', 'sdk:generate', '--workspace', EXAMPLE],
    },
    node('check, one version everywhere', 'pipeline/monorepo/release-version.mjs', '--expect', version),
    node('check, the translations', 'pipeline/monorepo/translations.mjs', '--check'),
    node('check, no em dash or en dash', 'pipeline/monorepo/no-dashes.mjs'),
    validated('.'),
    validated('plugin'),
    validated('plugin/skills'),
  ];
}

function leftToDo(version, dryRun, branch) {
  const title = `chore(release): ${version}`;

  return [
    '',
    dryRun
      ? `Dry run: nothing was run. After a real run, what is left to do for ${version}:`
      : `${version} is prepared and nothing is committed. Read \`git status --short\`, then:`,
    ...(branch === `release/${version}` ? [] : [`  git switch -c release/${version}`]),
    `  git add -A && git commit -m "${title}"`,
    `  git push -u origin release/${version}`,
    `  gh pr create --title "${title}" --body ""`,
    'That title starts the deep jobs (managers, pairwise, migrations). Once they are green and the pull request is merged:',
    `  npm run release:check-tag -- ${version}`,
    'which checks the commit of the release on origin/main and prints the tag commands; it creates no tag.',
  ].join('\n');
}

function checkTag(version, given, io) {
  if (io.read('git', ['fetch', 'origin', 'main']).status !== 0) {
    io.error(
      'origin/main could not be fetched: the commit of the release is read there, not in a copy that may be late.',
    );

    return 1;
  }

  const found = given === undefined ? releaseCommit(version, io) : givenCommit(given, io);

  if (found.refusal !== undefined) {
    io.error(found.refusal);

    return 1;
  }

  if (io.read('git', ['merge-base', '--is-ancestor', found.commit, 'origin/main']).status !== 0) {
    io.error(`${found.commit} is not an ancestor of origin/main: a tag goes on a commit of main, never on a branch.`);

    return 1;
  }

  if (!io.statesVersion(found.commit, version)) {
    io.error(
      `The tree at ${found.commit} does not state ${version} everywhere: the Release workflow would refuse the tag.`,
    );

    return 1;
  }

  io.log(tagCommands(version, found));

  return 0;
}

function tagCommands(version, found) {
  return [
    `${found.commit} (${found.subject}) is on origin/main and its tree states ${version}.`,
    'No tag is created here. Once the managers, pairwise and migrations jobs were green on that code, an administrator runs:',
    `  git tag v${version} ${found.commit}`,
    `  git push origin v${version}`,
    'The tag starts the Release workflow, which waits for the approval of the owner before it publishes.',
  ].join('\n');
}

function releaseCommit(version, io) {
  const title = `chore(release): ${version}`;
  const log = io.read('git', ['log', 'origin/main', '--format=%H%x09%s', '--fixed-strings', `--grep=${title}`]);
  const commits = log.stdout
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => ({ commit: line.slice(0, line.indexOf('\t')), subject: line.slice(line.indexOf('\t') + 1) }))
    .filter((entry) => isTheRelease(entry.subject, title));

  if (commits.length === 1) {
    return commits[0];
  }

  return {
    refusal:
      commits.length === 0
        ? `No commit of origin/main has a subject that starts with "${title}": the pull request of the release is not merged, or its title is another one.`
        : `${commits.length} commits of origin/main start with "${title}" (${commits.map((entry) => entry.commit.slice(0, 9)).join(', ')}): name the one to tag, --check-tag ${version} <commit>.`,
  };
}

/** `chore(release): 0.12.1` is not the release 0.12.10 nor 0.12.1-rc.1: the version ends where the subject goes on. */
export function isTheRelease(subject, title) {
  return subject.startsWith(title) && !/[0-9A-Za-z.+-]/.test(subject.charAt(title.length));
}

function givenCommit(given, io) {
  const resolved = io.read('git', ['rev-parse', '--verify', '--quiet', `${given}^{commit}`]);

  if (resolved.status !== 0) {
    return { refusal: `${given} is not a commit of this repository.` };
  }

  const commit = resolved.stdout.trim();

  return { commit, subject: io.read('git', ['log', '-1', '--format=%s', commit]).stdout.trim() };
}

/** The machine: commands run from the root of the repository, their output shown as they write it. */
export function system(root = ROOT) {
  const read = (command, args) => {
    const run = spawnSync(command, args, { cwd: root, encoding: 'utf8', maxBuffer: 64e6 });

    return { status: run.status ?? 1, stdout: run.stdout ?? '' };
  };

  return {
    log: (line) => console.log(line),
    error: (line) => console.error(line),
    read,
    run: (command, args) => spawnSync(command, args, { cwd: root, stdio: 'inherit' }).status ?? 1,
    has: (binary) => spawnSync(binary, ['--version'], { stdio: 'ignore' }).error === undefined,
    statesVersion: (commit, version) => statesVersion(commit, version, read),
  };
}

/**
 * The tree of the commit, written apart, answers with its own script: the checkout this runs in may
 * be on another commit, and the script needs no dependency.
 */
function statesVersion(commit, version, read) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ddd-ts-kit-release-'));
  const archive = path.join(directory, 'tree.tar');

  try {
    const written =
      read('git', ['archive', '--format=tar', '-o', archive, commit]).status === 0 &&
      read('tar', ['-xf', archive, '-C', directory]).status === 0;
    const script = path.join(directory, 'pipeline/monorepo/release-version.mjs');

    return written && read(process.execPath, [script, '--expect', version]).status === 0;
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}
