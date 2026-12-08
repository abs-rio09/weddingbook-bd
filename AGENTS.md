# WeddingBook BD — Agent instructions

## Read first
Read `PROJECT_CONTEXT.md`, `MASTER_PLAN.md`, `TASKS.md`, `PROGRESS.md`, `DECISIONS.md`, `docs/AUTOMATION_PROTOCOL.md`, and `docs/SRS.md` before changing files. Read relevant specifications and `docs/PRD.md` (legacy draft; not an approval). If specifications conflict, stop only affected work and record the conflict; do not silently choose a business rule. Owner-approved decisions take precedence over proposed documents.

## Batch execution
- Work on the next authorized batch of 5–10 related tasks. Inspect actual repository state; never assume missing dependencies are installed.
- Resolve ordinary implementation details independently, record material assumptions, and complete independent tasks even if another is blocked. Follow dependencies; use small reviewable changes and avoid unrelated refactors.
- For each task, update status and evidence in `TASKS.md`; update `PROGRESS.md` and `CHANGELOG.md` at batch end. Use `DECISIONS.md` for proposed or approved changes. Never mark unrun checks as passed.
- During planning, do not scaffold application code. Begin implementation only after owner approves the planning baseline and applicable design gates. When implementation begins, add tests with each feature.
- Default checks when configured: lint, TypeScript typecheck, unit tests, database/RLS and integration tests, build, and relevant E2E. Run only commands defined by the repo; record exact command, exit status and limitations. Fix regressions within scope; after two unsuccessful repair attempts on the same failure, document it and continue independent work.
- Never expose credentials, private customer data or live payment details. Never use real payments, irreversible database changes, external messages, pushes, production deployments, or destructive commands without explicit authorization. No automated production release.
- Do not bypass approval, disable tests to get green results, or trust payment redirects as proof of capture. Enforce server-side authorization, atomic booking exclusivity, idempotent payments and test negative paths.

## Batch output
Provide task statuses, changed files, evidence and checks, blockers, risks, proposed decisions, and the next dependency-ready batch. A planning artifact marked drafted is not owner-approved. Follow the handoff in `docs/AUTOMATION_PROTOCOL.md`.
