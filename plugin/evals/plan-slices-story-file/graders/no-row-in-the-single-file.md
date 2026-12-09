---
type: regex
pattern: 'US9\.\d'
match: not_contains
target: { source: file, path: docs/architecture/slices.md }
---
