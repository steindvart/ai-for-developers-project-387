#!/usr/bin/env bash
# Opens a pull request with AGENT_GITHUB_TOKEN. A PR opened with GITHUB_TOKEN
# starts no workflows, so CI and the review agent would never see it.
# Usage: .github/scripts/open-pr.sh <gh pr create flags>, e.g. --title, --body-file.
set -euo pipefail
GH_TOKEN="$AGENT_GITHUB_TOKEN" exec gh pr create "$@"
