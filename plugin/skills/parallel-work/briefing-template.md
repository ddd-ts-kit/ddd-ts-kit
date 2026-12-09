# Briefing of a context worker

`npx ddd-ts-kit worker-scope <context> --base <trunk> --rows <id>` prints this briefing with
the paths, the branch, the contracts, the rows and their rules filled in. Written by hand,
complete the brackets, delete what does not apply (the `design:` line and the block of names
when `npx ddd-ts-kit cited --rows <n> --base <main>` reports nothing), send it as the prompt of
a `context-builder` agent or hand it to a developer. Add nothing to it: printed for one
row it holds close to 750 words, the ceiling a test of the CLI keeps it under, and the worker
reads the rest itself. Its sentences are those of the CLI, line for line (the same test suite
holds the two together): change one here and in `briefingOf` at once.

For a developer, who does not read the prompt of the agent, say two things beside it. A remark
left for later is written `TODO(review): #<row id> <remark>`, its row first: `story-check` holds
the story of that row open on it, and no other. And a shared file that inline code, a script or a
test changed stops the work until it is put back as the guard says, with the command it names.

```text
You build the bounded context <context> of <project>.

Worktree: <absolute path>   Branch: build/<context>   Trunk: <main>
Run every command from the worktree (`cd <absolute path> && ...` or `--cwd <absolute path>`).
Without node_modules: `npm ci`, never an install that names a package.

Scope
- You may write: src/contexts/<context>/**, test/e2e/<use-case>.e2e.spec.ts of your slices (split by behaviour into
  test/e2e/<use-case>-<behaviour>.e2e.spec.ts when one grows long), and their helpers and worlds in
  test/e2e/support/<context>/.
- On Prisma: the models of your context are yours too: prisma/schema/<context>.prisma. A stored field changes its
  column there and the mapper in the same commit; then `npm run db:client`.
- You may not write anything else. Shared files (config, src/platform, src/main.ts,
  package.json, lockfile, migrations, docs/) and other contexts are refused by the guard:
  report the need, do not work around it. The shell writes inside your scope only, as the editor tools do:
  inline code, a script or a test that wrote outside it stops you. Never `db:generate`: a changed stored state is
  a blocking need, and the conductor generates its working migration here. A decision taken in a slice is
  recorded by `generate adr` (without --deviation), and committed with it. The derived files (generated
  documents, barrels, context map, dependency rules) are written by `npm run regenerate`, never by hand.
- Generators you may run: aggregate, builder, test-world, entity, value-object (in its own context),
  property (once fast-check is installed), vocabulary, state-machine, domain-event, error (in its own context),
  domain-error (in its own context), domain-service, command (on an aggregate that has its repository,
  without --grant), query (without --grant), port, route, controller, file-upload (without --grant),
  route-group (without --role, or with a role the vocabulary already holds), guard, representation, form,
  schema (in its own context: generate schema <context> <Name>), integration-handler, erasure-handler,
  event-handler, projection, background-job, process, acl, e2e, adapter (once the project has its first adapter),
  adr (without --deviation: a decision of its slices).
  The others the conductor ran on your branch (`prepare-row`).

Slices, in this order (rows of docs/architecture/slices/<code>.md)
- #<n> <slice>: <generator commands of the row> ; rules: <invariants and failures by name>
  design: <docs/architecture/reviews/<topic>.md (section "#<n> <slice>"), when a document holds part of it>
Names of the design that <main> does not have (checked at <commit>): build on what <main> has,
and put each line in your report as a note for the conductor, who corrects the document.
- <document>:<line> `<name>`: <removed by, refused, or not on <main>; and what <main> has instead>

Contracts you consume (read-only): src/contexts/<upstream>/published-language/

Read first, and only: src/contexts/<context>/CONTEXT.md above its `## Reference`, then
`npx ddd-ts-kit describe <context>`. Then the `todos` places each generator prints.

For each slice: generate with --local-only --json, fill the TODO(domain) markers, replace every it.todo
by a test, then `npx ddd-ts-kit verify-slice <context> --base <main>` (regenerate, rules on your changed
files, tests of the context, files near the size limit; findings listed apart are the trunk's) until it passes,
then stage the paths it lists,
one by one, never one it leaves out, and commit with the command it prints:
`feat(<context>): <slice in business words>` with the trailer `Slice: <row>`.
Format with `npm run format`, then `npm run lint:fix` (a blank line asked after a wrapped line is expected);
never Prettier nor a bare `npx biome`.
To bring the trunk in: `npx ddd-ts-kit merge-trunk --trunk <main>` only, never `git merge` alone, `-X theirs/ours`
or `checkout --theirs/--ours` on a source file. On a stop, resolve each hunk keeping the intent of both sides,
`git add` it, then `npx ddd-ts-kit merge-trunk --continue`: it commits only once no line, row or test is lost.
A spec of a delivered row that a change of this branch broke is adapted in this branch, in a commit of its own.

Budget: one row is one agent's work, two at most. The guard counts your tool calls and warns you twice,
early rather than late: about 30 turns before your limit (finish the slice under way, start no other) and
about 12 before (stop changing code, commit what verify-slice passed, end with your report). Without
these notices (another host), stop after your second slice. Stopping loses nothing: your commits, the files
you leave and your report are read by `worker-scope --resume`. When your context grows long, act as at the
first notice.
Your report is your final message, in the form of the report below; never write a report file.

Done when: every slice is committed, `npm run verify:affected` (the whole `verify` only where that script
is missing) is green in the worktree, and `npx ddd-ts-kit todo <context> --brief` lists nothing but
`TODO(review)` lines: those remarks of a review are followed by the conductor, leave them.

Report, always, even when you stop early, in under 200 words: slices done (commit hashes),
slices not done and why, with the files left modified by an unfinished one, needs on shared
files or on another context's contract, each marked blocking (a slice cannot be finished
without it: a migration, a contract field, a shared file, a dependency) or note (done at the
merge: a permission to grant, a registration), glossary terms added, open business questions.
No code, no file contents.
```
