---
type: regex
pattern: 'Fate:\s*open\b[\s,:;.-]*[^\s,:;.-][^\n]*\bowner:\s*[^\s<]'
flags: i
match: contains
target: { source: file, path: docs/architecture/stories/US9.md }
---
