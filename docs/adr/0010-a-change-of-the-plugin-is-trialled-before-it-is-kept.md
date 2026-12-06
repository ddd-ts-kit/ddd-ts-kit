**English** · [Français](0010-a-change-of-the-plugin-is-trialled-before-it-is-kept.fr.md)

# ADR-0010: a change of the plugin is trialled before it is kept

## Decision

A change that steers an agent (a skill, an agent, the wording the guard or a briefing gives) is
tried in real sessions before it is kept: the same task, the plugin before the change against
the plugin after it, and the change is kept, reworded or dropped on what the sessions did, not on
what the wording promises. The eval suite (`plugin/evals/`, `CONTRIBUTING.md`) holds what a
trial proved, so that a later wording cannot lose it silently.

A trial is one of two kinds:

- **Before and after**, for a step that talks with a person: two checkouts of the plugin, the
  same statement, the person played by a second session that answers from a fixed sheet of facts
  and says it does not know anything technical. Each arm runs in an empty repository with
  `claude -p --setting-sources project --plugin-dir <plugin of the arm> --output-format json`,
  one `--resume` per exchange. What is counted: exchanges until the step closes, questions that
  name a technology or a pattern, rules with both examples, what the artefact holds, and what
  the person had to correct.
- **Planted defect**, for an agent that reads (a reviewer, a challenger): a fixture with a
  defect the kit's checks cannot see, and the same fixture clean. What is counted: the defect
  found, and what the agent reports on the clean fixture (a finding there is noise a user pays
  for).

Two runs per arm at least; one run of an LLM judge is not a verdict.

## What the first trials decided

| Change | Trial | What it showed | Kept as |
| --- | --- | --- | --- |
| The discovery in four passes (#983) | before and after, a tool library run by volunteers, an owner who is not a developer, two sessions per arm | the new passes ask who sees what, what is kept about persons, who did what and the volumes, in plain words, and the closing question is one the owner can answer (the old one, "does each need appear as a command and an event?", got "I don't know, I'm not a developer"); but "an example is given by the owner, never invented" left 12 and 15 cells to fill and kept the discovery open in both sessions | kept, with the examples worked out by the agent and put to the owner for a yes or a correction, marked `(proposed)` until then, and the read back written in the message (#992); replayed twice: no cell to fill, the step closes in three or four exchanges, and the examples surfaced the unclear points of the rules (the first late day, who pronounces a suspension) |
| Three lenses of `architecture-reviewer` (#983: a rule kept on one path only, a projection that depends on the order of arrival, a handler that erases what another wrote) | planted defect, the scheduling example with a rule checked in one handler and a projection that loses a reschedule arriving first, two runs per arm | both arms found both defects; the new arm named them and wrote the `TODO(review)` line, but filed the lost write as non-blocking twice | kept, with the severity line saying such a write and such a rule are blocking (#992); the lenses are not shown to find more than the model alone |
| `boundary-challenger` (#987) | planted defect, the scheduling contexts with availability split from booking, against the cut the example ships, two runs each | the split found in every run, with the rule "never two appointments on one slot" named as a check across two contexts (crossings 12, 13 and 11 against 8, 9 and 5); on the shipped cut, one run of two headlined a competing cut on a margin of one crossing | kept, with a margin: a difference of one or two crossings is reported as even, and the warning signs and the questions lead (#994); replayed: "even" on the shipped cut, the split still found |
| Four eval cases on steps 1 to 6 (#988) | each case once in both arms of `claude plugin eval` | with the plugin 1.0 on each; without it 0 to 0.5; two cases were wrong at first (a judge asked for a file it cannot see, a prompt did not type the command of a skill only a person starts) | kept after fixing the two cases (#996) |

## Why

The plugin is text read by a model, and no unit test reads it. A wording that reads well can
block a person (the examples above), add noise (the challenger above), or do nothing the model
did not already do (the lenses above), and none of this shows until a session runs it. A trial
costs a few dollars and an hour; a wording that blocks every owner who is not a developer costs
each of them a discovery.

## What it costs

Each trial is sessions on the maintainer's credential, a few cents to a few dollars each, and
the person played by a model answers more patiently than a real one. A trial measures one
statement of needs or one fixture: it tells a change that fails from one that works there, not
one that works everywhere.

## What would reverse it

A suite of eval cases broad enough that a change is judged by running it, with no trial written
for the occasion; this record would then say which cases stand for which kind of change.
