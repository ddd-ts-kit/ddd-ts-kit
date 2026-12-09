**English** · [Français](0013-what-one-situation-needs-leaves-the-body-of-a-skill.fr.md)

# ADR-0013: what one situation needs leaves the body of a skill, and the three largest bodies get a ceiling

## Decision

The body of a skill is read whole each time the skill loads. The three bodies a conductor loads,
`parallel-work`, `plan-slices` and `story`, were the largest of the plugin and had no ceiling.
They now keep what every run needs, and what one situation needs is in a reference file, named
in the body by one line that says when to read it:

- how `merge-trunk` settles a registry the generators fill, a stacked branch and an exit 3:
  three sections of `plugin/skills/quality-gate/merge-trunk.md`;
- a conductor that runs with nobody watching: `plugin/skills/parallel-work/unattended.md`;
- what the generator and `plan-waves` refuse in a row of the plan, with the fix they print (the
  kinds that take no `--term` or no `--module`, the order of the commands of a row, a row that
  erases a person): `plugin/skills/plan-slices/rows-reference.md`;
- `/ddd-ts-kit:story <code> --headless`: `plugin/skills/story/headless.md`.

What a command prints, or what the instructions of an agent already say, is said once in the
body and not restated: a stopped agent is resumed by what `worker-scope --resume` prints under
`next:`, and what the guard refuses to a worker is in the refusal and in the `context-builder`
agent.

`plugin/skills/bodies.test.mjs` holds the three bodies under a ceiling, their size after the
move rounded up to the next fifty words. A reference file has none: it is read in its situation
only.

| Body | Words before | Words after | Ceiling |
| --- | --- | --- | --- |
| `parallel-work` | 4,182 | 3,447 | 3,450 |
| `plan-slices` | 2,416 | 1,848 | 1,850 |
| `story` | 3,001 | 2,741 | 2,750 |

The `fix` skill still reads sections 0, 8 and "While working" of the `story` body. A
`story/shared.md` holding the three was not written: the story needs them at every run, so its
body would name a file it always reads, and a session of `story` would pay one more read to save
words in a session of `fix`.

## Why

Trialled before against after, the plugin before the change against the plugin after it, but
short of what [ADR-0010](0010-a-change-of-the-plugin-is-trialled-before-it-is-kept.md) asks: it
wants two runs per arm at least, and nine of the twelve situations below had one run per arm;
only the three where the arms differed had three. Twelve situations a conductor meets were
written with the facts a right answer states, before any edit: ten whose answer lives in a
passage that moved or was cut short (a registry two workers changed, a hunk `merge-trunk` left,
a refusal of the guard, a stopped agent, a stacked branch, a run nobody attends, a refusal of
`plan-waves`, a row in a context with modules, an exit 3, a story under `--headless`), and two
controls whose answer stays in a body. Each was put to both plugins in an empty repository
(`claude -p --plugin-dir <plugin of the arm>`, Sonnet, the tools that read only), the session led
to load the skill and asked what it does next in 150 words. The answers were scored by hand
against the facts, strictly; a situation where the arms differed was run twice more in both.

| | Before | After, first wording | After, as kept |
| --- | --- | --- | --- |
| Facts stated, ten situations, first run (of 39) | 38 | 37 | 39 |
| Facts stated, two controls (of 6) | 6 | 6 | 6 |
| Situations where a reference file was read (of 10) | 3 | 8 | 8 |
| Input tokens, twelve sessions, cached ones included | 905,000 | 1,164,000 | |
| Cost of twelve sessions, USD | 1.19 | 1.21 | |

The first wording lost two facts, both in passages cut short, none in a passage that moved to a
file: that the guard refuses `npx prettier` and a bare `npx biome` to a worker, and that after
"Prompt is too long" a new `context-builder` is launched with the briefing `--fresh` prints.
Both sentences went back into the body (twenty words; a review after the trial added a few more to the three bodies, untrialled, and the counts above are the final ones), and the two situations, run until each
arm had three runs, stated every fact in every run of the wording kept. The one fact the plugin before the
change missed (never resolve a stacked branch by taking the trunk's side of a whole file) was
missed in one run of three, and in none of three after.

The two facts the first wording lost are held by two cases of the eval suite, so that a later
wording cannot lose them silently: `plugin/evals/worker-formatter-refusal-stands` and
`plugin/evals/stopped-worker-resumed-fresh`. Each grants no shell, and each run once in both arms
of `claude plugin eval` scored 1.0 with the plugin, 0 and 0.33 without it.

In every situation whose passage moved, the session read the file the body names, on the first
run. The whole trial was 42 sessions and 4.14 USD.

## What it costs

- A session that meets one of these situations pays one more turn to read the file: over the
  twelve sessions the input tokens rose by 29 percent (the turn reads the conversation again,
  from the cache) and the cost by two cents. The saving is on the other
  path, the one every run takes: 735, 568 and 260 words fewer each time the body loads.
- `merge-trunk.md` grows from 672 to 1,305 words, read when a merge stops.
- A pointer that does not say when to read its file is a passage lost: the trial held each
  pointer on one run or three of one model. It does not show that a long session, with the
  body far behind it, still follows them.
- A body at its ceiling refuses the next sentence until another one leaves: `parallel-work` is
  three words under its own.

## What would reverse it

Sessions of a real story that meet one of these situations and do not read the file (a conflict
of a registry resolved by taking one side, an unattended run that ends its turn while a worker
runs): the passage goes back into the body, and the ceiling moves with it. Or a host that loads
a skill by section rather than whole, where the size of a body stops being what a session pays.
