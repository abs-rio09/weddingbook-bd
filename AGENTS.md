# Agent instructions

## Current owner policy — supersedes older execution permissions
Zero budget: local ChatGPT-signed-in Codex only; no paid APIs, extra credits or AGENT_ENABLED=true. Next.js 16 + TypeScript + Supabase free is final; no FastAPI. One unclaimed issue, one small feat/B0X-YY branch/PR; owner-only merge. Check labels/comments/open PRs first, claim with agent:in-progress and a dated comment, release when stopped. Never edit another agent's branch. DB-independent Batch 06 slices may proceed while #43 awaits owner review; do not claim parent completion. See [local workflow](docs/dev/AGENT_SETUP.md).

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

## Owner-directed MVP automation (2026-12-11)
The owner has authorized local/fake-only B06–B08 implementation, routine task PR publication and verified squash integration, superseding earlier batch-by-batch/local-only publication gates. The approval list remains binding: paid services, production deployment, live payment keys, auth/RLS/security policy changes, deleting data and changing product scope require explicit owner approval. Real sandbox/hosted preview B08-07 remains blocked until separately approved; never fake that acceptance. The GitHub-hosted queue uses the canonical issue manifest, one task/branch/PR, fresh refs, actual CI, conservative approval gates and separate credentials; other agents must honor claims. Never expose credentials, execute proposed code in a privileged publisher, change automation without review, or force-push. Daily reporting goes to Issue #36. See [runner setup](docs/dev/AGENT_SETUP.md). Historical approval and handoff records retain their original scope/date; this later owner authorization governs routine local work only.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
