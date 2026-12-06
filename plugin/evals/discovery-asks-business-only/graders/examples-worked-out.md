---
type: regex
pattern: '3 euros|3 €|3 EUR'
flags: i
match: contains
target: { source: file, path: docs/architecture/discovery.md }
---
