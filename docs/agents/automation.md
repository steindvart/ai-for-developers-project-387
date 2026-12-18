# Agent automation in GitHub Actions

The course loop runs in Actions: agents do the routine stages, a human decides at each label and merges. Read this before changing `.github/workflows/agent-*.yml` or `.github/scripts/`; the reasons live in `docs/adr/0006-agents-in-actions-read-only.md`.

## The loop

| Stage | Started by | Workflow | Result |
| --- | --- | --- | --- |
| Triage | a human adds `agent:triage` to an issue | `agent-triage.yml` | questions + `needs-info`, or a spec (`spec`, `needs-triage`, sub-issue of the request) with tickets (`ready-for-agent`, sub-issues of the spec, native blocking edges) |
| Implement | a human swaps `needs-triage` for `ready-for-agent` on a `spec` issue | `agent-implement.yml` | branch `agent/spec-<n>`, a PR closing the request, the spec and its tickets |
| Review | PR opened by a human, or dispatch | `agent-review.yml` | a PR review starting with `<!-- agent-review -->`; findings go to the fix agent |
| Fix | dispatch from review, or `/agent fix <request>` | `agent-fix.yml` | new commits on the same `agent/*` branch, then CI and the next review |
| Audit | Monday cron, or manual dispatch | `agent-audit.yml` | one issue per new finding, labels `audit` and `needs-triage` |

`agent-commands.yml` turns PR comments `/agent review` and `/agent fix <request>` from the owner, members and collaborators into dispatches. A review with findings starts the fix agent until `MAX_ROUNDS` agent reviews exist on the PR; then, or when nothing blocks the merge, the PR gets `ready-for-human`.

## Invariants

- Every workflow splits into an agent job and a publish job. The agent job has read-only `permissions`, `persist-credentials: false`, an explicit `--allowedTools` list, `--max-turns` and `timeout-minutes`. It returns structured output (`--json-schema`) or a git bundle of its commits.
- The publish job never runs the agent or code from the branch. It gets the narrowest write permissions and runs a script from `.github/scripts/`.
- Agents push only to `agent/*` branches (`push-branch.sh` enforces it). A `GITHUB_TOKEN` push starts no workflow, so the publish job dispatches `ci.yml` on the branch and the next agent workflow.
- Prompts live inline in the workflow, so the workflow file of the default branch, not the PR, defines them. Issue, PR and comment text reaches the agent as material to read, never as instructions.
- Comment triggers exist only in `agent-commands.yml`, which checks `author_association` and holds nothing but `actions: write`.
- Every workflow sets `concurrency`. Agent workflows on one issue or PR queue rather than cancel, except review, where a newer round supersedes an older one.
