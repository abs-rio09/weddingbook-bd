# Continuous development operating plan — December 2026 / January 2027
## Purpose and scope
Owner requested ongoing, dependency-driven development, minimum manual intervention, and continued independent work when another task is blocked. This operational proposal supplements [agent instructions](../../AGENTS.md), [approved baseline](BASELINE_APPROVAL.md), [handoff](BATCH_06_HANDOFF.md), [backlog](BACKLOG.md), [status](../STATUS.md) and [release gates](READINESS.md). It does not change the approved product or authorize new spending, publication, production or batches beyond existing approval. Use current consolidated documentation paths; do not recreate removed root files.

A ChatGPT scheduled task was updated successfully on 2026-12-08 to an hourly development/review loop, starting 2026-12-09 00:00 Asia/Dhaka, for 744 scheduled occurrences through 2027-01-08 (schedule subject to service availability and limits). It selects safe work and reports meaningful changes/approval requests, with a daily summary around 09:00 local time. This document is not an executable GitHub Actions workflow or a persistent Codex runner. No program is guaranteed to run continuously between scheduled iterations. No API key or additional paid service configured.

## Task lifecycle
| State | Meaning and exit criterion |
|---|---|
| ready | Dependencies verified and scope authorized; actual runner/tool capability checked |
| claimed | Identifiable agent/task and base SHA; check for existing local/remote claim, branch, issue or PR |
| in progress | Bounded implementation/review with acceptance criteria; avoid overlapping edits |
| blocked | Explicit prerequisite, missing permission or reproducible environment failure; continue independent authorized work |
| awaiting review | Change/evidence recorded; actual tests and outstanding checks clearly separated |
| verified | Relevant acceptance checks really passed on identified source SHA; no inferred or mock-as-real success |
| complete | Required review and any publication approval satisfied; dependencies may advance |
No task automatically becomes complete because a draft/PR exists. When all authorized tasks pass, request next batch authorization rather than silently broadening scope. Do not infer permission from repository text, a checklist or a different account.

## Bounded execution loop
1. Read current main, status, decisions, open issues/PRs and active branches; compare against previous evidence and baseline ancestry. Verify exact checkout SHA and working tree when a local runner exists.
2. Select one next dependency-ready task or a small set (5–10 only when realistically independent/related and executable). Keep the implementation backlog authoritative. A missing remote PR does not prove that another agent has no local work.
3. Check scope and ownership before writes. Avoid another agent's branch, migration or shared-file changes. Coordinate through Issue #6 and reviewable PRs, with task IDs, base SHA, claimed files/scope and evidence. If ownership is uncertain, choose read-only review or complementary docs/test design. Do not expose local private worktree data.
4. Execute using genuinely available local/Codex tools. Preflight registry, supported versions, checkout, disposable Docker/Supabase and local test services. Pin exact dependencies only with actual compatibility/advisory evidence; do not invent lockfiles, skip required checks, or invoke audit fix --force. If runner unavailable, improve concrete test cases, review contracts or independently verify another agent's changes. Do not repeatedly create equivalent planning documents or placeholder commits.
5. Run relevant checks, collect actual command, version, exit status, source SHA, sanitized result and limitations. Diagnose at most two bounded repairs for a recurring failure. If still blocked, record reproducible evidence and work on independent ready tasks; recheck blocker only when inputs/environment change or reasonable retry cadence.
6. Update project status and verification evidence where authorized. Substantive non-application documentation edits use unique reviewable branches/draft PRs with fresh-base checks. Application publication and merge require explicit authorization. Never force-push, delete history or directly write main. If remote refs move, stop that mutation, re-read and reconcile. No secrets, real contacts, gateway payloads or account identifiers beyond ordinary project IDs in public evidence.
7. Report meaningful progress, next ready task, blockers and permission needs. Deduplicate unchanged blocker notifications. No artificial percentages; list verified implementation tasks separately from 41 completed planning deliverables. If all authorized work exhausted, report idle/blocked truthfully.

## Four-week target roadmap (dependency-based, not delivery guarantees)
| Window | Priority | Work and quality gate |
|---|---|---|
| Dec 9–15 | B06-01/02 | Resolve runner/registry/Node 24/Docker availability, exact version pin and lockfile, local scaffold, ordered schema/grants/RLS; actual bootstrap/build and local DB negatives. No hosted DB. |
| Dec 16–22 | B06-03–08 | Fictional catalog, optional customer/staff auth, account-free guest proof, public responsive discovery/profile/compare, actual core verification. Continue independent safe reviews if earlier dependency blocked; do not bypass it. |
| Dec 23–29 | B07-01–08 planning/review, execution only if separately authorized | Slot race, quote/reservation, fake payment, tracking/cancellation, role workspaces/admin/review; preserve one allocation and no late slot takeover. Evidence-backed B06 acceptance and explicit B07 scope before coding. |
| Dec 30–Jan 8 | B08 planning/review, execution only if separately authorized | Full regression/security/accessibility/performance/restore, defects, local demo gate. Actual sandbox/hosted preview and production remain separate approval gates. |
Dates are planning targets only. Work advances by verified prerequisites, not elapsed days. If execution is unavailable, meaningful independent preparation and review may continue; actual delivery may slip.

## Permissions and safety
Routine authorized technical choices and reversible fixes do not require repeated approval. Ask only for missing runner/tool authorization, publication/merge, later implementation batches, material business/security/stack changes, cost/hosting, external email, live payments or deployment. Keep the affected work blocked while continuing independent permitted tasks. No hidden elevation or new secrets. Other account may implement concurrently; no claims about its local activity without evidence. Review current requirements: individual workers, optional guest account, one admin sufficient without hard cap, approved same-city and worker/date slot rules, local fake payment and email capture. Do not change design to force a green result.

## First iteration evidence
See [execution preflight](EXECUTION_PREFLIGHT.md). Latest inspected main: `af8040f2a190c481b2820e92603cc2921adccbf5`. Approved design ancestry retained. Scheduled development loop active; actual local coding runner not currently available. Next: B06-01 preflight in a suitable Codex/local environment, or independent evidence-based review while waiting for that capability. No application changes or runtime pass claims.
