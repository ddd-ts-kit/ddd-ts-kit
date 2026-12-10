# Briefing of a context worker

`npx ddd-ts-kit worker-scope <context> --base <trunk> --rows <id>` prints this briefing with
the paths, the branch, the contracts, the rows and their rules filled in. Written by hand,
complete the brackets, delete what does not apply (the pnpm line, where the commands are then
written for pnpm, the Prisma line, the `design:` line and the
block of names when `npx ddd-ts-kit cited --rows <n> --base <main>` reports nothing), send it as
the prompt of a `context-builder` agent or hand it to a developer. Add nothing to it: it holds
what varies from one worker to the next and the commands that carry its context and its trunk,
under 250 words for one row before its rules and the pnpm line (a test of the CLI holds that
ceiling). What holds for every worker
(the scope in detail, the generators, the steps of a slice, the formatter, the budget, a merge
that stops, the report) is in the instructions of the agent. Its sentences are those of the CLI,
line for line (the same test suite holds the two together): change one here and in `briefingOf`
at once.

A developer, or a session of a host without the agents of the plugin, does not read those
instructions: the last lines of the briefing name the command that prints the same rules,
`npx ddd-ts-kit worker-scope <context> --standing-rules --base <trunk>`, to read first. It
creates nothing.

```text
You build the bounded context <context> of <project>.

Worktree: <absolute path>   Branch: build/<context>   Trunk: <main>
Run every command from the worktree (`cd <absolute path> && ...` or `--cwd <absolute path>`).
Without node_modules: `npm ci`, never an install that names a package.
On pnpm: this project runs on pnpm, and your instructions are written for npm: where they write `npm`, run `pnpm` (`pnpm run <script>`); where they write `npx`, `pnpm exec <bin>`.

Scope
- You may write: src/contexts/<context>/**, test/e2e/<use-case>.e2e.spec.ts of your slices, and their helpers and
  worlds in test/e2e/support/<context>/.
- On Prisma: the models of your context are yours too: prisma/schema/<context>.prisma. A stored field changes its column there and
  the mapper in the same commit; then `npm run db:client`.
- Nothing else: shared files (config, src/platform, src/main.ts, package.json, lockfile,
  migrations, docs/) and other contexts are refused by the guard. Report the need, do not work around it.

Slices, in this order (rows of docs/architecture/slices/<code>.md)
- #<n> <slice>: <generator commands of the row> ; rules: <invariants and failures by name>
  design: <docs/architecture/reviews/<topic>.md (section "#<n> <slice>"), when a document holds part of it>
Names of the design that <main> does not have (checked at <commit>): build on what <main> has,
and put each line in your report as a note for the conductor, who corrects the document.
- <document>:<line> `<name>`: <removed by, refused, or not on <main>; and what <main> has instead>

Contracts you consume (read-only): src/contexts/<upstream>/published-language/

Read first, and only: src/contexts/<context>/CONTEXT.md above its `## Reference`, then `npx ddd-ts-kit describe <context>`.

Each slice: its commands with --local-only --json, then `npx ddd-ts-kit verify-slice <context> --base <main>`
until it passes, then the commit it prints: `feat(<context>): <slice in business words>`, trailer `Slice: <row>`.
To bring the trunk in: `npx ddd-ts-kit merge-trunk --trunk <main>` only.
Done when: every slice is committed, `npm run verify:affected` is green in the worktree and
`npx ddd-ts-kit todo <context> --brief` lists nothing but `TODO(review)` lines: the conductor follows those, leave them.
Report: your final message, always, even when you stop early, in the form your instructions give.

Not the `context-builder` agent (a developer, a session of another host)? The standing rules of a worker, which
that agent has in its instructions: `npx ddd-ts-kit worker-scope <context> --standing-rules --base <main>`. Read them first.
```
