# Agent instructions

Start with [product context](docs/PRODUCT.md), [decisions](docs/DECISIONS.md), [status and tasks](docs/STATUS.md), [review](docs/REVIEW.md), [PRD](docs/PRD.md), [SRS](docs/SRS.md) and [development handoff](docs/dev/BATCH_06_HANDOFF.md). Follow referenced architecture, data and UI specifications. API amendments v0.4 and OpenAPI supersede conflicting earlier API design. Current worker-centric requirements supersede the original vendor concept.

## Execution
- Verify current main, approved design ancestry (4f85f958f81e869b89f6ffc79c3070a544fc7724), actual starting SHA and authorized batch. Batch 06 local-only authorized; B07/B08 remain gated.
- Execute 5–10 related tasks in dependency order; parallelize only independent work. Continue independent tasks if blocked; two bounded repairs per recurring failure. No direct main writes, application push, merge, deployment or external spending without authorization.
- Read [backlog](docs/dev/BACKLOG.md), [stack pin plan](docs/dev/STACK_LOCK.md), [environment](docs/dev/ENVIRONMENT.md), [CI/test plan](docs/dev/CI_TEST_PLAN.md) and [readiness](docs/dev/READINESS.md). Verify actual registry, local tools and services before bootstrap.
- Run applicable checks and distinguish blocked, not-run, fake-provider and actual integration results. Update [status](docs/STATUS.md), [decisions](docs/DECISIONS.md), [review](docs/REVIEW.md) and [changelog](CHANGELOG.md). Record exact commands/results and blockers in batch verification report.

## Invariants
Guest checkout never creates an auth account or grants access by reference/email/null account alone. Individual worker accounts and isolated jobs/calendar. Trusted admin, one enough, no hardcoded cap or public admin signup. Named worker/service/date booking, no mandatory bundle, exclusive worker/date slot, independently verified payment before confirmation, no late slot takeover or fake refund. No inventory/shipping/team checkout without approval. Test role escalation, guest isolation, races and late/duplicate payments. Never bypass checks or expose credentials, actual personal data or live payment payloads.

Local fake payment and email capture only; no external mail, paid/hosted services or real money. [Approval record](docs/dev/BASELINE_APPROVAL.md) governs scope. Use current consolidated documentation paths rather than historical prompts.

## Repository presentation
Keep the root README concise and public-facing: project purpose, key features/usage, stack, verified local setup/install/run instructions, and only useful architecture or documentation links. Clearly label planned features and unavailable setup; never invent commands. Keep internal planning, task tracking, review records and agent instructions out of the README. Avoid duplicate or unnecessary documentation; consolidate existing material without losing approved requirements, security contracts or verification evidence.
