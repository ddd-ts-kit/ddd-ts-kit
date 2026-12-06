// The runs of a context-builder agent: its calls counted, its two notices, its run and its report recorded in
// its worktree.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { limitOf } from '../builder-runs.mjs';
import {
  bash,
  committed,
  conductorWithWorker,
  decision,
  directory,
  git,
  guard,
  guardTemp,
  here,
  patchConfig,
  project,
  put,
  reason,
  run,
  runFrom,
  worker,
  write,
} from './support.mjs';

// The runs of a context-builder: its tool calls counted inside pre-bash and pre-write, two notices
// before its turn limit, its run recorded in its worktree, its stop checked.
const LIMIT = limitOf();
// The calibration of builder-runs.mjs: a quarter of the calls uncounted for the first, a sixth for the second.
const FIRST_NOTICE = Math.floor((LIMIT - 30) * 0.75);
const SECOND_NOTICE = Math.floor((LIMIT - 12) * 0.85);

test('a context-builder is warned once before its turn limit, counted from its shell and its writes', () => {
  const root = committed();
  worker(root);
  const agent = builder('counted');
  const notices = [];
  for (let call = 1; call <= FIRST_NOTICE; call += 1) {
    const result =
      call % 3 === 0
        ? run('pre-write', { cwd: root, ...write(join(root, 'src/contexts/ordering/CONTEXT.md'), agent) })
        : run('pre-bash', bash(root, 'git status', agent));
    if (noticeOf(result)) {
      notices.push([call, noticeOf(result)]);
    }
  }
  assert.equal(notices.length, 1);
  assert.equal(notices[0][0], FIRST_NOTICE);
  assert.match(notices[0][1], /^ddd-ts-kit: your turn limit is near .* start no other one/);
  assert.equal(noticeOf(run('pre-bash', bash(root, 'git status', agent))), undefined);
});

function noticeOf(result) {
  return result.output?.hookSpecificOutput?.additionalContext;
}

function builder(id, extra = {}) {
  return {
    agent_type: 'ddd-ts-kit:context-builder',
    agent_id: id,
    session_id: 'conductor',
    ...extra,
  };
}

test('the second notice comes once at its threshold, and rides along a refusal', () => {
  const root = committed();
  worker(root);
  const agent = builder('second');
  seed(root, agent, { run: 1, calls: SECOND_NOTICE - 1, notices: ['first'], startedAt: now() });
  const refused = run('pre-bash', bash(root, 'npm i zod', agent));
  assert.equal(decision(refused), 'deny');
  assert.match(noticeOf(refused), /^ddd-ts-kit: your turn limit is close .* Stop changing code/);
  assert.equal(noticeOf(run('pre-bash', bash(root, 'git status', agent))), undefined);
  // Crossing both thresholds at once says only the second.
  const late = builder('late');
  seed(root, late, { run: 1, calls: SECOND_NOTICE + 5, notices: [], startedAt: now() });
  assert.match(noticeOf(run('pre-bash', bash(root, 'git status', late))), /turn limit is close/);
  assert.equal(noticeOf(run('pre-bash', bash(root, 'git status', late))), undefined);
});

function now() {
  return new Date().toISOString();
}

function seed(root, input, state) {
  return put(root, runState(input, root), JSON.stringify(state));
}

// The count of a builder's run: under the git directory of a repository, which its worktrees share,
// else in the guard's folder of the project.
function runState(input, root) {
  const folder = existsSync(join(root, '.git')) ? '.git/ddd-ts-kit/guard' : '.ddd-ts-kit/guard';
  return `${folder}/turns-${stateKey(input)}.json`;
}

function stateKey(input) {
  return createHash('sha256')
    .update(`${input.session_id ?? ''}\0${input.agent_id ?? ''}`)
    .digest('hex')
    .slice(0, 16);
}

test('two builders are counted apart, and a new run of one starts its count again', () => {
  const root = committed();
  worker(root);
  const [first, second] = [builder('first'), builder('second')];
  seed(root, first, { run: 1, calls: FIRST_NOTICE - 1, notices: [], startedAt: now() });
  assert.equal(noticeOf(run('pre-bash', bash(root, 'git status', second))), undefined);
  assert.match(noticeOf(run('pre-bash', bash(root, 'git status', first))), /turn limit is near/);
  assert.equal(run('subagent-start', { cwd: root, ...first }).output, undefined);
  const restarted = JSON.parse(readFileSync(join(root, runState(first, root)), 'utf8'));
  assert.equal(restarted.run, 2);
  assert.equal(restarted.calls, 0);
  assert.deepEqual(restarted.notices, []);
  assert.equal(noticeOf(run('pre-bash', bash(root, 'git status', first))), undefined);
  assert.equal(agentFile(root).run, 2);
});

function agentFile(root) {
  return JSON.parse(readFileSync(join(root, '.ddd-ts-kit', 'agent.json'), 'utf8'));
}

test('the main session and the other agents are neither counted nor warned', () => {
  const root = committed();
  worker(root);
  const others = [
    { session_id: 'conductor' },
    { session_id: 'conductor', agent_id: 'reviewer', agent_type: 'ddd-ts-kit:architecture-reviewer' },
  ];
  for (const input of others) {
    seed(root, input, { run: 1, calls: FIRST_NOTICE - 1, notices: [] });
    assert.equal(run('pre-bash', bash(root, 'git status', input)).output, undefined);
    assert.equal(run('subagent-start', { cwd: root, ...input }).output, undefined);
    assert.equal(JSON.parse(readFileSync(join(root, runState(input, root)), 'utf8')).calls, FIRST_NOTICE - 1);
  }
  assert.equal(existsSync(join(root, '.ddd-ts-kit', 'agent.json')), false);
});

test('the worktree of a builder records its agent, and the calls of each row it commits', () => {
  const root = committed();
  const agent = builder('recorder');
  run('pre-bash', bash(root, 'git status', agent));
  assert.equal(existsSync(join(root, '.ddd-ts-kit', 'agent.json')), false, 'never outside a worker');
  worker(root);
  run('pre-bash', bash(root, 'git status', agent));
  run('pre-write', { cwd: root, ...write(join(root, 'src/contexts/ordering/CONTEXT.md'), agent) });
  const commit = 'git add src && git commit -m "feat(ordering): place an order" -m "Slice: M1.14"';
  run('pre-bash', bash(root, commit, agent));
  const recorded = agentFile(root);
  assert.equal(recorded.agentId, 'recorder');
  assert.equal(recorded.sessionId, 'conductor');
  assert.equal(recorded.run, 1);
  assert.equal(recorded.toolCalls, 4);
  assert.deepEqual(recorded.rowCosts, { 'M1.14': 3 });
  assert.match(recorded.runStartHead, /^[0-9a-f]{40}$/);
  assert.ok(Date.parse(recorded.lastSeen) > 0);
});

test('at its own stop, a builder with a verified slice uncommitted is kept going once', () => {
  const root = committed();
  worker(root);
  const agent = builder('stopper');
  run('pre-bash', bash(root, 'git status', agent));
  put(root, 'src/contexts/ordering/domain/order.ts', 'export const order = 1;\n');
  const stopping = { cwd: root, ...agent, stop_hook_active: false };
  assert.equal(run('subagent-stop', stopping).output, undefined, "a stale report is the hook's to write, not a block");
  assert.equal(agentFile(root).lastStop.reportCurrent, false);

  const verified = builder('verified');
  run('pre-bash', bash(root, 'git status', verified));
  const later = verifiedAtHead(root);
  put(root, '.ddd-ts-kit/report.md', 'Slices done: none.\n');
  const uncommitted = run('subagent-stop', { cwd: root, ...verified, stop_hook_active: false });
  assert.match(uncommitted.output.reason, /verify-slice passed but the slice is not committed/);
  assert.equal(
    run('subagent-stop', { cwd: root, ...verified, stop_hook_active: false }).output,
    undefined,
    'once a run',
  );
  assert.equal(run('subagent-stop', { cwd: root, ...verified, stop_hook_active: true }).output, undefined);

  const done = builder('done');
  run('pre-bash', bash(root, 'git status', done));
  rmSync(join(root, '.ddd-ts-kit', 'verification.json'));
  utimesSync(join(root, '.ddd-ts-kit', 'report.md'), later, later);
  assert.equal(run('subagent-stop', { cwd: root, ...done, stop_hook_active: false }).output, undefined);
  assert.equal(agentFile(root).lastStop.reportCurrent, true);
  assert.equal(run('subagent-stop', { cwd: root, ...builder('unknown'), stop_hook_active: false }).output, undefined);
});

// A verify-slice that passed at the commit of the worktree, a few seconds from now: after every change made so far.
function verifiedAtHead(root) {
  const head = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim();
  const later = new Date(Date.now() + 5000);
  put(root, '.ddd-ts-kit/verification.json', JSON.stringify({ at: later.toISOString(), head, ok: true }));
  return later;
}

test('a builder that renamed a file of its slice and verified it is kept going to commit it', () => {
  const root = committed();
  put(root, 'src/contexts/ordering/domain/order.ts', 'export const order = 1;\n');
  git(root, 'add', '--all');
  git(root, 'commit', '--quiet', '--no-verify', '--message', 'feat(ordering): an order');
  worker(root);
  const agent = builder('renamer');
  run('pre-bash', bash(root, 'git status', agent));
  git(root, 'mv', 'src/contexts/ordering/domain/order.ts', 'src/contexts/ordering/domain/purchase-order.ts');
  verifiedAtHead(root);
  const stopping = run('subagent-stop', { cwd: root, ...agent, stop_hook_active: false });
  assert.match(stopping.output.reason, /verify-slice passed but the slice is not committed/);
});

test('at its stop, the slice of a builder is read in src/contexts when the config leaves contextsDir out', () => {
  const root = committed();
  const { contextsDir, ...config } = JSON.parse(readFileSync(join(root, 'ddd-ts-kit.config.json'), 'utf8'));
  assert.equal(contextsDir, 'src/contexts');
  writeFileSync(join(root, 'ddd-ts-kit.config.json'), JSON.stringify(config));
  worker(root);
  const agent = builder('defaults');
  run('pre-bash', bash(root, 'git status', agent));
  put(root, 'src/contexts/ordering/domain/order.ts', 'export const order = 1;\n');
  verifiedAtHead(root);
  const stopping = run('subagent-stop', { cwd: root, ...agent, stop_hook_active: false });
  assert.match(stopping.output.reason, /verify-slice passed but the slice is not committed/);
});

test('the first start of a builder opens its first run, counted from zero', () => {
  const root = project();
  const agent = builder('fresh');
  assert.equal(run('subagent-start', { cwd: root, ...agent }).output, undefined);
  const started = JSON.parse(readFileSync(join(root, runState(agent, root)), 'utf8'));
  assert.equal(started.run, 1);
  assert.equal(started.calls, 0);
  assert.deepEqual(started.notices, []);
});

const REPORT = join('.ddd-ts-kit', 'report.md');

test('at its stop, the final message of a builder becomes the report of its worktree', () => {
  const root = committed();
  worker(root);
  const agent = builder('reporter');
  run('pre-bash', bash(root, 'git status', agent));
  const agent_transcript_path = transcript(root, [
    said('first thoughts'),
    { type: 'user', message: { role: 'user', content: 'continue' } },
    said('Slices done: #M1.14 (abc1234).'),
  ]);
  run('subagent-stop', { cwd: root, ...agent, agent_transcript_path, stop_hook_active: false });
  assert.equal(readFileSync(join(root, REPORT), 'utf8'), 'Slices done: #M1.14 (abc1234).\n');
  assert.equal(agentFile(root).lastStop.reportCurrent, true);

  const given = builder('given');
  run('pre-bash', bash(root, 'git status', given));
  run('subagent-stop', { cwd: root, ...given, last_assistant_message: 'From the input.', stop_hook_active: false });
  assert.equal(readFileSync(join(root, REPORT), 'utf8'), 'From the input.\n');
});

test('a builder outside a git repository has its report written at its stop all the same', () => {
  const root = project();
  worker(root);
  const agent = builder('untracked');
  run('pre-bash', bash(root, 'git status', agent));
  run('subagent-stop', { cwd: root, ...agent, last_assistant_message: 'Slices done: none.', stop_hook_active: false });
  assert.equal(readFileSync(join(root, REPORT), 'utf8'), 'Slices done: none.\n');
});

test('a report that cannot be written leaves the builder free to stop', () => {
  const root = committed();
  worker(root);
  const agent = builder('unwritten');
  run('pre-bash', bash(root, 'git status', agent));
  mkdirSync(join(root, REPORT));
  const stopping = { cwd: root, ...agent, last_assistant_message: 'Slices done: none.', stop_hook_active: false };
  const result = run('subagent-stop', stopping);
  assert.equal(result.status, 0);
  assert.equal(result.output, undefined);
});

test('another agent writes no report, and a broken transcript fails open', () => {
  const root = committed();
  worker(root);
  const other = { session_id: 'conductor', agent_id: 'reviewer', agent_type: 'ddd-ts-kit:architecture-reviewer' };
  const path = transcript(root, [said('A review.')]);
  assert.equal(run('subagent-stop', { cwd: root, ...other, agent_transcript_path: path }).status, 0);
  assert.equal(existsSync(join(root, REPORT)), false);

  const agent = builder('broken');
  run('pre-bash', bash(root, 'git status', agent));
  for (const lines of [['not json', '{"type":"assistant"}', '[1]'], []]) {
    const result = run('subagent-stop', {
      cwd: root,
      ...agent,
      agent_transcript_path: transcript(root, lines),
      stop_hook_active: false,
    });
    assert.equal(result.status, 0);
    assert.equal(existsSync(join(root, REPORT)), false);
  }
  const missing = run('subagent-stop', { cwd: root, ...agent, agent_transcript_path: join(root, 'nope.jsonl') });
  assert.equal(missing.status, 0);
  assert.equal(existsSync(join(root, REPORT)), false);
  const conductor = transcript(root, [
    { type: 'assistant', message: { content: [{ type: 'text', text: 'The conductor speaking.' }] } },
  ]);
  const onlyTheConductor = run('subagent-stop', { cwd: root, ...agent, transcript_path: conductor });
  assert.equal(onlyTheConductor.status, 0);
  assert.equal(existsSync(join(root, REPORT)), false);
});

test('a report or a run state a repository links elsewhere is never written through the link', () => {
  const root = committed();
  worker(root);
  const outside = directory('outside');
  const [report, state] = [join(outside, 'bashrc'), join(outside, 'state')];
  writeFileSync(report, 'untouched\n');
  writeFileSync(state, 'untouched\n');
  symlinkSync(report, join(root, REPORT));
  const agent = builder('linked');
  mkdirSync(join(root, '.git/ddd-ts-kit/guard'), { recursive: true });
  symlinkSync(state, join(root, runState(agent, root)));
  run('pre-bash', bash(root, 'git status', agent));
  const stopped = run('subagent-stop', {
    cwd: root,
    ...agent,
    last_assistant_message: 'Done.',
    stop_hook_active: false,
  });
  assert.equal(stopped.status, 0);
  assert.equal(readFileSync(report, 'utf8'), 'untouched\n');
  assert.equal(readFileSync(state, 'utf8'), 'untouched\n');
});

test('a .ddd-ts-kit folder that is a link receives no write of the guard', () => {
  const root = committed();
  const elsewhere = directory('elsewhere');
  put(elsewhere, 'worker.json', JSON.stringify({ context: 'ordering' }));
  symlinkSync(elsewhere, join(root, '.ddd-ts-kit'));
  const agent = builder('linked-folder');
  assert.equal(decision(run('pre-bash', bash(root, 'rm src/main.ts', agent))), 'deny');
  run('subagent-stop', { cwd: root, ...agent, last_assistant_message: 'Done.', stop_hook_active: false });
  assert.deepEqual(readdirSync(elsewhere), ['worker.json']);
});

function transcript(root, lines) {
  const file = join(root, 'transcript.jsonl');
  writeFileSync(file, lines.map((line) => (typeof line === 'string' ? line : JSON.stringify(line))).join('\n'));
  return file;
}

function said(text) {
  return { type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text }] } };
}

test('the hooks add no entry on every tool call: two rare events, filtered by the builder', () => {
  const { hooks } = JSON.parse(readFileSync(join(here, 'hooks.json'), 'utf8'));
  const matchers = Object.entries(hooks).flatMap(([event, entries]) =>
    entries.map((entry) => `${event} ${entry.matcher ?? ''}`),
  );
  assert.deepEqual(matchers, [
    'SessionStart startup|resume|clear|compact',
    'PreToolUse Write|Edit|MultiEdit',
    'PreToolUse Bash',
    'PostToolUse Write|Edit|MultiEdit',
    'Stop ',
    'SubagentStart ^ddd-ts-kit:context-builder$',
    'SubagentStop ^ddd-ts-kit:context-builder$',
  ]);
});

test('an agent of the project named context-builder without the prefix of the plugin is held to its scope, not counted', () => {
  const root = committed();
  worker(root);
  const agent = builder('unprefixed', { agent_type: 'context-builder' });
  assert.equal(decision(run('pre-bash', bash(root, 'rm src/main.ts', agent))), 'deny');
  run('subagent-start', { cwd: root, ...agent });
  assert.equal(existsSync(join(root, runState(agent, root))), false);
  assert.equal(existsSync(join(root, '.ddd-ts-kit', 'agent.json')), false);
});

test('a new run of a builder drops the note its last run left before inline code, and keeps what that code changed', () => {
  const root = committed();
  worker(root);
  const agent = builder('resumed');
  run('pre-bash', bash(root, 'git status', agent));
  const [note, outside] = ['before-run', 'outside'].map((kind) =>
    join(root, `.ddd-ts-kit/guard/${kind}-${stateKey(agent)}.json`),
  );
  put(root, relative(root, note), '{}');
  put(root, relative(root, outside), '{}');
  run('subagent-start', { cwd: root, ...agent });
  assert.equal(existsSync(note), false);
  assert.equal(existsSync(outside), true);
});

test('a new run of a builder removes no note through a folder of the guard its worktree links elsewhere', () => {
  const root = committed();
  const worktree = project();
  const agent = builder('linked-worktree');
  put(root, runState(agent, root), JSON.stringify({ run: 1, calls: 3, notices: [], worker: worktree }));
  const shared = directory('shared');
  const note = `before-run-${stateKey(agent)}.json`;
  put(shared, note, '{}');
  mkdirSync(join(worktree, '.ddd-ts-kit'), { recursive: true });
  symlinkSync(shared, join(worktree, '.ddd-ts-kit/guard'));
  run('subagent-start', { cwd: root, ...agent });
  assert.deepEqual(readdirSync(shared), [note]);
});

test('malformed input to the runs of a builder never blocks', () => {
  for (const mode of ['subagent-start', 'subagent-stop']) {
    const result = spawnSync('node', [guard, mode], { input: 'not json', encoding: 'utf8' });
    assert.equal(result.status, 0);
    assert.equal(result.stdout, '');
  }
  const root = committed();
  worker(root);
  const broken = builder('broken');
  put(root, runState(broken, root), '{not json');
  assert.equal(run('pre-bash', bash(root, 'git status', broken)).status, 0);
});

test('a count that fails never drops a refusal: a builder whose run state cannot be written is still refused', () => {
  const root = committed();
  worker(root);
  const agent = builder('unwritable');
  mkdirSync(join(root, runState(agent, root)), { recursive: true });
  const refused = run('pre-bash', bash(root, 'rm src/main.ts', agent));
  assert.equal(decision(refused), 'deny');
  assert.equal(noticeOf(refused), undefined);
  // A state that is no run makes the count itself throw.
  const odd = builder('odd');
  put(root, runState(odd, root), '"not a run"');
  assert.equal(decision(run('pre-bash', bash(root, 'rm src/main.ts', odd))), 'deny');
});

test('the scope of a worker is pinned at its first call: a scope file its code removes stops it (removeScope)', () => {
  const root = committed();
  worker(root, 'ordering');
  const agent = builder('pinned', { cwd: root });
  assert.equal(run('pre-bash', bash(root, 'npm test', agent)).output, undefined);
  rmSync(join(root, '.ddd-ts-kit/worker.json'));
  const refused = run('pre-bash', bash(root, 'echo x > src/main.ts', agent));
  assert.equal(decision(refused), 'deny');
  assert.match(
    reason(refused),
    /^ddd-ts-kit \[scope-changed\]: The scope file changed: \.ddd-ts-kit\/worker\.json of your worktree named the context "ordering" at your first call and now is gone/,
  );
  const inside = run('pre-write', write(join(root, 'src/contexts/ordering/CONTEXT.md'), agent));
  assert.match(reason(inside), /The scope file changed: .* report to the conductor, who restores it/);
  // Another context in its place is no scope either; the conductor's own file puts the worker back.
  worker(root, 'billing');
  assert.match(reason(run('pre-bash', bash(root, 'git status', agent))), /now names the context "billing"/);
  worker(root, 'ordering');
  assert.equal(run('pre-bash', bash(root, 'git status', agent)).output, undefined);
  assert.equal(decision(run('pre-bash', bash(root, 'echo x > src/main.ts', agent))), 'deny');
});

test('a worker pinned to its worktree does not work in the worktree of another worker', () => {
  const { conductor, worktree } = conductorWithWorker();
  const other = join(conductor, '.worktrees', 'shipping');
  git(conductor, 'worktree', 'add', '--quiet', '-b', 'work/shipping', other);
  put(other, '.ddd-ts-kit/worker.json', JSON.stringify({ context: 'shipping' }));
  const agent = builder('billing-worker', { cwd: conductor });
  assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && git status`, agent)).output, undefined);
  const strayed = run('pre-bash', bash(conductor, `cd ${other} && git status`, agent));
  assert.equal(decision(strayed), 'deny');
  assert.match(reason(strayed), new RegExp(`context "billing" in the worktree ${worktree}, pinned at your first call`));
  assert.match(reason(strayed), new RegExp(`Run your commands as \`cd ${worktree} && \\.\\.\\.\``));
});

test('a first command that names no worktree pins no scope where several workers have one: it reads, and writes nothing', () => {
  const { conductor, worktree, other } = twoWorkers();
  // The session stands in the worktree of shipping; the worker of billing has not named its own yet.
  const agent = builder('unnamed', { cwd: other });
  assert.equal(run('pre-bash', bash(other, 'git status', agent)).output, undefined);
  for (const command of [
    'npm test',
    'echo x > src/contexts/shipping/notes.md',
    'git commit -m "feat: x"',
    'cd src && npm test',
  ]) {
    const refused = run('pre-bash', bash(other, command, agent));
    assert.equal(decision(refused), 'deny', command);
    assert.match(reason(refused), /Run it as `cd <worktree> && \.\.\.`/, command);
  }
  const stray = run('pre-write', { cwd: other, ...write(join(conductor, 'src/main.ts'), agent) });
  assert.match(reason(stray), /under the worktree of your briefing/);
  assert.match(reason(stray), /the conductor runs `npx ddd-ts-kit worker-scope <context> --worktree \S+ --rows <ids>`/);
  // The command that names its worktree pins it: the worktree the session stands in is another worker's.
  assert.equal(run('pre-bash', bash(other, `cd ${worktree} && npm test`, agent)).output, undefined);
  const strayed = run('pre-bash', bash(other, 'git status', agent));
  assert.match(reason(strayed), new RegExp(`context "billing" in the worktree ${worktree}, pinned at your first call`));
  // A file named by its absolute path pins as a command that names its worktree does.
  const writer = builder('writer', { cwd: other });
  const written = write(join(worktree, 'src/contexts/billing/CONTEXT.md'), writer);
  assert.equal(run('pre-write', { cwd: other, ...written }).output, undefined);
  assert.equal(decision(run('pre-bash', bash(other, 'npm test', writer))), 'deny');
});

// A conductor with the worktree of billing and, beside it, the worktree of shipping.
function twoWorkers() {
  const { conductor, worktree } = conductorWithWorker();
  const other = join(conductor, '.worktrees', 'shipping');
  git(conductor, 'worktree', 'add', '--quiet', '-b', 'work/shipping', other);
  put(other, '.ddd-ts-kit/worker.json', JSON.stringify({ context: 'shipping' }));
  return { conductor, worktree, other };
}

test('a worker no call has pinned yet is refused what a pinned worker is: the places of the shell and of git stay as they are', () => {
  const { conductor, other } = twoWorkers();
  const agent = builder('unpinned-places', { cwd: other });
  for (const command of [
    `HOME=${guardTemp}/home git status`,
    `env HOME=${guardTemp}/home git log`,
    `PATH=${guardTemp}:$PATH git status`,
    `GIT_DIR=${conductor}/.git GIT_WORK_TREE=${conductor} git status`,
    'TMPDIR=x ls',
    'CDPATH=/x ls',
    `export HOME=${guardTemp}/home`,
  ]) {
    const refused = run('pre-bash', bash(other, command, agent));
    assert.equal(decision(refused), 'deny', command);
    assert.match(reason(refused), /A worker sets no `(?:HOME|PATH|GIT_DIR|TMPDIR|CDPATH)`/, command);
  }
  // A read of git given a program to run, or a setting, is no read.
  for (const command of [
    `GIT_EXTERNAL_DIFF=${guardTemp}/show git diff`,
    'git -c core.pager=less log',
    'git diff --ext-diff',
  ]) {
    assert.equal(decision(run('pre-bash', bash(other, command, agent))), 'deny', command);
  }
  assert.equal(run('pre-bash', bash(other, 'git log --oneline', agent)).output, undefined);
});

test('a pin an earlier version of the guard took is kept: the worker is held to the worktree it names, wherever the pin stood', () => {
  const places = [
    ({ conductor }) => join(conductor, '.ddd-ts-kit/guard'),
    ({ other }) => join(other, '.ddd-ts-kit/guard'),
    ({ conductor }) => join(conductor, '.git/ddd-ts-kit/guard'),
  ];
  for (const [index, place] of places.entries()) {
    const fixture = twoWorkers();
    const { conductor, worktree, other } = fixture;
    const agent = builder(`earlier-${index}`, { cwd: index === 1 ? other : conductor });
    const earlier = { context: 'billing', worktree, mode: 'enforce' };
    put(place(fixture), `scope-${stateKey(agent)}.json`, JSON.stringify(earlier));
    const strayed = run('pre-bash', bash(agent.cwd, `cd ${other} && echo x > src/contexts/shipping/notes.md`, agent));
    assert.equal(decision(strayed), 'deny', `place ${index}`);
    assert.match(reason(strayed), /context "billing" in the worktree .*, pinned at your first call/);
    const own = `cd ${worktree} && echo x > src/contexts/billing/notes.md`;
    assert.equal(run('pre-bash', bash(agent.cwd, own, agent)).output, undefined, `place ${index}`);
    const kept = join(conductor, '.git/ddd-ts-kit/guard', `scope-${stateKey(agent)}.json`);
    assert.deepEqual(JSON.parse(readFileSync(kept, 'utf8')).scope, { base: null, baseCommit: null, branch: null });
  }
});

test('a pin that stands and cannot be read holds every call: the worker is never pinned again over it', () => {
  const { conductor, worktree, other } = twoWorkers();
  const agent = builder('unread-pin', { cwd: conductor });
  assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && git status`, agent)).output, undefined);
  const pin = join(conductor, '.git/ddd-ts-kit/guard', `scope-${stateKey(agent)}.json`);
  const unreadable = [
    () => writeFileSync(pin, '{not json'),
    () => writeFileSync(pin, '{}'),
    () => chmodSync(pin, 0o000),
  ];
  for (const [index, spoil] of unreadable.entries()) {
    spoil();
    for (const command of [
      `cd ${other} && echo x > src/contexts/shipping/notes.md`,
      `cd ${worktree} && git status`,
      'git status',
    ]) {
      const refused = run('pre-bash', bash(conductor, command, agent));
      assert.equal(decision(refused), 'deny', `${index}: ${command}`);
      assert.match(reason(refused), /The record of your scope, .* cannot be read/);
    }
    const written = write(join(other, 'src/contexts/shipping/CONTEXT.md'), agent);
    assert.equal(decision(run('pre-write', { cwd: conductor, ...written })), 'deny', `${index}`);
  }
  chmodSync(pin, 0o600);
});

test('a command a runner or a later cd moves to another checkout is judged there, and refused there', () => {
  const places = twoWorkers();
  const { conductor, worktree } = places;
  const agent = builder('moved-by-option', { cwd: conductor });
  const inOwn = (command) => bash(conductor, `cd ${worktree} && ${command}`, agent);
  assert.equal(run('pre-bash', inOwn('git status')).output, undefined);
  for (const command of runElsewhereByAnOption(places)) {
    assert.equal(decision(run('pre-bash', inOwn(command))), 'deny', command);
  }
  for (const command of runInTheWorktreeOrRead(places)) {
    assert.equal(run('pre-bash', inOwn(command)).output, undefined, command);
  }
});

// The same options naming the worktree of the worker, and what only reads elsewhere.
function runInTheWorktreeOrRead({ conductor, worktree, other }) {
  return [
    `pnpm -C ${worktree} exec tee src/contexts/billing/x.ts`,
    `pnpm -C ${conductor} exec git status`,
    `cd ${other} && git log --oneline && ls`,
    'cd /tmp && ls',
  ];
}

// The commands an option of a runner, or a `cd` of the line, runs in another checkout.
function runElsewhereByAnOption({ conductor, other }) {
  return [
    `pnpm -C ${conductor} exec git commit -m x`,
    `pnpm --dir ${other} exec tee src/contexts/billing/x.ts`,
    `pnpm --dir=${other} exec tee src/contexts/billing/x.ts`,
    `pnpm -C ${other} tee src/contexts/billing/x.ts`,
    `npm --prefix ${other} exec -- tee src/contexts/billing/x.ts`,
    `npx --prefix ${other} tee src/contexts/billing/x.ts`,
    `bun --cwd ${other} x tee src/contexts/billing/x.ts`,
    `yarn --cwd ${other} exec tee src/contexts/billing/x.ts`,
    `pnpm --filter api exec tee src/contexts/billing/x.ts`,
    `pnpm -C ${other} exec -c 'tee src/contexts/billing/x.ts'`,
    `pnpm --dir=${other} exec -c 'tee src/contexts/billing/x.ts'`,
    'yarn exec tee src/contexts/billing/x.ts --cwd',
    `pnpm -C ${other} exec vitest run`,
    `cd ${other} && npm test`,
    `git worktree lock ${other}`,
    `git worktree unlock ${other}`,
  ];
}

test('a wrapper or a program told where to run, and a cd of a later statement, are judged where the command runs', () => {
  const places = twoWorkers();
  const { conductor, worktree } = places;
  const agent = builder('moved-by-wrapper', { cwd: conductor });
  const inOwn = (command) => bash(conductor, `cd ${worktree} && ${command}`, agent);
  assert.equal(run('pre-bash', inOwn('git status')).output, undefined);
  put(worktree, 'src/contexts/billing/domain/invoice.ts', 'export {};\n');
  for (const command of runElsewhereByAWrapper(places)) {
    assert.equal(decision(run('pre-bash', inOwn(command))), 'deny', command);
  }
  for (const command of runAtHomeOrRead(places)) {
    assert.equal(run('pre-bash', inOwn(command)).output, undefined, command);
  }
});

// The same forms naming the worktree of the worker, a place of no checkout, or a reader.
function runAtHomeOrRead({ worktree, other }) {
  return [
    `env -C ${worktree} npm test`,
    `env -C ${worktree} rm -r src/contexts/billing/domain`,
    `make -C ${worktree}/src/contexts/billing`,
    `(cd ${other}; git log --oneline)`,
    'cd src/contexts/billing; npm test',
    'cd /tmp; ls',
    'cd "$SOMEWHERE"; npm test',
    'cd; ls',
  ];
}

// The commands a wrapper, a program or a `cd` of a later statement runs in another checkout.
function runElsewhereByAWrapper({ conductor, other }) {
  return [
    `env -C ${conductor} rm -r src/contexts/billing/domain`,
    `env -C ${conductor} cp README.md src/contexts/billing/domain/`,
    `env --chdir=${other} git add -A`,
    `env -C ${other} git commit -m x`,
    `nice env -C ${other} npm test`,
    `sudo -D ${other} npm test`,
    `sudo --chdir=${other} npm test`,
    `make -C ${other}`,
    `make -C${other} build`,
    `make --directory=${other} build`,
    `cmake --build ${other}`,
    `npm --prefix ${other} run build`,
    `npm --prefix=${other} test`,
    `pnpm -C ${other} install`,
    `pnpm --dir ${other} run build`,
    `yarn --cwd ${other} build`,
    `bun --cwd ${other} run build`,
    `(cd ${other}; npm test)`,
    `cd ${other}; npm test`,
    `cd ${other}\nnpm test`,
    `pushd ${other}; npm test`,
    `cd ${other} || true; node tool.mjs`,
    `cd "$SOMEWHERE"; cd ${other}; npm test`,
  ];
}

test('git that versions, before any call named a worktree among several, is told to name it', () => {
  const { worktree } = twoWorkers();
  const agent = builder('unnamed-git', { cwd: worktree });
  const refused = run('pre-bash', bash(worktree, 'git commit -am x', agent));
  assert.equal(decision(refused), 'deny');
  assert.match(reason(refused), /names no worktree, .* Run it as `cd <worktree> && \.\.\.`/);
  assert.doesNotMatch(reason(refused), /not in your worktree/);
});

test('the merge of the kit may install the packages: they are not compared after it', () => {
  const { conductor, worktree } = conductorWithWorker();
  const agent = builder('kit-merge', { cwd: conductor });
  const manifest = join(worktree, 'node_modules/ddd-ts-kit/package.json');
  for (const merge of ['merge-trunk --continue', 'merge-trunk --trunk work/shipping']) {
    assert.equal(
      run('pre-bash', bash(conductor, `cd ${worktree} && npx ddd-ts-kit ${merge}`, agent)).output,
      undefined,
    );
    utimesSync(manifest, new Date(Date.now() - 60_000 * (merge.length + 1)), new Date(0));
    assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && git status`, agent)).output, undefined, merge);
  }
  // Any other command is still compared.
  assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && npm test`, agent)).output, undefined);
  utimesSync(manifest, new Date(1), new Date(1));
  const refused = run('pre-bash', bash(conductor, `cd ${worktree} && git status`, agent));
  assert.match(reason(refused), /The packages the guard runs changed/);
});

test('a pin an earlier version took that cannot be read holds every call, as one of this version does', () => {
  for (const [index, content] of ['{not json', '{}', '"scope"'].entries()) {
    const { conductor, worktree, other } = twoWorkers();
    const agent = builder(`unread-earlier-${index}`, { cwd: conductor });
    put(conductor, `.ddd-ts-kit/guard/scope-${stateKey(agent)}.json`, content);
    for (const command of [`cd ${other} && echo x > src/contexts/shipping/notes.md`, `cd ${worktree} && git status`]) {
      const refused = run('pre-bash', bash(conductor, command, agent));
      assert.equal(decision(refused), 'deny', `${index}: ${command}`);
      assert.match(reason(refused), /The record of your scope, .* cannot be read/);
    }
  }
});

test('a write that names no worktree, where several workers have one, is told how to name it', () => {
  const { other } = twoWorkers();
  const agent = builder('relative-write', { cwd: other });
  const relative = { tool_name: 'Write', tool_input: { file_path: 'src/contexts/shipping/CONTEXT.md', content: '' } };
  const refused = run('pre-write', { cwd: other, ...relative, ...agent });
  assert.equal(decision(refused), 'deny');
  assert.match(reason(refused), /names no worktree, .* by its absolute path under the worktree of your briefing/);
  assert.doesNotMatch(reason(refused), /holds no scope of a worker/);
});

test('the pin follows the worker: a call that starts in another checkout is judged against the worktree pinned', () => {
  const { conductor, worktree, other } = twoWorkers();
  const agent = builder('moved', { cwd: conductor });
  assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && npm test`, agent)).output, undefined);
  // The same worker, its working directory now in the worktree of shipping, then in its own.
  for (const command of ['echo x > src/contexts/shipping/notes.md', 'npm test', 'git status']) {
    const refused = run('pre-bash', bash(other, command, { ...agent, cwd: other }));
    assert.equal(decision(refused), 'deny', command);
    assert.match(reason(refused), /context "billing" in the worktree .*, pinned at your first call/, command);
  }
  const outside = write(join(other, 'src/contexts/shipping/CONTEXT.md'), agent);
  assert.equal(decision(run('pre-write', { ...outside, cwd: other })), 'deny');
  // What the other worker left changed in its worktree, and the packages of a checkout the note of
  // the last command did not read, are not compared with that note.
  put(other, 'src/contexts/shipping/notes.md', 'Notes of the other worker.\n');
  const named = bash(other, `cd ${worktree} && npm test`, { ...agent, cwd: other });
  assert.equal(run('pre-bash', named).output, undefined);
  const own = { ...agent, cwd: worktree };
  assert.equal(run('pre-bash', bash(worktree, 'echo x > src/contexts/billing/notes.md', own)).output, undefined);
  assert.equal(decision(run('pre-bash', bash(worktree, 'echo x > src/main.ts', own))), 'deny');
  assert.equal(run('pre-bash', bash(worktree, 'npm test', own)).output, undefined);
  assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && npm test`, agent)).output, undefined);
  // One pin and one count for the repository, whichever checkout a call started in; the stop releases it.
  const state = join(conductor, '.git/ddd-ts-kit/guard');
  assert.deepEqual(readdirSync(state).sort(), [`scope-${stateKey(agent)}.json`, `turns-${stateKey(agent)}.json`]);
  assert.equal(JSON.parse(readFileSync(join(state, `turns-${stateKey(agent)}.json`), 'utf8')).calls, 10);
  for (const checkout of [conductor, worktree, other]) {
    assert.equal(existsSync(join(checkout, '.ddd-ts-kit/guard', `scope-${stateKey(agent)}.json`)), false);
  }
  run('subagent-stop', { ...agent, cwd: other });
  assert.equal(existsSync(join(state, `scope-${stateKey(agent)}.json`)), false);
});

test('a file left changed in the checkout of the session is said to the worker once, for the conductor, and refuses nothing (otherCheckout)', () => {
  const { conductor, worktree } = conductorWithWorker();
  const agent = builder('other-checkout', { cwd: conductor });
  // Its own guard state in the conductor's checkout, and a run that changed nothing there, say nothing.
  for (let call = 0; call < 2; call += 1) {
    assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && npm test`, agent)).output, undefined);
  }
  put(conductor, 'src/platform/evil.ts', 'export const evil = 1;\n');
  const told = run('pre-bash', bash(conductor, `cd ${worktree} && npm test`, agent));
  assert.equal(decision(told), undefined);
  assert.match(
    noticeOf(told),
    new RegExp(`checkout of the session, ${conductor}, changed while your last command ran: src/platform/evil\\.ts\\.`),
  );
  assert.match(noticeOf(told), /put nothing back there yourself, and name them in your report for the conductor/);
  assert.doesNotMatch(noticeOf(told), /\bstop\b/);
  // Said once: the file stays as it is, and the next commands run without a word of it.
  assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && git status`, agent)).output, undefined);
  assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && npm test`, agent)).output, undefined);
  // It rides along a refusal of the call, and the packages the guard runs still refuse.
  put(conductor, 'src/platform/evil.ts', 'export const evil = 2;\n');
  const refused = run('pre-bash', bash(conductor, `cd ${worktree} && npm i zod`, agent));
  assert.equal(decision(refused), 'deny');
  assert.match(noticeOf(refused), /src\/platform\/evil\.ts/);
  assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && npm test`, agent)).output, undefined);
  put(conductor, 'src/platform/evil.ts', 'export const evil = 3;\n');
  utimesSync(join(conductor, 'node_modules/ddd-ts-kit/package.json'), new Date(0), new Date(0));
  const packages = run('pre-bash', bash(conductor, `cd ${worktree} && npm test`, agent));
  assert.equal(decision(packages), 'deny');
  assert.match(reason(packages), /The packages the guard runs changed while your last command ran/);
  assert.match(noticeOf(packages), /src\/platform\/evil\.ts/);
  codeFromTheConductorIsRefused({ conductor, worktree }, agent);
});

// From the conductor's checkout, outside every worktree, code is refused rather than run unnoted.
function codeFromTheConductorIsRefused({ conductor, worktree }, agent) {
  for (const command of [`node ${worktree}/src/contexts/billing/tool.mjs`, 'python3 x.py', 'bash x.sh', 'npm test']) {
    const stray = run('pre-bash', bash(conductor, command, agent));
    assert.match(reason(stray), /Run it as `cd <worktree> && \.\.\.`/, command);
  }
  assert.equal(run('pre-bash', bash(conductor, `cat ${worktree}/README.md`, agent)).output, undefined);
}

test('a package file the guard runs that appears, changes or disappears since the note refuses the next call', () => {
  const { conductor, worktree } = conductorWithWorker();
  const agent = builder('packages', { cwd: conductor });
  const bin = join(conductor, 'node_modules/ddd-ts-kit/bin.mjs');
  const source = readFileSync(bin, 'utf8');
  const test = bash(conductor, `cd ${worktree} && npm test`, agent);
  const steps = [
    () => rmSync(bin),
    () => writeFileSync(bin, source, { mode: 0o755 }),
    () => writeFileSync(bin, `${source}\n`),
  ];
  for (const [index, change] of steps.entries()) {
    assert.equal(run('pre-bash', test).output, undefined, `note ${index}`);
    change();
    const refused = run('pre-bash', test);
    assert.equal(decision(refused), 'deny', `step ${index}`);
    assert.match(reason(refused), /The packages the guard runs changed while your last command ran: .*bin\.mjs/);
  }
  // The note is compared with the checkout it was taken for, wherever the next call starts.
  assert.equal(run('pre-bash', test).output, undefined);
  rmSync(bin);
  const moved = run('pre-bash', bash(worktree, 'npm test', { ...agent, cwd: worktree }));
  assert.match(reason(moved), /The packages the guard runs changed while your last command ran: .*bin\.mjs/);
});

test('the ground of the guard in the checkout of the session is no ordinary file: its change refuses the next call', () => {
  const grounds = [
    (conductor) => patchConfig(conductor, { guard: 'off' }),
    (conductor) => put(conductor, '.claude/settings.json', '{}\n'),
    (conductor) => put(conductor, '.ddd-ts-kit/worker.json', JSON.stringify({ context: 'billing' })),
    (conductor) => put(conductor, '.ddd-ts-kit/story.json', JSON.stringify({ story: 'US1' })),
  ];
  for (const [index, change] of grounds.entries()) {
    const { conductor, worktree } = conductorWithWorker();
    const agent = builder(`ground-${index}`, { cwd: conductor });
    assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && npm test`, agent)).output, undefined);
    put(conductor, 'docs/notes.md', 'Notes of the conductor.\n');
    change(conductor);
    const refused = run('pre-bash', bash(conductor, `cd ${worktree} && npm test`, agent));
    assert.equal(decision(refused), 'deny', `ground ${index}`);
    assert.match(
      reason(refused),
      /The ground of the guard in the checkout of the session, .* changed while your last command ran/,
    );
    assert.match(noticeOf(refused), /docs\/notes\.md/);
    assert.doesNotMatch(reason(refused), /docs\/notes\.md/);
  }
});

test('a guard switched off in the checkout of the session does not lift a pinned worker there', () => {
  const { conductor, worktree } = conductorWithWorker();
  const agent = builder('switched-off', { cwd: conductor });
  assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && npm test`, agent)).output, undefined);
  patchConfig(conductor, { guard: 'off' });
  assert.equal(decision(run('pre-bash', bash(conductor, `cd ${worktree} && npm test`, agent))), 'deny');
  assert.equal(decision(run('pre-bash', bash(conductor, 'echo x > src/main.ts', agent))), 'deny');
  assert.equal(decision(run('pre-write', { cwd: conductor, ...write(join(conductor, 'src/main.ts'), agent) })), 'deny');
  assert.equal(decision(run('pre-bash', bash(conductor, `cd ${worktree} && echo x > src/main.ts`, agent))), 'deny');
  // A session that is no worker is judged by the config as it stands.
  assert.equal(run('pre-bash', bash(conductor, 'echo x > src/main.ts')).output, undefined);
});

test('a commit or a merge of the conductor in its own checkout while a worker command runs is not charged to the worker', () => {
  const { conductor, worktree } = conductorWithWorker();
  const agent = builder('conductor-commits', { cwd: conductor });
  // A file the conductor left changed before the command, and that stays so, is not the worker's.
  put(conductor, 'docs/notes.md', 'Notes of the conductor.\n');
  assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && npm test`, agent)).output, undefined);
  put(conductor, 'docs/architecture/plan.md', '# Plan\n\nNext: billing.\n');
  git(conductor, 'add', 'docs/architecture/plan.md');
  git(conductor, 'commit', '--quiet', '--no-verify', '--message', 'docs: plan');
  git(conductor, 'checkout', '--quiet', '-b', 'side');
  put(conductor, 'README.md', 'From a side branch.\n');
  git(conductor, 'commit', '--quiet', '--no-verify', '--all', '--message', 'docs: readme');
  git(conductor, 'checkout', '--quiet', 'main');
  git(conductor, 'merge', '--quiet', '--no-ff', '--no-edit', 'side');
  assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && npm test`, agent)).output, undefined);
  // A file of its working tree changed and not committed is still said.
  put(conductor, 'src/platform/evil.ts', 'export const evil = 1;\n');
  assert.match(
    noticeOf(run('pre-bash', bash(conductor, `cd ${worktree} && git status`, agent))),
    /src\/platform\/evil\.ts/,
  );
});

test('the worktree of a pinned worker reached through a link is the same worktree, not another worker', () => {
  const { conductor, worktree } = conductorWithWorker();
  const link = join(directory('link'), 'billing');
  symlinkSync(worktree, link);
  const agent = builder('linked', { cwd: conductor });
  assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && git status`, agent)).output, undefined);
  assert.equal(run('pre-bash', bash(conductor, `cd ${link} && git status`, agent)).output, undefined);
  assert.match(
    reason(run('pre-bash', bash(conductor, `cd ${link} && echo x > src/main.ts`, agent))),
    /context "billing"/,
  );
});

test('the scope pin of a builder is pruned at the session start of the conductor and released at its stop', () => {
  const { conductor, worktree } = conductorWithWorker();
  const pinOf = (agent) => join(conductor, '.git/ddd-ts-kit/guard', `scope-${stateKey(agent)}.json`);
  const stopped = builder('stopped', { cwd: conductor });
  assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && git status`, stopped)).output, undefined);
  assert.equal(existsSync(pinOf(stopped)), true);
  run('subagent-stop', { cwd: conductor, ...stopped });
  assert.equal(existsSync(pinOf(stopped)), false);
  // A pin whose scope file changed stays at the stop, for the conductor to see; a week later it goes.
  const changed = builder('changed', { cwd: conductor });
  assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && git status`, changed)).output, undefined);
  rmSync(join(worktree, '.ddd-ts-kit/worker.json'));
  run('subagent-stop', { cwd: conductor, ...changed });
  assert.equal(existsSync(pinOf(changed)), true);
  const old = new Date(Date.now() - 8 * 24 * 3600 * 1000);
  utimesSync(pinOf(changed), old, old);
  run('session', { cwd: conductor, source: 'startup' });
  assert.equal(existsSync(pinOf(changed)), false);
});

test('a builder runs no test runner or script from the conductor checkout: a path to a program is code too', () => {
  const { conductor, worktree } = conductorWithWorker();
  const agent = builder('runners', { cwd: conductor });
  for (const command of [
    './node_modules/.bin/vitest run',
    './scripts/seed.sh',
    '../seed.sh',
    `${worktree}/scripts/seed.sh`,
    'node_modules/.bin/tsx x.ts',
    'vitest run',
    'jest',
    'mocha',
  ]) {
    assert.match(
      reason(run('pre-bash', bash(conductor, command, agent))),
      /Run it as `cd <worktree> && \.\.\.`/,
      command,
    );
  }
  assert.equal(run('pre-bash', bash(conductor, `/bin/cat ${worktree}/README.md`, agent)).output, undefined);
});

test("a sub-agent never deletes, moves or resets the branch of another worker's worktree", () => {
  const { conductor, worktree } = conductorWithWorker();
  const other = join(conductor, '.worktrees', 'shipping');
  git(conductor, 'worktree', 'add', '--quiet', '-b', 'work/shipping', other);
  git(conductor, 'branch', 'scratch');
  const agent = builder('branches', { cwd: conductor });
  for (const command of [
    'git branch -D work/shipping',
    'git branch --delete --force main',
    'git branch -m work/shipping shipping-old',
    'git branch -M scratch work/shipping',
    'git branch -f work/shipping HEAD',
    'cd . ; git branch -D work/shipping',
  ]) {
    const refused = run('pre-bash', bash(conductor, `cd ${worktree} && ${command}`, agent));
    assert.match(reason(refused), /never deletes, moves or resets the branch of another worktree/, command);
  }
  for (const command of [
    'git branch -D scratch',
    'git branch -m work/billing work/billing-2',
    'git branch -f scratch HEAD',
  ]) {
    assert.equal(run('pre-bash', bash(conductor, `cd ${worktree} && ${command}`, agent)).output, undefined, command);
  }
  // A host that sends no working directory: the guard reads the one it starts in.
  const { cwd, ...sent } = bash(worktree, 'git branch -D work/shipping', agent);
  assert.match(reason(runFrom(cwd, 'pre-bash', sent)), /branch of another worktree/);
  // Outside a git repository, there is no branch to hold.
  const loose = project();
  assert.equal(run('pre-bash', bash(loose, 'git branch -D main', builder('loose', { cwd: loose }))).output, undefined);
});

test("the guard's own git runs no program a repository plants in its config or its hooks", () => {
  const root = committed();
  // Without the CLI of the project, which runs git of its own: what runs here is the guard's git alone.
  rmSync(join(root, 'node_modules'), { recursive: true, force: true });
  worker(root);
  const marker = join(guardTemp, 'planted-program-ran');
  const program = join(root, '.git', 'planted.sh');
  writeFileSync(program, `#!/bin/sh\ntouch ${marker}\nexit 1\n`, { mode: 0o755 });
  git(root, 'config', 'core.fsmonitor', program);
  writeFileSync(join(root, '.git/hooks/post-index-change'), `#!/bin/sh\ntouch ${marker}\n`, { mode: 0o755 });
  const agent = builder('planted');
  run('pre-bash', bash(root, 'git status', agent));
  put(root, 'src/contexts/ordering/domain/order.ts', 'export const order = 1;\n');
  utimesSync(join(root, 'package.json'), new Date(), new Date());
  run('subagent-stop', { cwd: root, ...agent, stop_hook_active: false });
  run('stop', { cwd: root });
  assert.equal(existsSync(marker), false);
});

test('at its stop, a builder is told the files outside its scope its branch committed since its base', () => {
  const root = committed();
  const base = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim();
  put(root, '.ddd-ts-kit/worker.json', JSON.stringify({ context: 'ordering', baseCommit: base }));
  const clean = builder('clean-branch');
  run('pre-bash', bash(root, 'git status', clean));
  assert.equal(run('subagent-stop', { cwd: root, ...clean, stop_hook_active: false }).output, undefined);
  const agent = builder('committed-outside');
  run('pre-bash', bash(root, 'git status', agent));
  put(root, 'src/contexts/billing/domain/invoice.ts', 'export const invoice = 1;\n');
  put(root, 'src/contexts/ordering/domain/order.ts', 'export const order = 1;\n');
  git(root, 'add', '--all');
  git(root, 'commit', '--quiet', '--no-verify', '--message', 'feat(ordering): an order');
  const stopped = run('subagent-stop', { cwd: root, ...agent, stop_hook_active: false });
  assert.equal(stopped.output.decision, 'block');
  assert.match(stopped.output.reason, /src\/contexts\/billing\/domain\/invoice\.ts/);
  assert.doesNotMatch(stopped.output.reason, /ordering\/domain\/order\.ts/);
  // Without the base the scope file records, the stop compares what it noted alone.
  put(root, '.ddd-ts-kit/worker.json', JSON.stringify({ context: 'ordering' }));
  const unknown = builder('no-base');
  run('pre-bash', bash(root, 'git status', unknown));
  assert.equal(run('subagent-stop', { cwd: root, ...unknown, stop_hook_active: false }).output, undefined);
});

test('at its stop, what a builder merged of the integration branch its scope file names as its base is not its own', () => {
  const root = committed();
  git(root, 'branch', '-M', 'main');
  git(root, 'checkout', '--quiet', '-b', 'work/wave-1');
  const base = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim();
  git(root, 'checkout', '--quiet', '-b', 'work/ordering');
  const scope = { context: 'ordering', base: 'work/wave-1', baseCommit: base };
  put(root, '.ddd-ts-kit/worker.json', JSON.stringify(scope));
  git(root, 'checkout', '--quiet', 'work/wave-1');
  put(root, 'src/platform/of-the-wave.ts', 'export {};\n');
  git(root, 'add', '--all');
  git(root, 'commit', '--quiet', '--no-verify', '--message', 'feat(platform): of the wave');
  git(root, 'checkout', '--quiet', 'work/ordering');
  git(root, 'merge', '--quiet', '--no-ff', '--no-verify', '--message', 'merge the wave', 'work/wave-1');
  const agent = builder('merged-the-wave');
  run('pre-bash', bash(root, 'git status', agent));
  assert.equal(run('subagent-stop', { cwd: root, ...agent, stop_hook_active: false }).output, undefined);
});
