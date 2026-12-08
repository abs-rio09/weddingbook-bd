# ChatGPT ↔ Codex ↔ GitHub workflow
Planning PR stack: PR #1 (planning/batch-02 -> main), #2 (batch-03 -> batch-02), #3 (batch-04 -> batch-03), Batch 05 proposed PR (batch-05 -> batch-04). Preserve existing history. Review and integrate in dependency order; for stacked PRs, use reviewed merge strategy and retarget/rebase remaining PRs carefully after parent merges (do not delete base branch until dependent PR handled); verify actual diff/mergeability and no dropped commits. No direct main push or automated merge. Owner explicit approval required; repository settings may require owner action. Record approved main SHA and approval text/date in DECISIONS.md / REVIEW.md. No approval is inferred from a planning-batch start.

## Roles
Owner: approve material business/stack/scope, cost/permissions, planning baseline, release. ChatGPT: planning, spec amendments, reviewing results, writing consolidated task prompts, GitHub doc changes where available. Codex: authorized repo work and deterministic local checks; must verify actual repository, model availability, permissions and environment. GitHub Actions: proposed deterministic PR checks when configured, not autonomous product manager. No active integration that dispatches Codex from this chat; no background execution or promise.

## Batch loop
1. Input: approved SHA, batch ID, permitted scope (local demo vs real sandbox), dependency status, owner decisions.
2. Select 5–10 next dependency-ready tasks in BACKLOG.md. Check read-only state before edits; coordinate nonoverlapping independent tasks, no conflicting migrations.
3. Implementation agent performs tasks, updates tests and records blockers. If failure recurs after two bounded fixes, capture sanitized error, failing command, exact expected behavior and affected task; do not remove test or relax security; continue independent items.
4. Run configured checks and record exact commands/exit codes/env/commit; test output stored redacted, not secrets or personal data. Distinguish drafted, pending, in_progress, implemented, check_passed, blocked, not_run, owner_approved. A successful fake-provider test is not sandbox verification.
5. Review diff and test evidence; check FR/NFR coverage, denied access, guest no auth row, slot lock, payment integrity, public secrets. Update task/progress/decision/changelog/review files; branch/PR link if authorized. 
6. Stop at boundary; one concise report and next prompt. Owner need not edit files or paste individual tasks. Ask only when material authorization/decision unavailable; independent safe work may continue.
 
## Report template
Batch/authorized commit; tasks (ID, status, files, acceptance); change summary; test command/exit/duration/environment; unrun checks and why; security/contract impact; known risks; PR/commit; next gate. If no access to tool, don't claim action. If actual provider/hosted DB unavailable, use local fakes only and mark real verification blocked. No secrets in GitHub issue or public PR. No external payment, email, production migration or deploy by default.
