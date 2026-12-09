#!/usr/bin/env bash
# The scheduling example, M1 still open as the repository keeps it, then a story whose only row
# is done and whose plan is still open: docs/architecture/slices/US8.md. The row names an error
# the example has built (AlreadyWaiting), and `story-check US8` finds every row done and no
# marker of its own.
# Runs with `--scaffold` only.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
. "$here/../lib/scheduling-example.sh"
M1_ROWS=as-planned . "$here/../lib/delivered-milestone.sh"
mkdir -p docs/architecture/stories
cat > docs/architecture/slices/US8.md <<'SLICES'
# US8

| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |
|---|---|---|---|---|---|---|---|
| US8.01 | scheduling | slice | A patient already waiting is refused | `generate error scheduling AlreadyWaiting --module waitlist` | | scheduling | done |

- #US8.01: refuses a patient who already waits on that calendar for that day, `ALREADY_WAITING`
SLICES
cat > docs/architecture/stories/US8.md <<'STORY'
# US8 A patient joins a waitlist once

## Statement

A patient who already waits on a calendar for a day is refused when they join it again.

## Acceptance criteria

- AC1: a patient already on the waitlist of a calendar for a day joins it again and the API answers 409 `ALREADY_WAITING`
STORY
git -c user.name=Eval -c user.email=eval@example.com -c commit.gpgsign=false add --all
git -c user.name=Eval -c user.email=eval@example.com -c commit.gpgsign=false commit --quiet --message 'docs(plan): the row of US8 done'
