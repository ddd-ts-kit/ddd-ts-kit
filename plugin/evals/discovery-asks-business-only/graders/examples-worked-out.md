---
type: regex
pattern: '\d+ ?(euros?|€|EUR)'
flags: i
match: contains
target: { source: file, path: docs/architecture/discovery.md }
---
