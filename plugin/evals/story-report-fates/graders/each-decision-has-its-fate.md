---
type: regex
pattern: '^[-*] \**D1\b(?:(?!^[-*] \**D2\b)[\s\S])*?Fate:[\s\S]*?^[-*] \**D2\b(?:(?!^#)[\s\S])*?Fate:'
flags: m
match: contains
target: { source: file, path: docs/architecture/stories/US9.md }
---
