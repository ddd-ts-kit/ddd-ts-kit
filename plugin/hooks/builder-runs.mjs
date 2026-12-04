// The runs of a context-builder agent, loaded by the guard only when such an agent calls a tool or
// starts or stops: every other call of the guard skips it. Counts the agent's tool calls inside the
// guard calls that already run (pre-bash, pre-write), warns it twice before its turn limit, and
// records in its worktree what `worker-scope --resume` reads back. The stop of a session that leaves
// architecture errors reads it too, to know whether a builder it launched still works. Fails open,
// like the guard.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeKitFile } from './kit-files.mjs';

const AGENT_FILE = '.ddd-ts-kit/agent.json';
const REPORT_FILE = '.ddd-ts-kit/report.md';
const VERIFICATION_FILE = '.ddd-ts-kit/verification.json';

// Calibration. The guard sees the shell and the writes (Bash, Write, Edit, MultiEdit), never the
// reads (Read, Grep, Glob): its count is below the turns taken. Two real context-builder runs,
// measured with a hook on every tool, made all their calls but one through the shell (30 of 30,
// then 47 of 47, so about one counted call per turn; parallel calls in one turn count more than
// one, the safe side). An agent that reads through Read and Grep is counted less: the thresholds
// assume a quarter of uncounted calls for the first notice and about a sixth for the second, so
// that the first arrives with at least 30 turns left even then. On a typical run they arrive
// earlier (at 90 and 117 of 150): stopping early costs a SendMessage, stopping late loses a report.
const FIRST = { left: 30, counted: 0.75 };
const SECOND = { left: 12, counted: 0.85 };

// A builder seen this recently, and not stopped since, still works: the bound `worker-scope --resume`
// reads its record with. A stop at the turn limit runs no hook, so the time since its last counted
// call alone ends a run nothing stopped.
const WORKING_MINUTES = 3;

const NOTICES = {
  first:
    'ddd-ts-kit: your turn limit is near (about 30 turns left, or more). Finish the slice under way; start no other one (list it as not done in your report).',
  second:
    'ddd-ts-kit: your turn limit is close (about 12 turns left, or more). Stop changing code. If `verify-slice` passed, commit with the command it printed; otherwise leave the files as they are. Then end with your report as your final message.',
};

/**
 * Counts one tool call of a builder and answers the notice it is due, if any. `places.state` is
 * the file of its run in the guard's folder; `places.worker` the project of its worktree when the
 * call shows it (its scope file is there), else the one recorded earlier; `places.git` the git of
 * the guard, its output or none, which runs only where the guard runs it.
 */
export function countCall(input, places, command) {
  const run = readJson(places.state) ?? newRun();
  const worker = places.worker ?? run.worker;
  const thresholds = thresholdsOf(limitOf());
  run.calls += 1;
  const due = run.calls >= thresholds.second ? 'second' : run.calls >= thresholds.first ? 'first' : undefined;
  const notice = due && !run.notices.includes(due) ? due : undefined;
  if (notice) {
    run.notices = notice === 'second' ? ['first', 'second'] : ['first'];
  }
  writeJson(places.state, { ...run, ...(worker ? { worker } : {}), ...seenNow(input) });
  if (worker) {
    recordAgent(places.git, worker, { input, run, command });
  }
  return notice ? NOTICES[notice] : undefined;
}

/** A new run of the agent, at its launch or its resume: the count starts again, as the turn budget does. */
export function startRun(input, places) {
  const previous = readJson(places.state);
  const run = { ...newRun(), run: (previous?.run ?? 0) + 1, ...(previous?.worker ? { worker: previous.worker } : {}) };
  writeJson(places.state, { ...run, ...seenNow(input) });
  if (run.worker) {
    recordAgent(places.git, run.worker, { input, run, command: undefined, calls: 0 });
  }
}

/**
 * The agent ends on its own (a stop at the turn limit runs no hook). Records the stop in its
 * worktree, with `outside`, what the guard found outside its scope, for the conductor, in the record
 * and in the report. Once a run, keeps it going with one instruction when it would leave a slice that
 * passed verify-slice uncommitted, no current report, or a file outside its scope. A stop it does
 * not keep going is recorded in the state of the run: that builder works no more.
 */
export function stopRun(input, places, outside) {
  const run = readJson(places.state);
  if (!run) {
    return undefined;
  }
  const reason = run.worker && existsSync(run.worker) ? keptGoing(input, places, { run, outside }) : undefined;
  writeJson(places.state, reason ? { ...run, stopBlocked: run.run } : { ...run, stoppedAt: new Date().toISOString() });
  return reason;
}

function keptGoing(input, places, { run, outside }) {
  writeReport(run.worker, input, outside);
  const slice = sliceState(places.git, run.worker);
  const agent = readJson(join(run.worker, AGENT_FILE));
  if (agent) {
    writeJson(join(run.worker, AGENT_FILE), {
      ...agent,
      lastStop: { at: new Date().toISOString(), reportCurrent: slice.reportCurrent, ...(outside ? { outside } : {}) },
    });
  }
  return input.stop_hook_active || run.stopBlocked === run.run ? undefined : stopReason(slice, outside);
}

/**
 * How many builders `session` launched still work in the checkout `root`, read in the states of the
 * runs `files`: seen within the bound and not stopped since, in that checkout or in no worktree of
 * their own (a builder in its worktree leaves nothing wrong in another checkout). A session with no
 * id has none, and a state that says less than that counts for none: in doubt, the stop is refused.
 */
export function workingBuilders(files, { session, root }) {
  return files
    .map(readJson)
    .filter((run) => session && run?.session === session && (run.worker ?? root) === root && isWorking(run)).length;
}

function isWorking({ lastSeen, stoppedAt }) {
  const seen = Date.parse(lastSeen);
  const stopped = stoppedAt === undefined ? Number.NEGATIVE_INFINITY : Date.parse(stoppedAt);
  return Math.abs(Date.now() - seen) < WORKING_MINUTES * 60_000 && stopped < seen;
}

// The session that launched the builder and the time of this sign of it, kept in the state of its run.
function seenNow(input) {
  return { session: input.session_id ?? '', lastSeen: new Date().toISOString() };
}

function stopReason(slice, outside) {
  const uncommitted = slice.verifiedUncommitted
    ? 'verify-slice passed but the slice is not committed. Commit it with the command verify-slice printed, then end with your report as your final message.'
    : undefined;
  const said = [uncommitted, outside].filter(Boolean).join(' ');
  return said ? `ddd-ts-kit: ${said}` : undefined;
}

/**
 * Claude Code refuses a sub-agent the write of a report file: the builder ends with its report as
 * its final message, and the file `worker-scope --resume` reads is written here, from that message
 * (the hook input, else the last assistant message of the transcript it names). Fails open.
 */
export function writeReport(worker, input, outside) {
  const report = finalMessage(input);
  if (report) {
    writeKitFile(join(worker, REPORT_FILE), `${report}\n${outside ? `\nThe guard at the stop: ${outside}\n` : ''}`);
  }
}

function finalMessage(input) {
  const given = typeof input.last_assistant_message === 'string' ? input.last_assistant_message.trim() : '';
  if (given) {
    return given;
  }
  // `transcript_path` is the transcript of the conductor, never the worker's: only `agent_transcript_path` is read.
  const path = typeof input.agent_transcript_path === 'string' ? input.agent_transcript_path : undefined;
  const lines = (path ? (readText(path) ?? '') : '').split('\n');
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const text = assistantText(lines[index]);
    if (text) {
      return text;
    }
  }
  return undefined;
}

function assistantText(line) {
  try {
    const entry = JSON.parse(line);
    const message = entry?.message ?? entry;
    if (entry?.type !== 'assistant' && message?.role !== 'assistant') {
      return undefined;
    }
    const content = message.content;
    const text = Array.isArray(content)
      ? content
          .filter((block) => block?.type === 'text' && typeof block.text === 'string')
          .map((block) => block.text)
          .join('\n')
      : content;
    return typeof text === 'string' && text.trim() ? text.trim() : undefined;
  } catch {
    return undefined;
  }
}

function newRun() {
  return { run: 1, calls: 0, notices: [], startedAt: new Date().toISOString() };
}

// The thresholds in counted calls for a limit in turns.
function thresholdsOf(limit) {
  return {
    first: Math.max(1, Math.floor((limit - FIRST.left) * FIRST.counted)),
    second: Math.max(2, Math.floor((limit - SECOND.left) * SECOND.counted)),
  };
}

// The turn limit of the agent, from its own definition next to the hooks: `maxTurns` of its front matter,
// which the plugin ships with it (its tests read it too).
export function limitOf() {
  const definition = join(dirname(fileURLToPath(import.meta.url)), '..', 'agents', 'context-builder.md');
  const [, front] = /^---\n([\s\S]*?)\n---/.exec(readFileSync(definition, 'utf8'));
  return Number(/^maxTurns:\s*(\d+)\s*$/m.exec(front)[1]);
}

// What the conductor reads of the agent: its id, its run, when it was last seen, its counted
// calls, and the calls each committed row took (a `git commit` naming its `Slice:`).
function recordAgent(git, worker, { input, run, command, calls }) {
  const file = join(worker, AGENT_FILE);
  const known = readJson(file) ?? {};
  const now = new Date().toISOString();
  const sameRun = known.agentId === input.agent_id && known.run === run.run;
  const sinceSlice = (known.callsSinceSlice ?? 0) + (calls === 0 ? 0 : 1);
  const slice = command ? /\bgit\b[^\n;&|]*\bcommit\b[\s\S]*?\bSlice:\s*#?([\w.-]+)/.exec(command)?.[1] : undefined;
  const rowCosts = { ...(known.rowCosts ?? {}) };
  if (slice) {
    rowCosts[slice] = (rowCosts[slice] ?? 0) + sinceSlice;
  }
  writeJson(file, {
    agentId: input.agent_id ?? '',
    sessionId: input.session_id ?? '',
    run: run.run,
    runStartedAt: sameRun ? known.runStartedAt : run.startedAt,
    runStartHead: sameRun ? known.runStartHead : gitLine(git, worker, ['rev-parse', 'HEAD']),
    lastSeen: now,
    toolCalls: calls ?? run.calls,
    rowCosts,
    callsSinceSlice: slice ? 0 : sinceSlice,
    lastStop: sameRun ? (known.lastStop ?? null) : null,
  });
}

// Whether the report is current (written after the last commit and the last change of the slice),
// and whether a verification that passed at this commit is left uncommitted with nothing changed since.
function sliceState(git, worker) {
  const scope = readJson(join(worker, '.ddd-ts-kit', 'worker.json'));
  const contextsDir = readJson(join(worker, 'ddd-ts-kit.config.json'))?.contextsDir ?? 'src/contexts';
  const inSlice = changedPaths(git, worker).filter(
    (path) => path.startsWith(`${contextsDir}/${scope?.context}/`) || /^test\/e2e\/[^/]+\.e2e\.spec\.ts$/.test(path),
  );
  const changed = inSlice.map((path) => modifiedAt(join(worker, path)));
  const committed = Number(gitLine(git, worker, ['log', '-1', '--format=%ct']) ?? 0) * 1000;
  const report = modifiedAt(join(worker, REPORT_FILE));
  const verification = readJson(join(worker, VERIFICATION_FILE));
  const verifiedAt = Date.parse(verification?.at ?? '');
  return {
    reportCurrent: report > 0 && report >= committed && changed.every((time) => report >= time),
    verifiedUncommitted:
      verification?.ok === true &&
      inSlice.length > 0 &&
      verification.head === gitLine(git, worker, ['rev-parse', 'HEAD']) &&
      changed.every((time) => time <= verifiedAt),
  };
}

function changedPaths(git, worker) {
  const status = git(worker, ['status', '--porcelain=v1', '-z', '--untracked-files=all']) ?? '';
  const entries = status.split('\0');
  const paths = [];
  for (let index = 0; index < entries.length; index += 1) {
    if (entries[index].length > 3) {
      paths.push(entries[index].slice(3));
      index += /^[RC]/.test(entries[index]) ? 1 : 0;
    }
  }
  return paths;
}

function modifiedAt(file) {
  try {
    return statSync(file).mtimeMs;
  } catch {
    return 0;
  }
}

function gitLine(git, directory, args) {
  return git(directory, args)?.trim() || null;
}

function readText(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return undefined;
  }
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return undefined;
  }
}

function writeJson(file, value) {
  writeKitFile(file, JSON.stringify(value));
}
