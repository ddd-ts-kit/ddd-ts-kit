# A conductor that runs unattended

Read before launching a worker in a session nobody attends.

The session is unattended (`claude -p`, a scheduled job) when the brief says so or when no one is
there to answer; nothing else tells it, so a brief that starts such a run states it, the wave to
build and whether the project has a remote. Then:

- **Keep the turn while a worker runs.** Wait for its notification, or work on the trunk. Ending
  the turn ends the session: `claude -p` waits for background agents for 10 minutes of idle at most
  (`CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS`), `--bare` has none, and what is left stops with its
  work uncommitted in the worktree.
- **Never resume a worker by message** (`SendMessage` fails or restarts it without its history):
  `npx ddd-ts-kit merge-trunk --cwd <worktree>`, then launch a new `context-builder` on the same
  worktree with the `--fresh` resume briefing (the rows left, what the last one did).
- **After two stops on one row without a new commit, finish the row yourself** in the worktree,
  by its briefing and the rules `npx ddd-ts-kit worker-scope <context> --standing-rules` prints;
  launch no third worker on it.
- **Checkpoint.** With a remote and the owner's permission to push, after each merge of a worker
  push the integration branch (`git push origin work/<plan>`), never the main branch. A restart then
  loses one worker, not the run. Without that permission, commit after each merge and say in the
  report that the branch is local.
- **Stop at the end of the wave** of `plan-waves` you were given, with the report (merged, left, needs),
  unless the brief names more waves or a time to stop.
