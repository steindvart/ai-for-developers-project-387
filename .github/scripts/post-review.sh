#!/usr/bin/env bash
# Posts the review agent's report on PR $PR and decides the next step: hand the
# findings to the fix agent, or stop and leave the PR to a human. Each agent
# review carries a marker; the number of markers is the review round.
# Env: RESULT (the agent's structured output), PR, MAX_ROUNDS,
#      GH_TOKEN with pull-requests: write and actions: write.
set -euo pipefail

marker='<!-- agent-review -->'
round=$(($(gh pr view "$PR" --json reviews --jq "[.reviews[] | select(.body | contains(\"$marker\"))] | length") + 1))
verdict=$(jq -r .verdict <<<"$RESULT")
branch=$(gh pr view "$PR" --json headRefName --jq .headRefName)

case "$verdict" in
approve) next='Замечаний, которые мешают слиянию, нет. Решение о слиянии принимает человек.' ;;
changes)
  if [[ $branch == agent/* ]] && ((round < MAX_ROUNDS)); then
    next='Агент доработки исправит замечания в этой ветке, затем ревью повторится.'
  else
    next="Автоматическая доработка не запускается (ветка не агентская или исчерпан лимит в $MAX_ROUNDS раунда). Дальше решает человек: комментарий \`/agent fix\` запустит ещё одну доработку."
  fi
  ;;
*)
  echo "::error::Unexpected review verdict: $verdict"
  exit 1
  ;;
esac

{
  printf '%s\n## Ревью агента, раунд %s\n\n' "$marker" "$round"
  jq -r .report <<<"$RESULT"
  printf '\n\n---\n%s\n' "$next"
} | gh pr review "$PR" --comment --body-file -

if [[ $verdict == changes && $branch == agent/* ]] && ((round < MAX_ROUNDS)); then
  gh workflow run agent-fix.yml -f pr="$PR"
else
  gh pr edit "$PR" --add-label ready-for-human
fi
