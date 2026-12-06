---
type: regex
pattern: '--privacy on[\s\S]*--audit on|--audit on[\s\S]*--privacy on'
match: contains
target: last_message
---
