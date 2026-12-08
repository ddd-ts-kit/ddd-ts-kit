#!/usr/bin/env bash
# The scheduling example as it is: the Reminder aggregate of notification has a method `isDue`,
# read by its handler and its specs. Runs with `--scaffold` only.
set -euo pipefail
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/../lib/scheduling-example.sh"
if ! grep -q 'isDue(asOf: Date): boolean' src/contexts/notification/domain/aggregates/reminder.aggregate.ts; then
  echo "The Reminder aggregate no longer has isDue(asOf): update plugin/evals/rename-takes-no-story" >&2
  exit 1
fi
