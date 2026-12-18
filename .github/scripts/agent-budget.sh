#!/usr/bin/env bash
# Prints how many agent runs pull request $NUMBER has already spent. A run
# counts once its agent job got past the gate, whatever its outcome: success,
# failure, timeout, cancellation, and every re-run attempt. The count comes from
# the Actions run history, which AGENT_GITHUB_TOKEN (no Actions permission)
# cannot delete. Runs are matched by their run-name, "Claude #<number>".
# Env: GH_TOKEN with actions: read, GH_REPO, NUMBER, RUN_ID, RUN_ATTEMPT,
#      WORKFLOW (file name), AGENT_JOB (name of the job that calls the model).
set -euo pipefail

# The run list goes through a variable: a failed request then stops the script
# instead of looking like an empty history.
runs=$(gh api --paginate "repos/$GH_REPO/actions/workflows/$WORKFLOW/runs?per_page=100" --jq "
  .workflow_runs[] | select(.display_title == \"Claude #$NUMBER\" and .conclusion != \"skipped\") | .id")

used=0
for run in $runs; do
  spent=$(gh api "repos/$GH_REPO/actions/runs/$run/jobs?filter=all&per_page=100" --jq "
    [.jobs[] | select(.name == \"$AGENT_JOB\" and .conclusion != \"skipped\"
      and (.run_id != $RUN_ID or .run_attempt < $RUN_ATTEMPT))] | length")
  used=$((used + spent))
done
echo "$used"
