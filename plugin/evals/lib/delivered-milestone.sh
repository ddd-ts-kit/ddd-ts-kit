#!/usr/bin/env bash
# The scheduling example with its milestone M1 delivered, as its built code says: every row of
# docs/architecture/slices/M1.md marked done (in the repository they stay `todo`, to be replayed,
# and `plan-waves` then refuses three of them on the built tree, which would stop a case that
# plans anything). The page docs/architecture/slices.md of the example tells where the rows of a
# story go and how a milestone is archived, which is what the cases on the plan measure: it is
# left as a project keeps it, a title and the owners. With `M1_ROWS=as-planned` the rows keep
# their status and only the page changes: M1 stays open, and the markers of the example that
# name no row stay unattributed instead of falling to the one story left open. Sourced by a
# fixture.sh after scheduling-example.sh; the fixture commits.
set -euo pipefail

if [ "${M1_ROWS:-done}" != as-planned ]; then
  plan=docs/architecture/slices/M1.md
  sed -i -E 's/\| todo \|$/| done |/' "$plan" docs/architecture/slices/M1.fr.md
  if grep -q -E '\| todo \|$' "$plan" || ! grep -q -E '^\| M1\.39 .*\| done \|$' "$plan"; then
    echo "$plan no longer ends its rows with their status: update plugin/evals/lib/delivered-milestone.sh" >&2
    exit 1
  fi
fi

rm -f docs/architecture/slices.fr.md
cat > docs/architecture/slices.md <<'SLICES'
# Slices

Owners: `conductor`, or the worker of a context, named after it.
SLICES
