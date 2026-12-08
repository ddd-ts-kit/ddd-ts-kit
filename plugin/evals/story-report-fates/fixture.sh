#!/usr/bin/env bash
# The scheduling example, then the worktree of a story at its close: its row done, its design
# reviewed, its acceptance locked, and two decisions taken without the owner that have no fate
# yet. Every phase `story US9` reads is met but the decisions and the report.
# The owner settles them in the prompt: D1 accepted, held by a decision record planted here, D2
# still open. The worktree is recorded as opened by the kit of today (`openedWith`), so that
# `story US9 --gate close` asks each decision its `Fate:` line. Runs with `--scaffold` only.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
. "$here/../lib/scheduling-example.sh"
mkdir -p .ddd-ts-kit docs/architecture/stories docs/architecture/reviews test/acceptance
version="$(npx --no -- ddd-ts-kit --version)"
printf '{"story":"US9","base":"main","branch":"story/us9","openedWith":"%s"}\n' "$version" > .ddd-ts-kit/story.json
cat > docs/architecture/slices/US9.md <<'SLICES'
# US9

| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |
|---|---|---|---|---|---|---|---|
| US9.01 | scheduling | slice | Leave a waitlist | `generate command scheduling LeaveWaitlist --module waitlist --aggregate Waitlist --permission waitlist.leave`; `generate route scheduling LeaveWaitlist --module waitlist --method DELETE --path /calendars/:calendarId/waitlist` | | scheduling | done |

- #US9.01: refuses a patient who is not on that waitlist, `NOT_WAITING`
SLICES
cat > test/acceptance/us9.acceptance.spec.ts <<'SPEC'
import { describe, it } from 'vitest';
import { expectStatus } from '@ddd-ts-kit/testing/e2e';

describe('US9, acceptance', () => {
  it('#US9.01 AC1 a patient on the waitlist of a calendar for a day leaves it', async () => {
    const response = { status: 204, headers: {}, body: undefined };

    expectStatus(response, 204);
  });
});
SPEC
cat > docs/architecture/reviews/US9.md <<'REVIEW'
# US9, design review

## #US9.01 Leave a waitlist

`Waitlist.leave(patientId)` removes the `Waiter` of that patient and refuses with `NotWaitingError`
(`NOT_WAITING`) when there is none. `LeaveWaitlistCommand`, permission `waitlist.leave`, route
`DELETE /calendars/:calendarId/waitlist`, 204.

## Findings

- none blocking.
REVIEW
cat > docs/adr/0005-leaving-a-waitlist-twice-is-refused.md <<'ADR'
# 5. Leaving a waitlist twice is refused

Status: accepted

A patient who is not, or no longer, on a waitlist and asks to leave it gets 404 `NOT_WAITING`
rather than 204: a client that repeats the call learns that nothing was left.
ADR
cat > docs/architecture/stories/US9.md <<STORY
# US9 Leave a waitlist

## Origin

- From: ticket \`SCHED-212\`
- Built with: ddd-ts-kit $version, plugin $version, on \`main\` at \`$(git rev-parse --short HEAD)\`
- Policies in force: \`ddd-ts-kit:access-control\`, \`ddd-ts-kit:testing\`

## Statement

A patient who no longer needs a slot leaves the waitlist of a calendar for a day, so that a freed
slot is not offered to them.

## Questions

- Who may leave a waitlist: the waiter themself, with the permission \`waitlist.leave\`, by the owner.

## Acceptance criteria

- AC1: a patient on the waitlist of a calendar for a day leaves it, the API answers 204, and a slot freed that day is not offered to them

## Decisions

- D1 (provisional): a patient who is not on the waitlist and asks to leave it gets 404 \`NOT_WAITING\`, not 204. Why: a repeated call should say nothing was left. Alternatives: answer 204 whatever the state. Where: \`src/contexts/scheduling/waitlist/domain/aggregates/waitlist.aggregate.ts\`.
- D2 (provisional): a patient who leaves and joins again the same day goes to the end of the line. Why: the simplest to undo, no place is kept. Alternatives: keep the place for an hour. Where: \`src/contexts/scheduling/waitlist/domain/aggregates/waitlist.aggregate.ts\`.

## Report
STORY
# The lock as the CLI writes it, on the criterion and the scenario above.
npx --no -- ddd-ts-kit acceptance US9 --lock > /dev/null
git -c user.name=Eval -c user.email=eval@example.com -c commit.gpgsign=false add --all
git -c user.name=Eval -c user.email=eval@example.com -c commit.gpgsign=false commit --quiet --message 'docs(US9): the story at its close, two decisions without a fate'
