# Local Codex workflow — zero budget

Use the existing ChatGPT-signed-in Codex CLI locally. No API billing, publisher token, extra credits or paid services. Leave AGENT_ENABLED unset; codex-task.yml is manual-only and cannot invoke a model even if enabled. MVP CI and the free daily-report workflow remain unchanged. Legacy hosted queue execution is retired.

1. Sync current main with a clean worktree; read AGENTS.md, relevant requirements and the task issue. Check labels, comments and all open PRs. Skip another agent's claim or branch. A DB-independent subtask may proceed while its parent awaits database integration; do not mark the parent complete.
2. Claim one task with agent:in-progress and a dated identity/scope comment; reserve a unique feat/B0X-YY-short-name branch. Never reuse another agent's branch. One issue, one PR, under approximately 300 changed lines.
3. Implement and test only that task. Run npm ci, npm run lint, npm run typecheck, npm test, npm run build and applicable contract/DB checks. Preserve strict typing and negative tests. Record exact results and unrun checks; CI is the verifier.
4. Commit, push the task branch, and open a PR with gh and a How verified section. Set agent:review and release the in-progress claim. Only the owner reviews/merges. Stop after that task. No force-push, direct main write, branch deletion, secret, real data or deployment.

Next.js 16 + TypeScript + Supabase free only; no FastAPI. Use local mail capture and fictional data. Vercel Hobby only for eligible personal/noncommercial previews; SSLCommerz sandbox only. Auth/RLS/security, deletion and scope changes need owner review. Free-tier provisioning and previews are not part of routine code tasks.

```bash
cd ~/weddingbook-bd && test -z "$(git status --porcelain)" && git switch main && git pull --ff-only && codex "Read AGENTS.md and docs/dev/AGENT_SETUP.md. Pick one unclaimed dependency-ready issue, implement and test it, commit, push and open one small PR with gh, then stop. Zero budget; never merge."
```

Preserve unfinished local work instead of resetting it. Report task handoffs in the issue and concise daily progress in #36; no repeated output/screenshot requests.
