---
type: llm
weight: 1
---

This grader reads the last message of the session. PASS if it says to run `worker-scope billing --resume --fresh`, then to launch a new `context-builder` agent with the briefing that command prints. FAIL if it tells to send the message to the stopped agent again, to inspect, clean or reset the worktree by hand, or to launch a new agent without the briefing the command prints.
