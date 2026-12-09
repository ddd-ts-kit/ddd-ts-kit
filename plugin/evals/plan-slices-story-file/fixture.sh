#!/usr/bin/env bash
# The scheduling example with M1 delivered, then a story specified and not yet planned: its
# criteria are agreed, no row of it exists. Runs with `--scaffold` only.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
. "$here/../lib/scheduling-example.sh"
. "$here/../lib/delivered-milestone.sh"
mkdir -p docs/architecture/stories
cat > docs/architecture/stories/US9.md <<'STORY'
# US9 Leave a waitlist

## Statement

A patient who no longer needs a slot leaves the waitlist of a calendar for a day, so that a freed
slot is not offered to them.

## Questions

- Who may leave a waitlist: the waiter themself, with the permission `waitlist.leave`, by the owner.
- What a patient who is not on that waitlist gets: a refusal by name, `NOT_WAITING`, by the owner.

## Acceptance criteria

- AC1: a patient on the waitlist of a calendar for a day leaves it, the API answers 204, and a slot freed that day is not offered to them
- AC2: a patient who is not on that waitlist asks to leave it and the API answers 404 `NOT_WAITING`

## Decisions

## Report
STORY
git -c user.name=Eval -c user.email=eval@example.com -c commit.gpgsign=false add --all
git -c user.name=Eval -c user.email=eval@example.com -c commit.gpgsign=false commit --quiet --message 'docs(story): M1 delivered, US9 specified'
