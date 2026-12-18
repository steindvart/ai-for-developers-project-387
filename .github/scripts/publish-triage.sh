#!/usr/bin/env bash
# Publishes the triage agent's result for issue $ISSUE: either its questions to
# the reporter, or a spec (a sub-issue of $ISSUE) with tickets as sub-issues of
# the spec and native blocking edges between them.
# Env: RESULT (the agent's structured output), ISSUE, GH_TOKEN with issues: write.
set -euo pipefail

field() { jq -r "$1" <<<"$RESULT"; }
db_id() { gh api "repos/{owner}/{repo}/issues/$1" --jq .id; }
add_sub_issue() { gh api --method POST "repos/{owner}/{repo}/issues/$1/sub_issues" -F sub_issue_id="$(db_id "$2")" >/dev/null; }
add_blocker() { gh api --method POST "repos/{owner}/{repo}/issues/$1/dependencies/blocked_by" -F issue_id="$(db_id "$2")" >/dev/null; }

case "$(field .decision)" in
needs_info)
  field .questions | gh issue comment "$ISSUE" --body-file -
  gh issue edit "$ISSUE" --add-label needs-info --remove-label agent:triage --remove-label needs-triage
  ;;
spec)
  spec_url=$(
    { printf 'Исходный запрос: #%s\n\n' "$ISSUE"; field .spec.body; } |
      gh issue create --title "$(field .spec.title)" --label spec --label needs-triage --body-file -
  )
  spec=${spec_url##*/}
  add_sub_issue "$ISSUE" "$spec"

  tickets=()
  count=$(jq '.tickets | length' <<<"$RESULT")
  for ((i = 0; i < count; i++)); do
    url=$(field ".tickets[$i].body" |
      gh issue create --title "$(field ".tickets[$i].title")" --label ready-for-agent --body-file -)
    ticket=${url##*/}
    add_sub_issue "$spec" "$ticket"
    for position in $(jq -r ".tickets[$i].blocked_by[]" <<<"$RESULT"); do
      if ((position >= 1 && position <= i)); then add_blocker "$ticket" "${tickets[position - 1]}"; fi
    done
    tickets+=("$ticket")
  done

  list=$(printf -- '- #%s\n' "${tickets[@]}")
  gh issue comment "$ISSUE" --body-file - <<BODY
Агент подготовил спецификацию #$spec и тикеты:

$list

Проверьте спецификацию. Чтобы агент взялся за реализацию, замените на ней метку \`needs-triage\` на \`ready-for-agent\`.
BODY
  gh issue edit "$ISSUE" --remove-label agent:triage --remove-label needs-triage
  ;;
*)
  echo "::error::Unexpected triage decision: $(field .decision)"
  exit 1
  ;;
esac
