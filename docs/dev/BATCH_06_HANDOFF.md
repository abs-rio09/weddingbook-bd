# Batch 06 — authorized local implementation handoff

Repository: `abs-rio09/weddingbook-bd`. Approved integrated design SHA: `4f85f958f81e869b89f6ffc79c3070a544fc7724`. Approval evidence: [BASELINE_APPROVAL.md](BASELINE_APPROVAL.md). Scope: B06-01–08 only. No application work has yet begun. Launch in Codex with this repository, checkout main containing approval record, confirm baseline ancestry and record exact starting SHA. Create a local implementation branch (suggested impl/b06-core-foundation); no direct main writes, force push, merge, deploy, hosted resources or external provider activation. Prepare local changes and review report; do not publish implementation changes without explicit authorization.

## Read first
[AGENTS](../../AGENTS.md), [context](../PRODUCT.md), [decisions](../DECISIONS.md), [review](../REVIEW.md), [PRD](../PRD.md), [SRS](../SRS.md), [architecture](../architecture/README.md), [data design](../data/README.md), [API amendments](../data/AMENDMENTS-v0.4.md), [OpenAPI](../data/openapi.v1.json), [UI design](../ui/README.md), [backlog](BACKLOG.md), [stack pin plan](STACK_LOCK.md), [environment](ENVIRONMENT.md), [CI/test plan](CI_TEST_PLAN.md), [master prompt](CODEX_MASTER_PROMPT.md), [readiness](READINESS.md). Earlier vendor-marketplace draft superseded. Use latest amended contracts.

## Execute these eight tasks in dependency order
| ID | Work | Gate |
|---|---|---|
| B06-01 | Verify supported exact versions, bootstrap Next.js/TS, UI shell, scripts, lockfile and minimal CI config | npm ci, lint/typecheck/unit/build, contract/design checker; no active CI run claimed unless actually executed |
| B06-02 | Local Supabase, ordered 27-table migrations, narrow roles/grants/RLS and transaction helper contracts | disposable DB reset, role/negative tests, actual local DB version and role compatibility |
| B06-03 | 30 deterministic fictional worker profiles, catalog projections | repeatable seed and approved-only safe projections |
| B06-04 | Optional account auth, invited staff fixture identity, SSR/role/MFA/recovery guards | customer and staff isolation, AAL1 admin denial, no role escalation |
| B06-05 | Guest challenge/outbox/grant, CSRF, durable rate limits, local capture | no auth.users creation, scope, replay/expiry/resend and concurrency tests |
| B06-06 | Responsive public landing, services and worker search/filter | approved design tokens, keyboard and mobile, loading/empty/error states |
| B06-07 | Worker detail/gallery, advisory date availability, offer comparison | 2–3 offers, safe media, no false booking success |
| B06-08 | Core integration, quality checks and docs | exact test evidence, blockers, readiness for B07; stop here |

Detailed acceptance/dependencies in BACKLOG.md and CI_TEST_PLAN.md. Tasks that depend on unavailable services remain blocked; continue safe independent work. Batch 07 transaction/payment/workspaces and Batch 08 release verification are not authorized now. Do not add fake success for unimplemented API operations.

## Operating instructions
- Preflight actual repository, clean/dirty worktree, baseline ancestry, Node/npm, npm registry connectivity, Docker/local Supabase, local mail capture, Codex sandbox and permission constraints. Never install or reset remote resources. Pin exact patched versions after advisory/peer check; npm ci from lockfile. Do not use npm audit fix --force or bypass dependency/security checks. If infrastructure blocks install or local DB tests, attempt bounded diagnosis, record exact failure, continue only independent work; no repeated retries or green claims.
- Preserve individual workers and guest booking without login; no account created by guest. Trusted individual staff accounts, no admin cap, no public privilege grant; strict actor/role checks. Keep 75 API design IDs and 27 table design unless reviewed amendment; no broad service-role business access. No production secrets/PII, real card data or external messages. Payment fake and mail capture only; WB_MAIL_SEND_BUDGET=0.
- For each task record status, changed files and exact commands/versions/exit codes with sanitized evidence. Run applicable lint/typecheck/contract/unit/DB/integration/build and local browser checks; report unrun/blocked separately. No fabricated passes. Max two bounded repairs per recurring failure, no weakened tests. Do not ask owner to execute routine individual commands.
- Update docs/STATUS.md, docs/DECISIONS.md, CHANGELOG.md, docs/REVIEW.md and create docs/dev/BATCH_06_VERIFICATION.md with execution evidence. Provide local branch/commit if created, modified files, completed/blocked tasks and next-step proposal. Do not start next batch or publish/merge/deploy without approval.

## Start prompt (current paths)

Act as the authorized implementation agent for WeddingBook BD. Select `abs-rio09/weddingbook-bd`, current `main`. Read `AGENTS.md`, `docs/PRODUCT.md`, `docs/STATUS.md`, `docs/REVIEW.md`, this handoff, and the linked specifications. Verify approved design ancestry and actual checkout SHA. Execute B06-01–08 in order, with the local-only scope and checks above. Update the consolidated status, decisions, review, changelog and batch verification report. Stop at Batch 06 review; no push, merge, hosted services, external email, live payment or deployment. B07/08 remain gated.
