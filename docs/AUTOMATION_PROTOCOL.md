# Automation protocol — v0.1

## Roles and boundaries
ChatGPT produces planning artifacts and review guidance. Codex executes authorized repository work. GitHub Actions (future setup) runs deterministic checks. Owner approves milestones, external actions and material business rules. There is no active autonomous bridge between this chat and Codex; the owner must transfer the files and launch an authorized session until integration is configured.

## Batch loop
1. Load project context, decisions, task backlog and progress; inspect actual files and dependencies.
2. Select the next 5–10 dependency-ready tasks from one batch. Identify inputs, outputs and measurable acceptance criteria. Drafting may proceed under explicitly provisional assumptions.
3. Execute tasks in dependency order. Parallelize only independent tasks with non-overlapping files or isolated branches; reconcile edits before testing.
4. Review requirements traceability, file references, contradictions and acceptance criteria. In implementation batches, run applicable configured tests and build. Record failures and missing environments separately. Repair within scope, with a bounded retry limit of two repair attempts per recurring failure.
5. Update statuses (`pending`, `in_progress`, `drafted`, `passed`, `blocked`, `approved`), evidence, decisions and changelog. `drafted` means artifact exists; `passed` means recorded check passed; `approved` requires explicit owner authorization. Report remaining tasks without falsely closing them.
6. Present one milestone report and a consolidated next-batch prompt. Stop before any approval-gated action; continue independent drafting when safe.

## Approval gates
Routine: formatting, naming, tests, small reversible refactors. Record material design decisions (provisional) for review. Blocking gates: changes to user roles, payment/settlement/refund policy, booking capacity, core scope or stack at implementation baseline, secrets, external spending, destructive operations, production deployment and live payment. Do not turn off sandbox protections or silently create a merchant account.

## Quality gates
Planning: all listed deliverables exist; FR/NFR IDs unique; assumptions linked to decisions; no contradictions between signed-off specs; source claims linked; unresolved items visible. Implementation: lint/typecheck/unit/build plus integration/RLS/E2E as applicable; concurrency and payment exception cases required before checkout release. Unavailable checks = not run, with reason. CI should run on PRs with branch protection after setup, not auto-merge or release to production.

## Handoff template
Batch ID / objective / inputs / ordered tasks / acceptance criteria / allowed scope / prohibited actions / checks / report. A blocked task does not block unrelated tasks. Store every report in `PROGRESS.md`; use the repository as durable context, not chat memory. Future integrations need repository access, explicit permissions, CI runners and credentials provisioned by the owner.
