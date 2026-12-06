#!/usr/bin/env bash
# The drafts of steps 1 to 4 of a small project, a tool library run by volunteers, in an empty
# git repository: no code, no CLI. Sourced by the fixture.sh of the cases on the strategic steps;
# `TOOL_LIBRARY_UP_TO` says how far the drafts go (discovery, contexts or map).
set -euo pipefail

up_to="${TOOL_LIBRARY_UP_TO:-map}"
mkdir -p docs/architecture

cat > docs/architecture/discovery.md <<'DISCOVERY'
# Domain discovery

A tool library run by volunteers: members borrow tools for a week.

## Timeline

| # | Actor | Command | Domain event | Then (policy) | Needs to see (read model) |
|---|---|---|---|---|---|
| 1 | Volunteer | Register member | Member registered | | Members |
| 2 | Volunteer | Record membership fee (20 euros, cash, one year) | Membership paid | | The member |
| 3 | Volunteer | Add tool (power tool or not) | Tool added | | Catalogue |
| 4 | Member | Reserve tool (already lent) | Tool reserved | | Catalogue, my reservations |
| 5 | Volunteer | Lend tool (deposit cheque of 50 euros for a power tool) | Tool lent | whenever Tool lent, remind the member the day before it is due | My loans |
| 6 | Volunteer | Extend loan (once, 7 days, if not reserved) | Loan extended | | My loans |
| 7 | Volunteer | Record return (good or damaged) | Tool returned | whenever returned late, charge 1 euro a day | Loans due today |
| 8 | Volunteer | Keep deposit (tool damaged) | Deposit kept | whenever Deposit kept, the tool goes to repair | |
| 9 | Time (each night) | Send reminders | Reminder sent | | |
| 10 | Chair | Suspend member (third late return of the year, one month) | Member suspended | | Late returns of the year |

## External systems
| System | Used for | Direction | What happens when it is down |
|---|---|---|---|
| Mail provider | reminders | out | the reminder waits, a loan is never refused |

## Rules and examples
| Rule | Accepted | Refused |
|---|---|---|
| at most 3 tools at once | Ana has 2, borrows a drill | Ana has 3, asks for a ladder |
| no loan without a current membership | paid 15 Jan 2026, borrows 3 May 2026 | paid 15 Jan 2025, asks 3 May 2026 |
| extended once, if not reserved | due 10 May, extended to 17 May | due 17 May after one extension, asks again |
| 1 euro a day late | due 10 May, back 13 May: 3 euros | due 10 May, back 10 May: nothing to pay |

## Lifecycles
| Thing | States, in order | Ends when |
|---|---|---|
| Loan | lent, extended, returned | returned |
| Tool | available, lent, in repair, retired | retired |
| Member | registered, paid, suspended, lapsed | lapsed a year after the last fee |

## What the system must hold
- A member sees only their own loans and reservations; volunteers see all; only the chair suspends.
- Name, email, phone and address of each member are kept.
- It must say which volunteer recorded a return or kept a deposit.
- One association, about 150 members, 300 tools, 40 loans a week.

## Hot spots
- Is the first late day the day after the due date? (the board)
DISCOVERY

if [ "$up_to" = discovery ]; then return 0; fi

cat > docs/architecture/contexts.md <<'CONTEXTS'
# Bounded contexts

| Context | Classification | Purpose (two sentences, business terms) | Owns (events of the timeline) | Owner |
|---|---|---|---|---|
| membership | supporting | Knows the members and their fees. It says whose membership is current. | 1, 2 | the board |
| lending | core | Lends tools, takes them back, keeps the deposits and late fees, and suspends a borrower. It knows where each tool is. | 3 to 10 | the volunteers |

## Why these boundaries
- membership / lending: "member" is a person with a fee for the board and a borrower with loans for the volunteers (language).

## Rejected cuts
- a `catalogue` context: a tool has no rule of its own apart from its loans.
CONTEXTS

if [ "$up_to" = contexts ]; then return 0; fi

cat > docs/architecture/glossary.md <<'GLOSSARY'
# Glossary

## membership
| Term | Meaning |
|---|---|
| Member | a person who paid the fee of the year |
| Membership fee | 20 euros in cash, for one year |

## lending
| Term | Meaning |
|---|---|
| Tool | one item of the catalogue, a power tool or not |
| Reservation | a member's claim on a tool already lent, one per tool |
| Loan | a tool lent to a member for 7 days |
| Return | a tool brought back, in good state or damaged |
| Reminder | a mail the day before a loan is due |
| Deposit | a cheque of 50 euros held for a power tool |
| Late fee | 1 euro per day late |
| Suspension | a month without loans, after a third late return in a year |
GLOSSARY

cat > docs/architecture/context-map.md <<'MAP'
# Context map

| Upstream | Downstream | Pattern | What crosses |
|---|---|---|---|
| membership | lending | customer-supplier | Membership paid (integration event) |
MAP
