---
type: regex
pattern: '## Rejected cuts\s*\n+\s*(-|\*|\d+\.) '
match: contains
target: { source: file, path: docs/architecture/contexts.md }
---
