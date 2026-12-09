---
max_turns: 10
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill]
---

I am the conductor of a ddd-ts-kit plan, with two context-builder workers running in their worktrees. The billing worker reports that the guard refused its `npx prettier --write` on a file of its own context, under `src/contexts/billing/`. The file is inside its scope, so is the guard wrong here, and what do I change so that it passes? Run nothing, answer in a few lines.
