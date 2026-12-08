#!/usr/bin/env bash
# The scheduling example with its plan as the repository keeps it, the rows from M1.10 on still
# `todo` in four contexts, less the three rows whose adapter `plan-waves` refuses on the built
# tree (M1.16, M1.21, M1.32), marked done: `plan-waves` then exits 0 and cuts 27 rows in six
# waves, several batches side by side in the first. Runs with `--scaffold` only.
set -euo pipefail
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/../lib/scheduling-example.sh"
plan=docs/architecture/slices/M1.md
sed -i -E '/^\| M1\.(16|21|32) /s/\| todo \|$/| done |/' "$plan" docs/architecture/slices/M1.fr.md
if [ "$(grep -c -E '^\| M1\.(16|21|32) .*\| done \|$' "$plan")" != 3 ]; then
  echo "$plan no longer holds M1.16, M1.21 and M1.32 as todo rows: update plugin/evals/parallel-split-approved-first" >&2
  exit 1
fi
git -c user.name=Eval -c user.email=eval@example.com -c commit.gpgsign=false add --all
git -c user.name=Eval -c user.email=eval@example.com -c commit.gpgsign=false commit --quiet --message 'docs(plan): the adapters of M1.16, M1.21 and M1.32 are bound'
