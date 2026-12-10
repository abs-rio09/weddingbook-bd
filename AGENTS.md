# Agent instructions

**Current owner policy (2026-12-11): zero additional cost, local Codex CLI only.** [Local workflow](docs/dev/AGENT_SETUP.md) supersedes prior hosted-agent, batch-gating and automatic merge instructions. Never request paid API access, purchase credits, add paid services, or enable the hosted agent. B06–B08 local implementation and one PR per task are authorized; the owner reviews and merges. GitHub is the source of truth.

Read [product context](docs/PRODUCT.md), [decisions](docs/DECISIONS.md), [PRD](docs/PRD.md), [SRS](docs/SRS.md), [backlog](docs/dev/BACKLOG.md) and relevant contracts. API v0.4 amendments and OpenAPI supersede older contracts. Verify current main and approved design ancestry (4f85f958f81e869b89f6ffc79c3070a544fc7724). Use Next.js 16, TypeScript, Node 24, Tailwind and Supabase; no separate Python/FastAPI backend. Python remains available for deterministic repository scripts.

## Execution
- Follow [local workflow](docs/dev/AGENT_SETUP.md). One dependency-ready issue, one branch, one PR, then stop. Honor another agent's claim. Never write directly to main, force-push or merge.
- Pin exact compatible versions; commit the npm lockfile. Run npm ci, lint, typecheck, test, build and applicable DB/E2E/contract checks. CI is the verifier; report blocked/unrun checks truthfully. Repair bounded failures without weakening checks.
- Owner review is mandatory for auth/RLS/security policy, deleting data, scope changes and production actions. Paid services and live payments are prohibited. Free Supabase only; local fixtures and captured email. Vercel Hobby only for eligible personal/noncommercial previews; SSLCommerz sandbox only, actual external testing separately gated by free availability and owner consent.
- No real personal data, credentials or provider secrets in the public repository. Use secure local configuration and placeholders.

## Invariants
Account-free guest checkout with booking-scoped verification; never create an auth account for a guest. Individual worker accounts and own jobs/calendar. Trusted admin, one sufficient, no hard cap or public admin signup. Standalone named worker/service/date booking, no compulsory package, exclusive worker/date slot, independently validated payment before confirmation, no late slot takeover or fake refund. No inventory/shipping/team checkout without approval. Preserve negative tests for role escalation, guest isolation, races and late/duplicate payments.

## Repository presentation
Short public README: purpose, features/usage, stack, verified installation/setup/run commands, relevant docs links. No duplicated planning, AI logs or task history. Maintain compact progress and actual verification evidence. Historical planning approvals are preserved.
