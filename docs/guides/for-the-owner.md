**English** · [Français](for-the-owner.fr.md)

# For the owner: what the agent asks you, and what you decide

**Summary.** You own the project and you may not be a developer. The agent asks about your
business, shows what it understood and waits for your yes. This page describes what the skills of
the plugin tell the agent to do today; the [quick start](../../README.md#quick-start) says how a
session is opened.

## Say that you are not a developer

Say it, or answer "I do not know" to a technical choice. The agent then asks you facts of the
business only and writes `owner profile: business` among the decisions of the plan. From then on
it takes the recommended option of each technical choice itself and records it as provisional,
with what it costs to change in one plain sentence.

## What you are asked first

The agent writes a first version from what you stated, then asks only what your needs do not
say: one question at a time, its recommended answer first, or at most five together. It works in
four passes, each closed before the next.

| Pass | What you see | Closed when |
|---|---|---|
| 1. What happens | who asks for what, and what happens then | each of your needs appears in it |
| 2. Examples | for each rule, one case it accepts and one it refuses, with figures and dates | you said yes to the examples, or corrected them |
| 3. Nothing left hanging | how each thing you follow ends, each deadline, an outside system that is down, who sees what | nothing is left without a way out |
| 4. Read back | one paragraph per role, "a day of" that role, in the message | you recognise your business |

The agent writes the examples and you judge them. For the rule "an order cannot be paid twice",
it shows one accepted case, "order 12, unpaid, paid 40.00 on 3 May", and one refused, "order 12,
paid on 3 May, paid again on 4 May". An outcome it cannot work out from what you said ("is 11 May
the first late day, or 10 May?") is the question it asks. What you cannot answer is kept as an
open point, never guessed.

It also asks, in your words: who sees what, what the system keeps about a person, whether it
must say who did what, whether past states must be shown again, whether several organisations
use it, and how many of each thing.

## The yes that closes each step

A step is done on your yes, never on the judgement of the agent. The first closes on: "is this
your business as you would tell it, and are the examples right?" Each later step ends on one
question too, put, once you said you are not a developer, as what a yes commits you to ("billing
never changes an order: is that so?"). The agent then says what was decided and what is next,
and stops. Going back is normal. Skipping a step is your decision: the agent names what it costs
and asks once.

## The criteria, before they are locked

For each later request (a story), the agent asks every question whose answer changes something,
in one go, each with a recommended option and its cost. It then shows the criteria as written, in
your language, each with one example of what is sent and what comes back, and asks once: "is this
what you would observe?" Your correction is written into the criterion. Read them with care: the
tests are locked on them before any code.

## Decisions `D<n>`, and "provisional"

After that yes the agent does not stop to ask. A question that comes up becomes a provisional
decision: the option easiest to undo, recorded as `D1`, `D2`, with what, why, the alternatives
and where. The report puts each one back to you, with a `Fate:` line in one of three forms:

```markdown
Fate: accepted, in <the document that now holds it>
Fate: reversed by <the change that undoes it>
Fate: open: <why it still waits>; owner: <who settles it>
```

A decision is accepted only once you agreed. How the system is divided, and how its parts depend
on each other, is never decided this way: it is asked at the start, or the agent stops and
reports the question.

## What you are never asked

- A question about technique, or one whose answer changes nothing in what is written next.
- To supply the examples, or to fill an empty cell: the agent proposes, you judge.
- To check that every disagreement it heard is listed: it checks that itself.
- A rule and its example again, in a story, once you confirmed them.

## See also

- [Story workflow](story-workflow.md): the same steps, for the developer who runs the session
- [Methodology](methodology.md): each step and what skipping it costs
