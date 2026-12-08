// A skill grants the commands of its `allowed-tools` for the turn that loads it; a command its body asks for and
// that no rule matches is a permission prompt in the middle of the procedure, and a refusal in a session nobody
// attends (`claude -p`). This test reads, in the body of each `SKILL.md`, the commands written between backticks
// that start with `npx ddd-ts-kit`, `npm run`, `npm test` or `git`, and asks for a `Bash(...)` rule of that skill
// that matches each one, or for a line of `NOT_GRANTED` below that says why the skill does not grant it.
//
// Rules are matched as https://code.claude.com/docs/en/permissions says (read on 2026-12-08):
// - "A rule with no `*` matches one exact command";
// - "A `*` in a Bash rule matches any text, including spaces", and it "can go anywhere in the rule";
// - "A `*` at the end, with a space before it, also matches the bare command [...] only when the trailing `*` is
//   the rule's only wildcard";
// - "Every subcommand must be allowed for a compound command to run without a prompt": a command the body writes
//   with `&&`, `||`, `;` or `|` is split, and each part that starts with one of the four prefixes needs its rule.
//   A `cd` into a folder of the project is read-only and needs none, so `cd <worktree> && npm run verify` is held
//   by the rule of `npm run verify`.
// The page does not say that a rule written with `&&` (`Bash(cd * && git *)`) matches anything, since the parts
// are matched one by one: such a rule is not counted here, and the commands of a body are held by plain rules.
//
// What this test does not see, so that nobody reads more into a green run:
// - a command the body names without its prefix (`status --ready`, `merge-trunk --continue`), in a fenced block,
//   in a reference file beside the skill (`quality-gate/merge-trunk.md`), or under another runner (`pnpm run`);
// - whether the session should run the command: a command the body forbids, leaves to the owner, to an agent or
//   to another skill is told apart by a person, in `NOT_GRANTED`, one line and one reason each. A line whose
//   command the body no longer writes, or that a rule now matches, fails: the list cannot outlive its reasons.
// Run with `node --test`.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const SKILLS = import.meta.dirname;

/** A command the session may be asked to run, between backticks; a bare `npm test` too. */
const COMMAND = /`((?:npx ddd-ts-kit|npm run|npm test|git) [^`]+|npm test)`/g;
const RUNNABLE = /^(npx ddd-ts-kit|npm run|npm test|git)( |$)/;
/** What separates the parts of a compound command, each matched on its own. */
const SEPARATOR = /\s*(?:&&|\|\||;|\|)\s*/;

/** The commands a body writes that its skill does not grant, as written, and why. */
const NOT_GRANTED = {
  'access-control': {
    'npx ddd-ts-kit platform-folders':
      'moves every folder of the platform, once, when the team asks for it: the owner confirms it at the prompt',
  },
  bootstrap: {
    'git init': 'the owner runs it: the body says this skill runs no `git init`',
    'npm run <script>': 'not a command: how the commands of the body, said for pnpm, read on npm',
    'npx ddd-ts-kit <command>': 'not a command: how the commands of the body, said for pnpm, read on npm',
  },
  'commit-discipline': {
    'git commit -n': 'forbidden: named among the ways of skipping the hooks',
  },
  document: {
    'npm run verify': 'named as the gate `docs:check` is part of; the quality-gate skill runs it',
    'npx ddd-ts-kit init --force':
      'rewrites the files of the kit in a project that lacks a script: the owner confirms it at the prompt',
  },
  glossary: {
    'npx ddd-ts-kit generate <kind> ... --term "<Term>=<meaning>"':
      'the generator run of the skill that writes the code (scaffold, use-case), which carries the term',
  },
  'parallel-work': {
    'npx ddd-ts-kit cited --removed-since <base>': 'the architecture-reviewer agent runs it, in its review',
  },
  persistence: {
    'npm run db:generate add-invoices':
      'writes a migration from a schema, on some ORM against a database: asked, and under a sandbox the owner or the pipeline runs it',
    'npm run db:migrate': 'changes the database `DATABASE_URL` names: asked each time',
    'npm run build': 'the first part of `db:generate` under TypeORM, asked with it',
    'npm run db:generate migrations/add-invoices':
      'writes a migration from a schema, on some ORM against a database: asked, and under a sandbox the owner or the pipeline runs it',
  },
  'quality-gate': {
    'git merge': 'forbidden: `merge-trunk` only, never `git merge` alone',
  },
  start: {
    'npm run verify': 'what step 5 leaves green, checked by the bootstrap skill, which the user runs',
  },
  testing: {
    'npm run test:mutation': 'the night runs it, in the pipeline',
    'npm run docs:generate':
      'named for what it writes from the titles; the pre-commit hook runs it when a spec is staged',
  },
  'use-case': {
    'npx ddd-ts-kit docs':
      'granted by the settings `init` writes (`Bash(npx ddd-ts-kit docs *)`), and by the wiring skill',
    'npm run dev': 'a server the developer keeps running in a terminal, named for what its reload does',
    'npx ddd-ts-kit digest --base <trunk>': 'granted by the settings `init` writes (`Bash(npx ddd-ts-kit digest *)`)',
  },
  wiring: {
    'npm run dev': 'a server the developer keeps running in a terminal, named for what its reload does',
    'npx ddd-ts-kit move-to-module': 'named for what it rewrites; the scaffold skill runs it',
  },
};

const skills = fs
  .readdirSync(SKILLS, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => read(entry.name));

test('every command a skill body asks for is matched by a rule of its allowed-tools, or listed with a reason', () => {
  const missing = skills.flatMap(({ name, rules, commands }) =>
    commands
      .filter((command) => !granted(rules, command) && NOT_GRANTED[name]?.[command] === undefined)
      .map((command) => `${name}: \`${command}\``),
  );

  assert.deepEqual(
    missing,
    [],
    'commands a body asks for that no `Bash(...)` rule of its `allowed-tools` matches: add the rule, or a line of NOT_GRANTED when the session of that skill does not run it',
  );
});

test('every line of NOT_GRANTED names a skill, a command its body still writes and no rule matches, and a reason', () => {
  const stale = Object.entries(NOT_GRANTED).flatMap(([name, lines]) => {
    const skill = skills.find((one) => one.name === name);

    return Object.entries(lines)
      .filter(
        ([command, reason]) =>
          skill === undefined ||
          !skill.commands.includes(command) ||
          granted(skill.rules, command) ||
          reason.trim().length < 20,
      )
      .map(([command]) => `${name}: \`${command}\``);
  });

  assert.deepEqual(stale, [], 'lines of NOT_GRANTED to remove or to give a reason');
});

test('a rule is matched as the host matches it', () => {
  assert.equal(matches('npx ddd-ts-kit status', 'npx ddd-ts-kit status'), true);
  assert.equal(matches('npx ddd-ts-kit status', 'npx ddd-ts-kit status --boundaries'), false);
  assert.equal(matches('npm run lint *', 'npm run lint -- src'), true);
  assert.equal(matches('npm run lint *', 'npm run lint'), true);
  assert.equal(matches('npm run lint *', 'npm run lint:fix'), false);
  assert.equal(matches('npm run format*', 'npm run format:check'), true);
  assert.equal(
    matches('npx ddd-ts-kit acceptance * --gate written', 'npx ddd-ts-kit acceptance US5 --gate written'),
    true,
  );
  assert.equal(matches('npx ddd-ts-kit acceptance * --gate written', 'npx ddd-ts-kit acceptance US5 --lock'), false);
  assert.equal(matches('npx ddd-ts-kit@* drafts-check *', 'npx ddd-ts-kit@1.0.0 drafts-check'), false);
  assert.equal(matches('cd * && git *', 'cd .worktrees/us5 && git fetch'), false);
  assert.equal(matches('cd * && git *', 'git fetch'), false);
  assert.deepEqual(partsOf('cd <worktree> && npm run build && git log a..b | grep -c x'), [
    'npm run build',
    'git log a..b',
  ]);
});

/** A skill: its `Bash(...)` rules and the commands its body writes, the parts of a compound one apart. */
function read(name) {
  const text = fs.readFileSync(path.join(SKILLS, name, 'SKILL.md'), 'utf8');
  const [, front = '', body = text] = /^---\n([^]*?)\n---\n([^]*)$/.exec(text) ?? [];
  const rules = [...front.matchAll(/^\s+- Bash\((.+)\)\s*$/gm)].map(([, rule]) => rule);
  const prose = body.replace(/^```[^]*?^```$/gm, '').replace(/\s*\n\s*/g, ' ');
  const commands = [...prose.matchAll(COMMAND)].flatMap(([, command]) => partsOf(command));

  return { name, rules, commands: [...new Set(commands)] };
}

/** The parts of a command the host matches one by one, those of the four prefixes only. */
function partsOf(command) {
  return command
    .split(SEPARATOR)
    .map((part) => part.trim())
    .filter((part) => RUNNABLE.test(part));
}

function granted(rules, command) {
  return rules.some((rule) => matches(rule, command));
}

/** Whether a rule matches one command, as the permissions page of the host says. */
function matches(rule, command) {
  if (rule.includes('&&')) {
    return false;
  }

  if (!rule.includes('*')) {
    return rule === command;
  }

  const bare = rule.endsWith(' *') && rule.indexOf('*') === rule.length - 1 && rule.slice(0, -2) === command;
  const pattern = rule
    .split('*')
    .map((text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('[^]*');

  return bare || new RegExp(`^${pattern}$`).test(command);
}
