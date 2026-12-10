# Local Codex workflow (zero budget)

Use the already signed-in Codex CLI and normal GitHub CLI login on the owner's Ubuntu PC, within the existing account allowance. No API billing, additional credits, paid services or publisher credentials. Hosted Codex is retired; leave AGENT_ENABLED unset. GitHub Actions runs deterministic public-repository CI and task/report synchronization only.

## One-session task instructions

1. Start with a clean worktree, fetch current main and verify baseline ancestry. Read AGENTS.md, the relevant requirements, scripts/agent-tasks.json and GitHub Issues #12–35. Run python3 scripts/agent_queue.py sync; select the highest-priority open agent:ready issue whose dependencies are verified done (closed, agent:done, owner-merged task PR with green MVP CI). Do not take blocked/needs-owner tasks or another agent's existing claim, branch or PR. If a prior session left your own uncommitted work, preserve it and resume that task instead of starting another.
2. Claim the task: recheck issue/PR/ref and atomically reserve branch agent/<task-ID> with gh api repos/abs-rio09/weddingbook-bd/git/refs --method POST -f ref=refs/heads/agent/<task-ID> -f sha=<current-main-SHA> (substitute actual ID and SHA; abort if the ref exists). Add agent:in-progress, remove agent:ready and comment with your identity, base SHA, scope and branch before editing. Fetch the reserved branch and check it out; no force push. Implement exactly that issue with tests. If unavailable dependencies, unsafe scope or usage limit blocks work, record a handoff on that issue and stop. Never bypass permissions or switch to paid usage.
3. Run npm ci, npm run lint, npm run typecheck, npm test, npm run build, python3 scripts/check_planning.py and relevant local DB/E2E checks. B06-01 creates the verified Node 24 project, exact npm pins and lockfile before these checks. Use fictional fixtures; do not skip or weaken tests. Update PROGRESS.md with verified counts from python3 scripts/agent_queue.py progress; do not count the unmerged task. Keep test evidence concise.
4. Commit and push the task branch. Open one PR to main with gh pr create. Include the exact marker <!-- weddingbook-agent-task:B06-01 --> (replace B06-01 with the selected ID), task issue link (Task #12, not a closing keyword), summary, actual check results and remaining blockers. Add agent:review to the issue and remove agent:in-progress; label needs-owner on issue/PR for approval-list changes. Do not close the issue or merge. Stop and return the PR link. The owner reviews/merges; GitHub Actions verifies the merged PR's head CI and advances dependent labels. Daily Report #36 is the live completion record.

## Free services
Local Supabase and free hosted project only; no upgrades or paid add-ons. Vercel Hobby is restricted to eligible personal/noncommercial use (https://vercel.com/docs/plans/hobby); if ineligible, retain local preview. SSLCommerz sandbox only if genuinely free and authorized; keep B08-07 blocked if external verification is unavailable. No production deployment or live funds. GitHub Actions checks must not use paid runner or model services.

## Start each session

```bash
cd ~/weddingbook-bd && test -z "$(git status --porcelain)" && git switch main && git pull --ff-only && codex "Read AGENTS.md and docs/dev/AGENT_SETUP.md. Execute exactly one next ready issue using the one-session task instructions, commit, push and open its PR with gh, then stop. No paid services or merge."
```

If the worktree is not clean, resume the existing task with Codex without discarding changes. No new issue or duplicate PR.
