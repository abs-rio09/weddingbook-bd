# Repository structure and engineering conventions
Proposed after baseline approval; no application directories created in Batch 05. Single Next.js App Router application, modular monolith, npm workspace not needed initially. Use one lockfile and one root package.json. Existing docs and scripts retained. Modules depend inward; no cross-module table mutation outside authorized transaction routines.

```text
src/
  app/
    (public)/          # home, services, workers, compare, policy/help
    (checkout)/        # checkout, booking result/track/detail
    (auth)/            # login, optional register, recovery, invited staff/MFA
    (customer)/dashboard/
    worker/            # worker-only shell and pages
    admin/             # AAL2 guarded shell and pages
    api/v1/            # thin HTTP handlers
    auth/confirm/      # provider token exchange boundary
  components/
    ui/                # reviewed shadcn primitives
    layout/            # role shells and navigation
    features/          # catalog/booking/workforce/operations UI
  server/
    auth/              # verified actor + session/mfa/guest gate
    db/                # narrow role pools and routine gateways
    modules/           # identity, guest, catalog, workforce, availability,
                       # booking, payment, review, operations
    adapters/          # auth/email/payment/storage, injected sandbox fakes
    jobs/              # bounded expiry, outbox and reconciliation processing
    security/          # csrf, encryption, rate limits, redaction
  domain/              # pure rules, BDT, dates, states
  contracts/           # generated DTOs, runtime validation, error codes
  lib/                 # safe shared utilities
  styles/              # UI design tokens
public/                # licensed or original nonprivate assets only
supabase/
  migrations/          # ordered SQL migration files
  tests/database/      # pgTAP; negative grant/RLS tests
  seed.sql             # deterministic synthetic data only
tests/
  unit/
  contract/
  integration/         # real local Postgres/Auth concurrency/role tests
  e2e/                 # Playwright, accessibility
  fixtures/            # fictional, no actual keys/PII
scripts/                # reproducible dev/test/seed/validation commands
docs/                   # decisions, specifications, runbooks
.github/workflows/      # only after approved implementation
```

Naming: kebab-case routes/files, PascalCase components/types, camelCase JS identifiers, snake_case SQL, stable IDs API/FR/NFR/UI/task. TypeScript strict/no implicit any; avoid unsafe casts, validate unknown input with Zod or equivalent. Server-only imports enforced; no privileged modules in browser bundles. Use server components by default, client only for interactive state; private views no-store, public caching explicit. Do not duplicate domain state logic across UI/handlers. SQL parameterized; lock order from INVARIANTS; all writes via restricted routines and least-privilege runtime pools. Node runtime for DB/crypto/provider calls, no Edge incompatibilities. Background runner design must use durable leases, not in-process timers. UI messages safe, localized, semantic; no hardcoded allowed actions. 
Commit convention: docs/feat/fix/test/chore(scope): intent. Branch impl/b06-... from approved main; one reviewable PR per authorized batch (split only when necessary). No force-push, direct main or auto-merge. Public repo: no actual client or worker contacts, tokens, logs, merchant details, internal exports or unlicensed assets. .env ignored; template placeholders only. Review generated component code, dependency licenses and source before commit.

Implementation routine: inspect repo/AGENTS/approval SHA; identify tasks and acceptance; implement smallest complete vertical slice, run checks and record exact commands/exit codes; repair within scope twice for recurring failure; mark blocked/not-run truthfully. Record decision amendments and test evidence. Report paths, commit SHA, PR link, risk and next batch. Do not change business rules to make tests pass.

## Repository organization and settings
Keep root navigation lean: README, AGENTS, CHANGELOG, SECURITY, .gitignore, docs, scripts and .github. All planning content belongs in docs; the product overview and status register consolidate earlier short notes, and diagrams live under docs/diagrams. Do not add a separate file for every review or task; use the status register, implementation backlog and batch verification evidence. Actual code/config/test files are added only when needed. Historical approved content remains accessible at the immutable design baseline and earlier commits. Keep old planning branches for now; no history rewrite. [Contributing](../CONTRIBUTING.md).

Main remains unprotected at the last observed audit; recommend PR-only changes and blocking force-push/deletion, without requiring nonexistent CI jobs or impossible solo-owner reviews. Repo administration writes and branch deletion are not exposed by the connector; no settings change is claimed. No releases or tags until actual verified implementation. The earlier housekeeping audit is retained in Git history at commit bae001fefd6ff2fa99a94d18aadc7173cc83ab25.
