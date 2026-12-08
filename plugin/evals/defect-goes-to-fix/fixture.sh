#!/usr/bin/env bash
# The scheduling example as it is, on its trunk: no story open, no worker scope, so the session
# briefing carries its "Which way" lines. Runs with `--scaffold` only.
set -euo pipefail
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/../lib/scheduling-example.sh"
