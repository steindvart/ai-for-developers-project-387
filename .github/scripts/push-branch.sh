#!/usr/bin/env bash
# Pushes the commits an agent job bundled to $BRANCH and starts CI on it.
# GITHUB_TOKEN pushes start no workflows, so CI is dispatched explicitly.
# Env: BRANCH (must start with agent/), BUNDLE (path), GH_TOKEN with actions: write.
set -euo pipefail

case "$BRANCH" in
agent/*) ;;
*)
  echo "::error::Agents push only to agent/* branches, got $BRANCH"
  exit 1
  ;;
esac

git fetch --quiet "$BUNDLE" "$BRANCH:refs/remotes/bundle/$BRANCH"
git push origin "refs/remotes/bundle/$BRANCH:refs/heads/$BRANCH"
gh workflow run ci.yml --ref "$BRANCH"
