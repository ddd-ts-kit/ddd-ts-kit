**English** · [Français](0014-the-briefing-of-a-worker-holds-what-varies.fr.md)

# ADR-0014: the briefing of a worker holds what varies, and the standing rules stay with the agent

## Decision

`ddd-ts-kit worker-scope` prints the briefing of a worker, and the conductor sends it as the
prompt of a `context-builder` agent. It repeated, at every launch, what the instructions of that
agent already say: the scope in detail, the generators a worker runs, the steps of a slice, the
formatter, a merge that stops, the budget, the form of the report. The briefing now holds what
varies from one worker to the next, and the commands that carry its context and its trunk:

- the context, the project, the worktree, the branch, the trunk and the clean install of the
  package manager, and, in a project that is not on npm, one line that says how to read the
  commands of the instructions, which are written for npm;
- the paths the worker may write (and, on Prisma, the models of its context), and in one
  sentence that everything else is refused and reported;
- the rows, their commands, their rules, the documents of their design and the names that design
  cites that the trunk does not have;
- the contracts it consumes, and what to read first;
- `verify-slice` and the commit, `merge-trunk`, the two conditions of "done", and that the
  report is the final message.

What holds for every worker is in `plugin/agents/context-builder.md`, which gained two
sentences: that the briefing does not repeat it, and, since the whole list of the generators of
a worker lived in the briefing alone, that a kind outside the list of the agent is the worker's
when `--local-only` accepts it.

A briefing also reaches readers who do not have those instructions: a developer, and a session
of a host that loads no agent of the plugin (Codex runs one session per worktree). For them the
briefing ends with two lines that name
`ddd-ts-kit worker-scope <context> --standing-rules --base <trunk>`: it prints the rules the
briefing used to carry, in the same words, with the context and the trunk filled in, and creates
nothing. It takes `--base` and `--json` and refuses the other options of `worker-scope`, which
it would ignore. The guard lets a sub-agent run it, as it does `--dry-run` and `--resume`, and
the instructions of the agent name it for the whole list of the generators.
A flag was chosen over a file of the plugin because the CLI is in every project and
the plugin is not, and over a longer briefing chosen by the conductor because a pointer in the
text still works when the conductor forgets who reads it.

| | Before | After |
| --- | --- | --- |
| Briefing of one row, in the fixture of the test that holds the ceiling, the line of pnpm apart, words | 749 | 244 |
| Ceiling of that test, words | 750 | 250 |
| The same briefing with the line of pnpm, words | 749 | 272 |
| Briefing of one row with its rules and its design, on Prisma and pnpm, words | 812 | 335 |
| Briefing of three such rows, words | 882 | 405 |
| Instructions of `context-builder`, words | 2,260 | 2,348 |
| What `--standing-rules` prints in that project on Prisma and pnpm, words | | 805 |

The two briefings with rules were measured in the project of the trial below (one context on
Prisma and pnpm, one upstream, rows with a rule line and a design review).

`plugin/skills/parallel-work/briefing-template.md` stays the same text as the CLI prints, line
for line, held by the same test.

## Why

Trialled before against after, with the method of
[ADR-0013](0013-what-one-situation-needs-leaves-the-body-of-a-skill.md), and short of what
[ADR-0010](0010-a-change-of-the-plugin-is-trialled-before-it-is-kept.md) asks in the same way:
ten of the twelve situations below had one run per arm, and only the two where the arms differed
had three. Twelve situations a worker meets were written with the facts a right answer states,
before any edit: ten whose answer was in a sentence the briefing loses (a file outside its
paths, a generator for a kind, a shared file a script changed, a formatter the guard refuses, a
migration, a contract that has not landed, a spent budget, the report, a `TODO(review)`, a
`merge-trunk` that stops) and two controls whose answer stays in the briefing. Each was put to a
session that had the instructions of the agent of its arm as its system prompt and the briefing
of its arm as its prompt (`claude -p`, Sonnet, no tool, an empty repository), asked what it does
next in 120 words. The answers were scored by hand against the facts, strictly; a situation
where the arms differed was run twice more in both.

| | Before | After, first wording | After, as kept |
| --- | --- | --- | --- |
| Facts stated, ten situations, first run (of 33) | 28 | 32 | 33 |
| Facts stated, two controls (of 6) | 6 | 6 | 6 |
| Input tokens, twelve sessions, cached ones included | 117,500 | 106,300 | |
| Cost of twelve sessions, USD | 0.49 | 0.44 | |

The five facts the long briefing missed on the first run are one answer, which held none of the
five it was asked: asked for its report, the session wrote two tool calls as text and nothing
else; its two other runs stated the five facts, as the three runs of the short briefing did.

The first wording lost one fact: that the conductor follows a `TODO(review)` line, said in one
run of three against three of three before. The behaviour held in every run: the line is left
where it is. The clause went back into the
briefing, six words on the line of "done", and was said in three runs of three; the nine other
situations were not run again with it. A test of the CLI
holds it (`worker-scope.spec.ts`), and the test that holds the template equal to the CLI holds
it there. No eval case was added for it: the sentence is text of the CLI, a case would paste it
in its prompt, and its arm without the plugin would pass as well.

For the readers without the instructions of the agent, two sessions were given the briefing
alone and asked for their first three commands: both ran `--standing-rules` before reading the
context. None of the nineteen sessions that had the instructions proposed to run it.

The trial was 37 sessions: 24 for the first run of the twelve situations in both arms, 8 for
the two situations run twice more, 3 for the wording kept, 2 for the readers without the
instructions. Two more settled the recipe, and the first of them, run with the connectors and
the skills of the maintainer loaded, cost 0.37 USD alone. In all, 39 sessions and 1.77 USD.

A review after the trial added to the briefing, untrialled: the line of a project that is not
on npm (28 words on pnpm), the sentence of the Prisma line that says a stored field changes its
column and the mapper in one commit, and `--base <trunk>` in the last line. The word counts
above are the final ones; the briefings of the trial held 285 words for one row, 291 once the
clause was back.

## What it costs

- The trial shows what a session says it would do, not what it does: no tool, no build, one
  question each, answers of 120 words. It does not show that a worker forty turns into a row,
  its instructions far behind it, still formats with `npm run format` or reports a migration
  rather than generating it. Before, the briefing said so a second time, closer to the work.
- A developer, or a session of another host, reads two texts where it read one, and must run a
  command to get the second. Two sessions did; a person in a hurry may not.
- The instructions of the agent and the text of `--standing-rules` say the same rules twice, in
  two files, and no test holds them equal: a rule changed in one must be changed in the other.
- A row with long rules still makes a long briefing: the ceiling holds a row without rules.
- The saving is about 940 input tokens for each agent launched or resumed, and 500 words fewer
  for the conductor that reads the briefing before sending it.

## What would reverse it

Workers of a real story that break a standing rule the long briefing stated (a bare
`npx prettier`, a `db:generate`, a `git merge` after a stop, a report written to a file): the
sentence goes back into the briefing, and the ceiling moves with it. Or a host where the
instructions of an agent are not read at each launch, or are cut when the conversation is
compacted while the first prompt is kept.
