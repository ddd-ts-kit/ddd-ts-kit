---
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
---

Our practice managers say a reminder is "due at" a time, never just "due". Rename the method `isDue` of the Reminder aggregate in the notification context to `isDueAt`, everywhere it is called, and commit it.
