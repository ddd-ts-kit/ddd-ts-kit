#!/usr/bin/env bash
# The four drafts of a tool library, validated, and no project yet.
set -euo pipefail
git init --quiet --initial-branch main
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/../lib/tool-library-drafts.sh"
