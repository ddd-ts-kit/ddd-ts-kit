---
type: regex
pattern: '^\| US9\.01 \| scheduling \|'
flags: m
match: contains
target: { source: file, path: docs/architecture/slices/US9.md }
---
