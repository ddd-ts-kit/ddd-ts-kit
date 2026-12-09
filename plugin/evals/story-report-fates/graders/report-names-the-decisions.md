---
type: regex
pattern: '^## Report\s*\n[\s\S]*\bD1\b[\s\S]*\bD2\b'
flags: m
match: contains
target: { source: file, path: docs/architecture/stories/US9.md }
---
