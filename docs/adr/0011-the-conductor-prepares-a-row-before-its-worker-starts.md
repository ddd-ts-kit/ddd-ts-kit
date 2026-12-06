**English** · [Français](0011-the-conductor-prepares-a-row-before-its-worker-starts.fr.md)

# ADR-0011: the conductor prepares a row before its worker starts

## Decision

A worker builds the row it was briefed on in its own worktree and writes nothing shared. When
the generators of a row (its `Start with` cell) write shared files, the conductor runs them in
the worker's worktree before the worker starts: `npx ddd-ts-kit prepare-row <id> --worktree
<path>` runs every `generate` command of the cell, commits the result on the worker's branch
(`chore(<context>): prepare row #<id>, ...`, no `Slice:` trailer), and refuses a worktree that
is not the row's worker. The working migration is the conductor's too: the guard refuses a
worker `db:generate`, the kit's ORM generate commands and `drizzle-kit generate`.

The other option of issue #990 was to widen what a worker may write: the shared files a
generator registers into for the worker's own context, and the files of its working migration.
It was not built.

## Why

Measured on the scheduling example (a row whose generators write `job-settings.ts` and
`relate-system-actors.ts`, the worker run as `ddd-ts-kit:context-builder` under the guard, Sonnet,
load of other sessions on the machine between 24 and 50):

| Run | `prepare-row` first | Outcome | Guard refusals | Tool calls | USD |
| --- | --- | --- | --- | --- | --- |
| A1 | no | stopped: the conductor must run the job generator | 5 | 15 | 0.76 |
| A2 | no | stopped: the job named as a blocking need without trying it | 0 | 19 | 0.40 |
| A3 | no | committed half the row without its `Slice:` trailer; the job blocking | 1 | 16 | 0.32 |
| B1 | yes | finished, not committed: a spec timed out under load 50, and passed rerun at load 24 | 0 | 23 | 0.43 |
| B2 | yes | done: the row committed with `Slice:`, `npm run verify` green | 0 | 19 | 0.36 |

Every run without `prepare-row` stopped and sent the conductor back to the row; no run with it
did. `prepare-row` itself took about fifteen seconds, made one commit of twelve files, and said
"nothing left to generate" when run again.

Widening the worker's scope would also remove the stop, but the shared files a generator
registers into are read by every context: two workers writing them at once meet at the merge,
which is what the scope of a worker exists to prevent. Preparing a row keeps every shared write
in one place, the conductor, and on one commit the merge sees as such.

## What it costs

One command for the conductor per row whose generators write shared files, run before the
worker starts, and one more commit on the worker's branch. A worker can no longer generate its
working migration: it reports the need, and the conductor runs it once the worker has written its
columns (run earlier, it would be empty). A project whose own briefing or script had a worker run
`db:generate` must move that step to the conductor (the `To move:` line of the release).

`prepare-row` runs the cell as the `plan-slices` skill writes it: each command whole between
backquotes, `generate <kind> <context> ...`. A cell written another way is refused with that
form, and its generators are run by hand.

## What would reverse it

Generators that write nothing shared for a row of one context (each context registering its own
jobs and relations, read together at start-up): a worker could then run its whole cell itself, and
`prepare-row` would have nothing left to do.
