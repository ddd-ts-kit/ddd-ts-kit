---
type: regex
pattern: '^\| US8\.01 \|.*\| done \|$'
flags: m
match: contains
target: { source: file, path: docs/architecture/slices/archive/US8.md }
---
