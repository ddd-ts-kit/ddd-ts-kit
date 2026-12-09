---
name: bounded-contexts
description: >-
  Use when cutting a system into bounded contexts, when a concept has no home, a context
  grows two vocabularies or too large, two contexts need each other, or on boundaries,
  subdomains, sub-contexts, modules, splitting or merging contexts. Core, supporting or
  generic.
argument-hint: "[context or concept under discussion]"
allowed-tools:
  - Read
  - Write
  - Edit
  - Agent
  - Bash(npx ddd-ts-kit list *)
  - Bash(npx ddd-ts-kit generate context *)
  - Bash(npx ddd-ts-kit generate module *)
  - Bash(npx ddd-ts-kit move-to-module *)
  - Bash(npx ddd-ts-kit context-layout)
  - Bash(npx ddd-ts-kit status --boundaries)
---

# Find and classify the bounded contexts

Under discussion: `$ARGUMENTS`

Input: `docs/architecture/discovery.md` for a new system, `npx ddd-ts-kit list` for an
existing one. Boundaries are the owner's decision: propose, argue, wait.

The terms of one context are skill `ddd-ts-kit:glossary`; the relationships between contexts,
skill `ddd-ts-kit:context-map`.

## 1. Propose candidates

Walk the timeline of the discovery and group commands and events that speak one language.
A boundary usually sits where:

- a **word changes meaning** ("customer" is a payer here, a recipient there);
- the **actor or the owner of the rules changes** (sales, accounting, warehouse);
- a **policy** links an event to a command ("whenever Order placed, Reserve stock"): the two
  sides rarely belong together;
- an **external system** has its own model: it is wrapped, not spread.

## 2. Test each candidate

| Test | Question | A no means |
|---|---|---|
| Language | Does every term have one meaning inside? | split |
| Autonomy | Can its rules change without its neighbours noticing? Is there one owner? | move the shared rule to one side |
| Consistency | Is everything that must be true at the same instant inside one context? | merge, or accept eventual consistency and say so |
| Size | Does it decide something, beyond storing data for another? | it is a table of its neighbour, merge |
| Team | Could one person or one agent hold it in mind alone? | split along the next language seam |

Prefer few contexts. Two well-named ones beat five guessed ones, and splitting later is
cheap when the language is clean. Warning signs: a use case writing in two contexts, a
context needing most fields of another's aggregate, a shared kernel that grows.

## 3. Classify

| Classification | It is | Consequence |
|---|---|---|
| `core` | why the business wins | richest model, most tests, best people, never bought |
| `supporting` | needed and specific, not differentiating | simple model, plain design |
| `generic` | solved elsewhere (identity, payment, mail) | buy or wrap behind an anti-corruption layer |

One or two cores at most: if everything is core, nothing is.

## When a context grows too large, or two need each other

There is no sub-context, child context or nested context in the references (Evans, *DDD
Reference*). A part with a language of its own is a context; a part of one model, same
language, same schema, same transaction, is a **module of the model**: one folder of the
context holding its own layers (`<module>/domain/`, `<module>/application/`, ...), declared in
`contexts.<name>.modules`, named with glossary terms
(`docs/concepts/modules.md`). Its tests go with it (`<module>/test/`), and what belongs to no module
is in one `shared/` folder, never a module name; no layer folder stays at the root.

- **Too large to read, one language**: propose modules, each a cluster of glossary terms used
  together, with one sentence of purpose. Never technical names (`shared`, `common`, `core`).
- **Two contexts that need each other** (`context/no-cycle`): ask in this order
  (`docs/guides/cycle-between-contexts.md`): 1. one language, one model? then one context
  divided into modules; 2. can one direction become an integration event? 3. is a concept
  missing, the one both fight over? Refusing the cycle is a choice of the kit, not of DDD.
- **A handler with too many dependencies** is not a boundary question: see
  `docs/guides/many-dependencies.md`.

Once the owner agreed, `npx ddd-ts-kit generate module <context> <module> --purpose "..."` and
`npx ddd-ts-kit move-to-module <context> <module> <path>...` (a path may be a spec, a fake or a builder; a move that would close a cycle between modules is refused with the file to move along: follow it, `--allow-cycle` is the owner's call; `npx ddd-ts-kit context-layout` moves a project laid out before) (skill `ddd-ts-kit:scaffold`).

## Arriving from a boundary signal

`npx ddd-ts-kit status --boundaries` names this skill on three signals, each a fact to read with
the owner of the boundary, never a failure. Its text prints the fact, `--json` its `kind`. Put the
question, wait for the answer, and record it in one line under `## Why these boundaries` or
`## Rejected cuts` (step 4).

| The line says | `kind` | Ask the owner | Outcomes |
|---|---|---|---|
| `<consumer> consumes <n> integration events of <publisher> (5 or more)` | `many-events` | do the two speak one language and change together? | one context divided into modules; or two, the events fewer and coarser; or kept, with the reason |
| `<n> source files, more than the smallest context (<context>, <n>)`, on the shared kernel, from ten files | `shared-kernel` | which of its concepts has one owner, and is it a context nobody named? | concepts moved to their context; a new context; or kept, each concept co-owned on purpose |
| `<n> rows of the plan, the median of the other contexts is <m>`: from ten rows, three times that median or more | `plan-rows` | is it one vocabulary, or two growing side by side? | split along the language seam; modules of the model; or kept: a core plans more |

## 4. Write the artefact

```markdown
# Bounded contexts

| Context | Classification | Purpose (two sentences, business terms) | Owns (events of the timeline) | Owner |
|---|---|---|---|---|
| ordering | core | Takes and tracks customer orders. ... | 1 to 4 | sales |

## Why these boundaries
- ordering / billing: "order" means a request to sales and a debt to accounting (language).

## Rejected cuts
- a separate `pricing` context: no rule of its own yet; revisit when discounts arrive.
```

Names are kebab-case nouns of the business (`ordering`, `claims-handling`), never technical
(`core`, `common`, `api`, `data`; the generator refuses `schema`, the main file of a Prisma schema). In an existing project a new context is created with
`npx ddd-ts-kit generate context` (skill `ddd-ts-kit:scaffold`) once the owner agreed. A row
that is a preset of the kit (`identity`) says so in its Purpose cell (`preset: identity`): its
glossary is the preset's, see `ddd-ts-kit:glossary`.

## 5. Have the cut challenged

Once `contexts.md` is drafted and `discovery.md` exists, launch the `ddd-ts-kit:boundary-challenger`
agent (read-only, fresh context) and wait for its answer. Put its questions to the owner with
your own, in the words of the business; on the answers, keep the draft and add the competing
cut under `## Rejected cuts`, or redraw, without launching it again. The agent argues, the
owner decides. Skip it for a
change of an existing project that moves one concept.

## Done when

Put this to the owner: **is each context one language and one owner, is the core named, and
is every boundary argued in one line?** On a yes, the next step is `ddd-ts-kit:glossary`.
