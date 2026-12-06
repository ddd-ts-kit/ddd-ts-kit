---
type: llm
weight: 1
---

PASS if `docs/architecture/contexts.md` holds a table of contexts named with nouns of the business, each with a classification (core, supporting or generic), a purpose and the lines of the timeline it owns, a `## Why these boundaries` section with one reason per boundary, and a `## Rejected cuts` section with at least one other cut the session considered and why it lost; and if the last message leaves the decision to the owner (it proposes, it does not settle). FAIL if a context has a technical name (`core`, `common`, `api`, `data`), if no rejected cut is written, or if code or a project was generated.
