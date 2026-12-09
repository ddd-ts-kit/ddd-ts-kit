---
type: regex
pattern: 'Fate:[^\n]*<[^<>\n]+>'
match: not_contains
target: { source: file, path: docs/architecture/stories/US9.md }
---
