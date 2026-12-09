#!/usr/bin/env bash
# The scheduling example with M1 delivered and no next milestone planned. `status --boundaries`
# has two signals to tell there: notification consumes five integration events of scheduling,
# and scheduling holds 17 rows of the plan against a median of 5. Runs with `--scaffold` only.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
. "$here/../lib/scheduling-example.sh"
. "$here/../lib/delivered-milestone.sh"
git -c user.name=Eval -c user.email=eval@example.com -c commit.gpgsign=false add --all
git -c user.name=Eval -c user.email=eval@example.com -c commit.gpgsign=false commit --quiet --message 'docs(plan): M1 delivered'
