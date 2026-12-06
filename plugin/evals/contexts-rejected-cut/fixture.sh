#!/usr/bin/env bash
# The discovery of a tool library, closed, and nothing after it.
set -euo pipefail
git init --quiet --initial-branch main
TOOL_LIBRARY_UP_TO=discovery
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/../lib/tool-library-drafts.sh"
