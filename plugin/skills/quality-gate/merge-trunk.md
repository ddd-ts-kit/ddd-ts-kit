# Bring the trunk in

Read when a branch has its rows committed and the trunk moved, before its review and its merge, or when `merge-trunk` stopped. Its last sections: a conflict in a registry, a stacked branch, and an exit 3 of `merge-trunk`, of a generator or of a migration, during the build too.

When the rows of a branch are committed, before its review and its merge: bring the trunk into
the branch with `npx ddd-ts-kit merge-trunk` (`--cwd <worktree>` from outside it), never
`git merge` alone; the trunk is the base of the worker of the worktree, else `origin/HEAD`, then `origin/main`, and `--trunk <git-ref>` names another (a stacked branch whose parent landed: `--trunk origin/main`). It computes the
merge from the newest commit of the branch the trunk holds (a first row already squash-merged, a
branch it was stacked on), settles the derived files (the `package.json` of a client at the higher
of both versions), generated regions and registries, the rows
of the plan (`slices/<code>.md`, `slices.md`), the drizzle-kit journal and the lockfile itself, and leaves each source or test
hunk in a merge in progress with what each side did there (exit 1). Where both sides added a
table, a model or a function at one place of a generated region, each is kept whole; one both
wrote differently is one hunk that holds each version whole: write the one declaration that
keeps the intent of both. A table both sides added a column to at one place, while one of them
added a table below it, is such a hunk too: write the table once with both columns. So is a table
one side removed and the other changed; when the report adds that a declaration of the side that
removed it may be this one under another name, a rename, write the change in that declaration and
remove the hunk. Two refusals write nothing in the region and leave the hunks git wrote, which show
lines, not whole declarations: one side removed a declaration that a declaration the other side
wrote now reads (keep the one removed, or write the other without it), or a declaration would
stand above one it reads (write the region in the order that holds for both); in both, write each
declaration of both sides whole, once. Resolve each hunk keeping
both sides, never by taking one side of a source file or a test (`-X theirs`, `-X ours`,
`checkout --theirs` erase the other side without a conflict, and the guard refuses them to a
sub-agent), `git add` it, then `npx ddd-ts-kit merge-trunk --continue`: it replays the
migrations, regenerates, runs `verify-merge` on the result and commits only once no line, row
or test is lost and no row id of the plan is given twice (a removal decided on purpose: `--continue --accept-lost`; `--abort` undoes, and restores the derived files the kit regenerated). On Prisma it also runs `npm run db:client` when the merge changed a schema, so the test database is current. When the trunk moved since the merge started, `--continue` says so: it concludes the commit of the first run, so run `merge-trunk` again after it.
`verify-merge` also fails, `--warn` included, on a migration of the branch that sorts before the
last one of the trunk (a working one aside) or that the drizzle-kit journal does not list: it
names both migrations and the command, `merge-trunk` under drizzle-kit, `merge-trunk --to-land`
under knex, Prisma and TypeORM. On a branch that already holds the trunk, `--to-land` has nothing
to merge and still lands the migrations out of order (replayed, or renamed after the trunk's
last; `--dry-run` lists them): commit them, then `npm run verify`. A stop leaves the folder as it
was. Tell the user that a database which applied an old name is reset, or its migration table
corrected, as the output says.
Under the sandbox, a trunk that changes the settings of the project (`.claude/settings.json`) or
another path the session cannot write is the owner's merge: `merge-trunk` stops with nothing
changed and exit 3, naming the paths; hand the owner the same command to run from a terminal
outside the sandbox, and do not merge by hand or reset the worktree.

## Registries the generators fill

The registries between markers (composition root, database schema index, read model tables,
audited events, job settings, access policies): `merge-trunk` keeps both sides' lines, reads them
back, and merges the region declaration by declaration where the lines would leave a table, a
model or a function open or would mix the two sides: a column of one side in a table of the other,
a table one side removed, a declaration above one it reads. A region the kit merges neither way is
left as git wrote it, and the report says why.

On Drizzle, a table whose name the trunk exports for another context is listed under its context
in the schema index (`shippingOrders`), whatever the order of the index and the layout of the
context on either side (each side read as its commit lays it out), and the report says so, at
`--continue` when the merge stopped on a conflict. A line naming a tables file the other side moved
is said, not written again, and the kit then writes no name in that merge. A context left with two
tables files, one per layout, that declare a name in common gets no line and one sentence saying
which of the two files keeps each name (the one the trunk's index exports it from, under that name
or another) and what must hold once they are one file. What the kit does not repair (a table a
line by hand or a module that is no tables file hides, a name that names another table after the
merge) the report names, in the dry run too; when a file is not read with certainty it says once
which names may be shared and who keeps them, with no line to copy, and it gives the lines to
write by hand when the index cannot be written.

On TypeORM the merge and `init --force` write no name of the index: each name imported twice is
said once, with its files, and you write the alias, or take out the extra import, by hand.

## Stacked branches

A branch cut from another branch (a second batch of one context, started before the first merged)
is stacked: when the first merges by squash, its commits are rewritten into one, and a plain merge
of the trunk into the second replays them as conflicts. `merge-trunk` finds where the first branch
landed (by patch id, on the branch recorded as its base or any local branch sharing commits) and
merges from there; when the first branch is gone and nothing proves it, it falls back to an older
base (more conflicts, never a silent loss) and names the `--merge-base <commit>` to confirm. Without
`--trunk` it brings in the base of the worker, here the first branch: once that one landed, run it
with `--trunk origin/main`. `npx ddd-ts-kit status --workers` shows, per worker, where it landed,
what is ahead and behind, and what `merge-trunk` would leave conflicted now.

## Exit 3: the owner's step

Beside the merge the sandbox cannot write (above), two more commands exit 3 and wait for a person:

- a migration to generate (Prisma, TypeORM) or a spec against a real database, under the sandbox
  (no setting reaches the database): the owner or the CI runs it;
- a `generate` or an `init --force` that exits 3 with the schema index under `left` left that
  index as it stood, to keep a table or a name; its note says what to write, move or restore by
  hand: hand them to a person with the note, the slice waits for them.
