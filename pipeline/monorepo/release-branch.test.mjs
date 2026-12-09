import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { isTheRelease, main, steps, system } from './release-branch.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SHA = 'a'.repeat(40);
const OTHER = 'b'.repeat(40);

const ORDER = [
  'node pipeline/monorepo/release-version.mjs --set 0.126.0',
  'npm install --package-lock-only',
  'npm run build',
  'npm run sdk:generate --workspace examples/scheduling',
  'node pipeline/monorepo/release-version.mjs --expect 0.126.0',
  'node pipeline/monorepo/translations.mjs --check',
  'node pipeline/monorepo/no-dashes.mjs',
  'claude plugin validate . --strict',
  'claude plugin validate plugin --strict',
  'claude plugin validate plugin/skills --strict',
];

test('a release is prepared in one order: the version, the lockfile, the build, the SDK client, then the checks', () => {
  const io = machine();

  assert.equal(main(['0.126.0'], io), 0);
  assert.deepEqual(io.asked.ran, ORDER);
  assert.deepEqual(io.asked.refused, []);

  const announced = io.asked.logged.filter((line) => /^\[\d+\/10\] /.test(line));

  assert.equal(announced.length, 10, 'each step is announced on one line');
  assert.ok(announced.every((line) => !line.includes('\n')));
});

test('it commits, pushes, tags and publishes nothing, and prints what is left to do', () => {
  const io = machine({ reads: { 'git branch --show-current': { stdout: 'main\n' } } });

  main(['0.126.0'], io);

  for (const line of [...io.asked.ran, ...io.asked.read]) {
    assert.doesNotMatch(line, /\b(commit|push|tag|publish|gh)\b/, line);
  }

  const left = io.asked.logged.at(-1);

  assert.match(left, /nothing is committed/);
  assert.match(left, /git switch -c release\/0\.126\.0/);
  assert.match(left, /git commit -m "chore\(release\): 0\.126\.0"/);
  assert.match(left, /git push -u origin release\/0\.126\.0/);
  assert.match(left, /gh pr create --title "chore\(release\): 0\.126\.0"/);
  assert.match(left, /npm run release:check-tag -- 0\.126\.0/);
});

test('a checkout already on the branch of the release is not asked to create it', () => {
  const io = machine({ reads: { 'git branch --show-current': { stdout: 'release/0.126.0\n' } } });

  main(['0.126.0'], io);

  assert.doesNotMatch(io.asked.logged.at(-1), /git switch/);
});

test('--dry-run prints the steps in their order and runs none', () => {
  const io = machine();

  assert.equal(main(['0.126.0', '--dry-run'], io), 0);
  assert.deepEqual(io.asked.ran, []);

  const announced = io.asked.logged.filter((line) => /^\[\d+\/10\] /.test(line));

  assert.ok(announced.every((line) => / dry run, not run: /.test(line)));
  assert.deepEqual(
    announced.map((line) => line.slice(line.lastIndexOf(': ') + 2)),
    ORDER,
  );
  assert.match(io.asked.logged.at(-1), /Dry run: nothing was run/);
});

test('a tree that is not clean is refused before any step, in a dry run too', () => {
  for (const args of [['0.126.0'], ['0.126.0', '--dry-run']]) {
    const io = machine({ reads: { 'git status --porcelain': { stdout: ' M README.md\n?? notes.txt\n' } } });

    assert.equal(main(args, io), 1);
    assert.deepEqual(io.asked.ran, []);
    assert.match(io.asked.refused[0], /The tree is not clean/);
    assert.match(io.asked.refused[0], /\?\? notes\.txt/);
  }
});

test('a version that is not one is refused before git is asked anything', () => {
  for (const args of [[], ['--dry-run'], ['1.2'], ['v0.126.0'], ['--check-tag'], ['--check-tag', 'main']]) {
    const io = machine();

    assert.equal(main(args, io), 2, args.join(' '));
    assert.deepEqual([io.asked.ran, io.asked.read], [[], []]);
    assert.match(io.asked.refused[0], /^Usage: release-branch\.mjs/);
  }
});

test('a version --set refuses stops the release there: nothing else runs', () => {
  const io = machine({ fails: '--set' });

  assert.equal(main(['0.126.0'], io), 1);
  assert.deepEqual(io.asked.ran, [ORDER[0]]);
  assert.match(io.asked.refused[0], /Stopped at "the version everywhere/);
});

test('a step that fails stops the release before the steps after it', () => {
  const io = machine({ fails: 'run build' });

  assert.equal(main(['0.126.0'], io), 1);
  assert.deepEqual(io.asked.ran, ORDER.slice(0, 3));
  assert.match(io.asked.refused[0], /Stopped at "the build" \(exit 1\)\. Nothing is committed/);
  assert.ok(io.asked.logged.every((line) => !line.includes('git commit')));
});

test('without claude the three validations of the plugin are skipped, each with a line that says so', () => {
  const io = machine({ claude: false });

  assert.equal(main(['0.126.0'], io), 0);
  assert.deepEqual(io.asked.ran, ORDER.slice(0, 7));

  const skipped = io.asked.logged.filter((line) => line.includes('skipped, claude is not installed'));

  assert.deepEqual(
    skipped.map((line) => /`(claude plugin validate .+ --strict)`/.exec(line)?.[1]),
    ORDER.slice(7),
  );
});

test('a checkout that is not at origin/main is told so', () => {
  const io = machine({
    reads: { 'git rev-parse HEAD': { stdout: SHA }, 'git rev-parse origin/main': { stdout: OTHER } },
  });

  assert.equal(main(['0.126.0', '--dry-run'], io), 0);
  assert.match(io.asked.logged[0], /^note: HEAD is not origin\/main/);
});

test('the steps run the scripts the repository has', () => {
  const scripts = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).scripts;
  const example = JSON.parse(fs.readFileSync(path.join(ROOT, 'examples/scheduling/package.json'), 'utf8')).scripts;

  assert.ok(scripts.build);
  assert.ok(example['sdk:generate']);
  assert.equal(scripts['release:prepare'], 'node pipeline/monorepo/release-branch.mjs');
  assert.equal(scripts['release:check-tag'], 'node pipeline/monorepo/release-branch.mjs --check-tag');

  for (const step of steps('0.126.0', true).filter((entry) => entry.command === process.execPath)) {
    assert.ok(fs.existsSync(path.join(ROOT, step.args[0])), step.args[0]);
  }
});

const LOG = 'git log origin/main';

test('--check-tag finds the commit of the release on origin/main and prints the tag commands, without running them', () => {
  const io = machine({ reads: { [LOG]: { stdout: `${SHA}\tchore(release): 0.126.0 (#1040)\n` } } });

  assert.equal(main(['--check-tag', '0.126.0'], io), 0);
  assert.equal(io.asked.read[0], 'git fetch origin main');
  assert.ok(io.asked.read.includes(`git merge-base --is-ancestor ${SHA} origin/main`));
  assert.deepEqual(io.asked.stated, [`${SHA} 0.126.0`]);
  assert.deepEqual(io.asked.ran, []);
  assert.ok(io.asked.read.every((line) => !/^git (tag|push)\b/.test(line)));
  assert.match(
    io.asked.logged[0],
    new RegExp(`\\n {2}git tag v0\\.126\\.0 ${SHA}\\n {2}git push origin v0\\.126\\.0\\n`),
  );
  assert.match(io.asked.logged[0], /No tag is created here/);
});

test('--check-tag refuses a release that is not on origin/main, and the commit of another version', () => {
  const absent = machine();

  assert.equal(main(['--check-tag', '0.126.0'], absent), 1);
  assert.match(
    absent.asked.refused[0],
    /No commit of origin\/main has a subject that starts with "chore\(release\): 0\.126\.0"/,
  );

  const longer = machine({
    reads: { [LOG]: { stdout: `${SHA}\tchore(release): 0.126.01 (#1)\n${OTHER}\tfix: chore(release): 0.126.0\n` } },
  });

  assert.equal(main(['--check-tag', '0.126.0'], longer), 1);
  assert.deepEqual(longer.asked.stated, []);
  assert.ok(isTheRelease('chore(release): 0.12.1 (#3)', 'chore(release): 0.12.1'));
  assert.ok(isTheRelease('chore(release): 0.12.1', 'chore(release): 0.12.1'));
  assert.ok(!isTheRelease('chore(release): 0.12.10 (#3)', 'chore(release): 0.12.1'));
  assert.ok(!isTheRelease('chore(release): 0.12.1-rc.1', 'chore(release): 0.12.1'));
});

test('--check-tag refuses when origin/main cannot be fetched, a commit off main, and a tree at another version', () => {
  const found = { [LOG]: { stdout: `${SHA}\tchore(release): 0.126.0 (#1040)\n` } };
  const offline = machine({ reads: { ...found, 'git fetch': { status: 128 } } });
  const aside = machine({ reads: { ...found, 'git merge-base --is-ancestor': { status: 1 } } });
  const stale = machine({ reads: found, states: false });

  assert.equal(main(['--check-tag', '0.126.0'], offline), 1);
  assert.match(offline.asked.refused[0], /origin\/main could not be fetched/);
  assert.equal(main(['--check-tag', '0.126.0'], aside), 1);
  assert.match(aside.asked.refused[0], /is not an ancestor of origin\/main/);
  assert.equal(main(['--check-tag', '0.126.0'], stale), 1);
  assert.match(stale.asked.refused[0], /does not state 0\.126\.0 everywhere/);

  for (const io of [offline, aside, stale]) {
    assert.deepEqual(io.asked.logged, [], 'no tag command is printed');
  }
});

test('--check-tag asks which commit when two state the release, and takes the one it is given', () => {
  const twice = { [LOG]: { stdout: `${SHA}\tchore(release): 0.126.0 (#2)\n${OTHER}\tchore(release): 0.126.0 (#1)\n` } };
  const asks = machine({ reads: twice });

  assert.equal(main(['--check-tag', '0.126.0'], asks), 1);
  assert.match(asks.asked.refused[0], /2 commits of origin\/main start with .+ --check-tag 0\.126\.0 <commit>/);

  const given = machine({
    reads: {
      ...twice,
      'git rev-parse --verify': { stdout: `${OTHER}\n` },
      'git log -1': { stdout: 'fix: the stacks\n' },
    },
  });

  assert.equal(main(['--check-tag', '0.126.0', 'bbbbbbb'], given), 0);
  assert.deepEqual(given.asked.stated, [`${OTHER} 0.126.0`]);
  assert.match(given.asked.logged[0], new RegExp(`git tag v0\\.126\\.0 ${OTHER}`));

  const unknown = machine({ reads: { 'git rev-parse --verify': { status: 1 } } });

  assert.equal(main(['--check-tag', '0.126.0', 'nothing'], unknown), 1);
  assert.match(unknown.asked.refused[0], /nothing is not a commit of this repository/);
});

test('the tree of a commit answers for the version it states, whatever the checkout holds', () => {
  const show = spawnSync('git', ['show', 'HEAD:packages/cli/package.json'], { cwd: ROOT, encoding: 'utf8' });
  const { version } = JSON.parse(show.stdout);
  const io = system();

  assert.equal(io.statesVersion('HEAD', version), true);
  assert.equal(io.statesVersion('HEAD', '0.0.1'), false);
});

/**
 * A machine that runs nothing: it records what the script asks, and answers what the test says.
 * `reads` gives the answer of a command that reads, by the words it starts with; `fails` names the
 * step that exits 1.
 */
function machine({ reads = {}, fails, claude = true, states = true } = {}) {
  const asked = { ran: [], read: [], logged: [], refused: [], stated: [] };
  const answer = (line) => Object.entries(reads).find(([start]) => line.startsWith(start))?.[1] ?? {};

  return {
    asked,
    log: (line) => asked.logged.push(line),
    error: (line) => asked.refused.push(line),
    read: (command, args) => {
      const line = [command, ...args].join(' ');

      asked.read.push(line);

      return { status: 0, stdout: '', ...answer(line) };
    },
    run: (command, args) => {
      const line = [command === process.execPath ? 'node' : command, ...args].join(' ');

      asked.ran.push(line);

      return fails !== undefined && line.includes(fails) ? 1 : 0;
    },
    has: () => claude,
    statesVersion: (commit, version) => {
      asked.stated.push(`${commit} ${version}`);

      return states;
    },
  };
}
