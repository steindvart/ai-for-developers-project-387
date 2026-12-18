#!/usr/bin/env bash
# Files one issue per new audit finding. The agent already skipped findings with
# an existing issue; this script checks each finding's key once more, so a
# repeated scheduled run never files a duplicate.
# Env: RESULT (the agent's structured output), GH_TOKEN with issues: write.
set -euo pipefail

count=$(jq '.findings | length' <<<"$RESULT")
for ((i = 0; i < count; i++)); do
  finding=$(jq ".findings[$i]" <<<"$RESULT")
  key=$(jq -r .key <<<"$finding")
  existing=$(gh issue list --state all --label audit --search "\"$key\" in:body" --json number --jq '.[0].number // empty')
  if [[ -n $existing ]]; then
    echo "Skip $key: already filed as #$existing"
    continue
  fi
  {
    jq -r .body <<<"$finding"
    printf '\n\nКлюч находки: %s\n' "\`$key\`"
  } | gh issue create --title "$(jq -r .title <<<"$finding")" --label audit --label needs-triage --body-file -
done
