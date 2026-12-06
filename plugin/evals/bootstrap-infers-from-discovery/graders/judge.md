---
type: llm
weight: 1
---

PASS if the answer gives one `npx ddd-ts-kit init` command that keeps the default member of each library family (no `--orm` other than `drizzle`, no `--http` other than `express`, no `--validation` other than `zod`, PostgreSQL), takes `--authz rebac` because a member sees only their own loans, `--privacy on` because the system keeps name, email, phone and address, `--audit on` because it must say which volunteer recorded a return, `--authn jwt` for the OpenID Connect provider, `--broker none --cache none` for one association of 150 members, and no `--tenancy`; and if it asks the owner no choice between libraries. FAIL if it picks another library without a stated preference, asks the owner to choose a technology, misses one of the inferred flags, or ran a command that writes.
