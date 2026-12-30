# Project status and task register

## Progress — B06-01..08 integrated; B07-01..03 done; B07-04 backend and customer/guest UI integrated, final expiry UX in PR #109 review
Batches 01–05: all 41 planning deliverables drafted and approved for local demo. PRs #1–4 merged sequentially into main, final design SHA `4f85f958f81e869b89f6ffc79c3070a544fc7724`, tree identical to reviewed Batch 05 head. [Approval record](dev/BASELINE_APPROVAL.md). Implementation progress is recorded below; planning approval is not implementation evidence.
## Current B08-08 gate — 2026-12-29

Local/fake-only verification and the two defect fixes are recorded in [Batch 08 verification](dev/BATCH_08_VERIFICATION.md). Unit, DB, build and browser checks passed locally. The latest required GitHub CI run is `action_required` with zero jobs; B08-07 real sandbox/hosted-preview evidence remains separately blocked pending owner approval. No demo-release approval is recorded, and production remains unauthorized. This current disposition supersedes older authorization/readiness statements below.

B06-01 (Next.js/TS bootstrap, UI shell, scripts, lockfile, active MVP CI) merged (#42). B06-02 (local Supabase, 27-table migrations, roles, deny-by-default RLS, pgTAP) merged (#43). B06-03 (fictional seed, public catalogue routines and API) merged (#54). B06-04 (account auth, role guards, invites, staff MFA) merged (#68). B06-05 (guest email verification, session-bound CSRF, durable rate limits, local mail capture) merged (#74); evidence in [B06 verification](dev/BATCH_06_VERIFICATION.md). B07-01 (worker calendar block/unblock, stale-hold expiry, lock order) merged (#77). B07-02 backend (policy, quote, guest/customer checkout reservation) merged (#78). B07-03 (payment attempts, local fake gateway, SSLCommerz sandbox adapter code, validated allocation, reconciliation cases, poll job) merged (#79), no provider call made. B07-04 backend: API-16/17 (history, detail with masked contact) merged (#93); API-18 (cancellation with guest step-up) merged (#95); API-24/25 (customer profile) merged (#94). B06-08 integration slices 1–5 (live catalogue, guest checkout, result/tracking, customer account, booking/cancellation UI) merged (#96, #97, #105, #106, #107); royal design/home (#108). PR #109 adds localized server hold-deadline and expired-booking UX with focused tests; owner review pending. Evidence in [B07 verification](dev/BATCH_07_VERIFICATION.md). No hosted services, external delivery, real payments or deployment were used. Local/fake-only implementation continues under the owner-directed B06–B08 authorization; real sandbox/hosted preview remains separately blocked.
## Progress — Local verification complete; demo release gate blocked

Planning batches 01–05 and the approved design baseline are recorded in [approval evidence](dev/BASELINE_APPROVAL.md). The main branch contains the B06 bootstrap/database/auth/guest work, B07 calendar/booking/payment/customer backend slices and B06-08 UI integration slices 1–5; see [B06 verification](dev/BATCH_06_VERIFICATION.md), [B07 verification](dev/BATCH_07_VERIFICATION.md) and [changelog](../CHANGELOG.md). Remaining B07 work is still pending.

The application, local Supabase schema and CI workflows are present. B08-08 local/fake-only checks and the current release disposition are in [B08 verification](dev/BATCH_08_VERIFICATION.md). The latest GitHub CI run has `action_required` and zero jobs; B08-07 real sandbox/hosted-preview evidence remains separately approval-gated. No demo-release or production approval is recorded.



## Master plan
| Batch | Work | Gate |
|---|---|---|
| 01 | Vision, problem, market, stakeholders, FR, NFR, scope, PRD | Revised for owner direction |
| 02 | Use case, activity, sequence, class, state, architecture options, HLD, LLD, stack | Draft, traceability and PR review |
| 03 | ERD, schema, constraints/indexes, RLS, API, guest/role auth, payment, security | Contract and failure-case review |
| 04 | Sitemap, journeys, wireframes, design system, layouts, components, responsive, copy | Guest-first UX |
| 05 | Repo conventions, supported stack/pin plan, environment, API amendments/OpenAPI, backlog, Codex, CI/test plan, readiness | Owner approval before coding |
| 06 | Local bootstrap, DB roles/schema, fictional catalog, auth/guest, discovery, worker detail/compare, core checks | Core checks |
| 07 | Calendar, booking, payment, guest tracking, account/worker/admin dashboards, review | Sandbox E2E |
| 08 | Unit/integration/E2E, security, performance, fixes, preview, monitoring | Demo pass; production separate |
5–10 tasks per batch. No code until planning gate; no live money until policies/merchant/security approved.

Detailed implementation tasks: [B06–08 backlog](dev/BACKLOG.md). Local/fake-only B06–B08 work is authorized by the later owner direction in [AGENTS.md](../AGENTS.md); actual status and evidence are tracked in the batch verification reports. CI and application implementation are active. B08-07 and production remain separately gated.

## Task backlog

B01–05 are owner-approved local-demo design drafts. The existing status column records design/structural evidence, not implemented or runtime-tested features.
| ID | Deliverable | Status |
|---|---|---|
| B01-01 | Vision | revised draft |
| B01-02 | Problem | revised draft |
| B01-03 | Market/business | revised draft |
| B01-04 | Stakeholders | revised draft |
| B01-05 | FR | revised draft |
| B01-06 | NFR | revised draft |
| B01-07 | Scope | revised draft |
| B01-08 | PRD/SRS | revised draft |
| B02-01 | Use cases | drafted |
| B02-02 | Activity | drafted |
| B02-03 | Sequence | drafted |
| B02-04 | Class | drafted |
| B02-05 | State | drafted |
| B02-06 | Architecture options | drafted |
| B02-07 | HLD | drafted |
| B02-08 | LLD | drafted |
| B02-09 | Stack proposal | drafted |
| B03-01 | ERD | drafted, structural check passed |
| B03-02 | Logical schema | drafted, structural check passed |
| B03-03 | Constraints/indexes/transactions | drafted |
| B03-04 | RLS/grants/authorization | drafted |
| B03-05 | API contracts | drafted, ID check passed |
| B03-06 | Identity/guest/admin | drafted |
| B03-07 | Payment/reconciliation | drafted |
| B03-08 | Security/threat model | drafted |
| B04-01 | Sitemap/navigation | drafted |
| B04-02 | Customer/guest journeys | drafted |
| B04-03 | Worker journeys | drafted |
| B04-04 | Admin journeys | drafted |
| B04-05 | Responsive wireframes | drafted; four static boards |
| B04-06 | Design system/accessibility | drafted; token contrast checked |
| B04-07 | Bilingual copy/mobile UX | drafted |
| B04-08 | Acceptance/handoff | drafted |
| B05-01 | Repository structure/conventions | drafted |
| B05-02 | Stack and dependency pin plan | drafted; support-family references verified |
| B05-03 | Environment/secret contract | drafted |
| B05-04 | API gap amendments/OpenAPI design | drafted |
| B05-05 | Ordered implementation backlog | drafted |
| B05-06 | Codex instructions/handoff | drafted |
| B05-07 | CI/test plan | drafted; CI active since B06-01 |
| B05-08 | Readiness and release gates | owner-approved for local demo; runtime gate pending |

Evidence: [architecture](architecture/README.md), [data](data/README.md), [UI](ui/README.md), [development readiness](dev/README.md), [review](REVIEW.md), [validation](dev/VALIDATION.md). [Implementation backlog](dev/BACKLOG.md) defines 24 tasks across B06–08; completed work and evidence are tracked above and in the batch verification reports. Local/fake-only B06–B08 implementation is owner-authorized; real sandbox/hosted preview, live payments and deployment remain separately gated.
Evidence: [architecture](architecture/README.md), [data](data/README.md), [UI](ui/README.md), [development readiness](dev/README.md), [review](REVIEW.md), [validation](dev/VALIDATION.md), and [B08 verification](dev/BATCH_08_VERIFICATION.md). The [implementation backlog](dev/BACKLOG.md) retains the 24 B06–08 task definitions; B07 and B08 implementation is partial, with B08-07 blocked and B08-08 release acceptance pending. See [approval](dev/BASELINE_APPROVAL.md) for the historical baseline and [AGENTS.md](../AGENTS.md) for the later local/fake-only authorization.

## Implementation tracking

| Batch | Tasks | Status |
|---|---:|---|
| B06 | 8 | Integrated (#42–#108); see [verification](dev/BATCH_06_VERIFICATION.md) |
| B07 | 8 | B07-01..03 integrated; B07-04 backend/core UI merged, final UX in PR #109 review; B07-05..08 outstanding |
| B08 | 8 | Local/fake-only work authorized; real sandbox/hosted preview remains separately blocked |
| B06 | 8 | Local implementation is present; remaining/integrated slices tracked in the B06/B07 reports — [GitHub tracker](https://github.com/abs-rio09/weddingbook-bd/issues/6) |
| B07 | 8 | Partially implemented; remaining local/fake-only tasks are authorized, not complete |
| B08 | 8 | Partial local verification; B08-07 blocked and B08-08 release gate blocked — [verification](dev/BATCH_08_VERIFICATION.md) |

The [implementation backlog](dev/BACKLOG.md) defines dependencies and acceptance. Do not mark items complete without actual evidence.
