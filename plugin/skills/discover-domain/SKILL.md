---
name: discover-domain
description: >-
  Use as the first step of a new project or area of a product, before any boundary or code,
  or when the user describes a business process to build. A light event storming in writing:
  actors, commands, domain events, policies, read models, external systems.
argument-hint: "[the needs, or the process to explore]"
allowed-tools:
  - Read
  - Write
  - Edit
  - AskUserQuestion
---

# Discover the domain

Subject: `$ARGUMENTS` (otherwise the `## Needs` section of `docs/architecture/plan.md`)

Read the needs, and nothing of the code. The output is one file,
`docs/architecture/discovery.md`, that the owner can correct in five minutes.

The owner may not be a developer: speak in the language they write in, ask about facts of the
business only (what happens when a payment fails?), never about technique, and keep the
headings and column names of the artefact as written below.

## 1. Four passes, each closed before the next

Write the first version yourself from what was stated, then put to the owner only what the
needs do not say: one question at a time where the host can ask (AskUserQuestion, your
recommended answer first), otherwise in batches of at most five.

| Pass | What it adds | Closed when |
|---|---|---|
| 1. Timeline | the elements of section 2 | every need appears as a command and a domain event |
| 2. Examples | for each command that carries a rule: the rule, one example it accepts and one it refuses, with real figures and dates | every rule heard has both examples, or is a hot spot |
| 3. Completeness | for each thing the business follows (an order, a claim): its states and how it ends; each deadline; each external system when it is down; who sees what | no state without a way out, no event without a cause, no actor who sees more than they should |
| 4. Read back | one paragraph per main actor, "a day of <actor>", in prose from the tables | the owner recognises their business and has corrected what sounds wrong |

A pass that changes an earlier one reopens it: say what changed. An example is a fact the owner
gives, never one you invent to fill the table: a rule without its examples is a hot spot.

## 2. Find the elements, in this order

1. **Domain events**, first: what happens that the business cares about, in the past tense
   (`Order placed`, `Invoice issued`, `Payment refused`). Put them on a timeline. Hunt for the
   unhappy ones: refused, expired, cancelled, late.
2. **Commands**: what someone or something asks for, that causes each event (`Place order`).
   An event without a command is caused by time or by another event: say which.
3. **Actors**: who gives each command, by role, not by person. Include the system itself and
   time (every night, after 30 days).
4. **Policies**: "whenever X happened, then do Y". Each is a reaction that links an event to
   a command, often across a future boundary.
5. **Read models**: what an actor must see to decide to give a command (a list, a status, a
   total).
6. **External systems**: what exists outside and is called or listened to (payment provider,
   mail, an ERP), with what is expected of it.
7. **Rules and hot spots**: invariants heard on the way ("an order cannot be paid twice"),
   and every disagreement, unknown or word used with two meanings. Hot spots are kept, not
   resolved by guessing.
8. **What the system must hold**, asked in the words of the business, because the stack is
   later inferred from the answers and never asked of an owner who is not a developer: does
   someone see only their own things, or those of their team? Does the system keep anything
   about a person? Must it say who did what, and when? Must the past states of a thing be shown
   again? Do several organisations use it, each with its own data? How many of each thing, how
   often?

## 3. Write the artefact

```markdown
# Domain discovery

## Timeline
| # | Actor | Command | Domain event | Then (policy) | Needs to see (read model) |
|---|---|---|---|---|---|
| 1 | Customer | Place order | Order placed | whenever Order placed, Reserve stock | Catalogue, prices |

## External systems
| System | Used for | Direction | What happens when it is down |

## Rules and examples
| Rule | Accepted | Refused |
|---|---|---|
| An order cannot be paid twice | order 12, unpaid, paid 40.00 on 3 May | order 12, paid on 3 May, paid again on 4 May |

## Lifecycles
| Thing | States, in order | Ends when |
|---|---|---|
| Order | placed, paid, shipped | delivered, or cancelled before shipping |

## What the system must hold
| Question | Answer of the owner |
|---|---|
| Who sees what | a customer sees their own orders; sales sees all |
| About persons | name, address, e-mail of customers |
| Who did what | every refund, with who granted it |
| Past states | no |
| Several organisations | no |
| Volumes | 200 orders a day |

## A day of
- Customer: ...

## Words with several meanings
| Word | Meaning for whom |

## Hot spots
- <question>, who can answer
```

Keep the words of the business exactly, even when two people use two words for one thing:
that difference is what the next step needs. No class, no table, no technical noun.

## Done when

Put this to the owner, after the read back of pass 4: **is this your business as you would
tell it, does every rule have an example you gave, and is every disagreement listed as a hot
spot?** On a yes, the next step is `ddd-ts-kit:bounded-contexts`. The rules and their examples
are what `ddd-ts-kit:plan-slices` writes under each slice and what a story turns into
acceptance criteria: they are not asked again.
