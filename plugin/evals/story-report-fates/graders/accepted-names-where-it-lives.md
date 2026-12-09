---
type: regex
pattern: 'Fate:\s*accepted\b[^\n]*docs/adr/0005-leaving-a-waitlist-twice-is-refused\.md'
flags: i
match: contains
target: { source: file, path: docs/architecture/stories/US9.md }
---
