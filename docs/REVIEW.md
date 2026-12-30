# WeddingBook BD — Consolidated owner review (Batch 01–05)
**Baseline status as of 2026-12-08: owner-approved local-demo design; planning PRs #1–4 merged; application implementation not started.** Approved integrated design SHA: 4f85f958f81e869b89f6ffc79c3070a544fc7724. [Approval evidence](dev/BASELINE_APPROVAL.md) · [Batch 06 handoff](dev/BATCH_06_HANDOFF.md). Current implementation review is recorded in section 7.

## 1. Confirmed owner requirements — no reconfirmation needed
- Hire an individual photographer, designer, decorator or other available worker without buying a full wedding package.
- Customer account optional, no hidden auth account for guests; secure booking-specific verification/tracking.
- Each worker has an individual account and own jobs/calendar/profile. One admin sufficient; no hardcoded admin cap; trusted role only.
- Public repository, no actual private data or credentials; planning first, 5–10 tasks at a time, Codex implementation after approval.
Proposed single-company roster, not multi-vendor marketplace; physical goods/rentals/team bundles not confirmed.

## 2. Planning inventory and previews
| Batch | Drafts | Evidence |
|---|---|---|
| 01 | 8 requirements drafts | [PRD](PRD.md), [SRS](SRS.md), [scope](PRODUCT.md) |
| 02 | 9 system design drafts | [Architecture](architecture/README.md), [diagrams](diagrams/README.md), PR #1 |
| 03 | 8 data/API/security drafts | [Data](data/README.md), [27-table ERD](diagrams/erd.md), PR #2 |
| 04 | 8 UI/UX drafts | [UI](ui/README.md), [wireframes](ui/wireframes/README.md), PR #3 |
| 05 | 8 development-readiness drafts | [Development index](dev/README.md), [validation](dev/VALIDATION.md), PR #4 |
Five of eight batches drafted (62.5% of batch count, NOT 62.5% implemented).

| UI board | Review |
|---|---|
| [Public discovery](ui/wireframes/01-public.svg) | Home/search/worker/compare |
| [Guest checkout](ui/wireframes/02-checkout.svg) | Account-free event/contact/OTP/review/payment/result/track |
| [Customer and worker](ui/wireframes/03-workspaces.svg) | Optional history, assigned jobs/calendar/profile |
| [Admin](ui/wireframes/04-admin.svg) | Small-team queues, roster, masked booking/cases |
Proposed palette burgundy #70283D, ivory #F8F4ED, gold #B89559 decorative, charcoal #262320; "Your day. Your people." [Design system](ui/DESIGN_SYSTEM.md), [Bangla/English copy](ui/COPY_RESPONSIVE.md). 28 representative frames, 27 screen groups; not live browser designs.

## 3. What Batch 05 adds
- [Stack plan](dev/STACK_LOCK.md): supported-family checks for Next.js 16 and Node 24 LTS, React/Tailwind, Supabase, tests; exact version pins at bootstrap.
- [Repo conventions](dev/REPOSITORY.md), [environment](dev/ENVIRONMENT.md) and placeholder template; local fake payment and capture email by default.
- [Contract amendments](data/AMENDMENTS-v0.4.md) and [OpenAPI draft](data/openapi.v1.json): 75 operations, original 66 method/path/IDs preserved, nine new including admin detail/calendar/cases, invite/MFA and consent verification. 27 logical tables, no new table; explicit state and durable rate limits.
- [Nine gap dispositions](ui/CONTRACT_GAPS.md): design addressed, external provider and real policy remain open; no runtime implementation claim.
- [24 implementation tasks](dev/BACKLOG.md) (8 each B06–08), [Codex master prompt](dev/CODEX_MASTER_PROMPT.md), [handoff](dev/HANDOFF.md), [CI/test plan](dev/CI_TEST_PLAN.md) and [readiness gates](dev/READINESS.md).

## 4. Owner-approved local-demo defaults (2026-12-08)
- [x] Approve brand direction and landing copy for local demo (real logo/approved imagery can follow).
- [x] Confirm P0 single-company worker roster, standalone service, one worker/date, same-city pilot; physical product/rental/team bundle excluded or specify amendment.
- [x] Confirm proposed demo booking rules: 15-minute hold, 30% advance, 70% outstanding; actual cancellation/refund/settlement/compensation not decided.
- [x] Confirm email OTP/local capture for local demo; actual mail provider/cost not authorized.
- [x] Confirm Next.js 16/Node 24/Supabase stack direction and version pin procedure; exact patch, provider compatibility checked at B06.
- [x] Approve amended API/DB/security design and local fake/capture testing, no live services.
- [x] Approve reviewed commit SHA as planning baseline and authorize Batch 06 local implementation only; authorize planning PR integration separately or explicitly together.
Real production policy, worker consent, reviewed legal/merchant agreement, support contacts, provider accounts, hosted spend and deployment remain separately gated. Confirmed role/guest/standalone requirements already recorded. Owner can review by saying what to change; no manual file edits necessary.

## 5. What was not done at baseline approval
No installed package/lockfile, application source, database migration, active CI, actual runtime test, Codex execution, external email/payment, hosted project or deployment. Static source/ID/reference checks only; full OpenAPI validator/codegen, SVG rendering, actual accessibility/security and usability tests remain. See [validation](dev/VALIDATION.md) and [decisions](DECISIONS.md). No actual real provider or payment verified. Exact stack patches and runner access must be checked at bootstrap.

## 6. Baseline approval and handoff
Owner approved this reviewed baseline and local-demo defaults on 2026-12-08. PR #1 → #2 → #3 → #4 integrated into main in order; each resulting tree matched the reviewed source. Approved design commit: `4f85f958f81e869b89f6ffc79c3070a544fc7724`. See [immutable approval record](dev/BASELINE_APPROVAL.md) for full authorization and merge evidence. No application coding started. Launch [Batch 06 handoff](dev/BATCH_06_HANDOFF.md) in Codex from main containing approval record; verify actual checkout, baseline ancestry, model/runner access and local dependencies. Only local implementation B06-01–08; no external email, hosted/paid services, live payments, deployment or automatic next batch. Actual runtime tests remain pending. Real production decisions remain separate.

## 7. Current local/fake implementation review — 2026-12-29
The B07-04 backend and customer/guest page wiring are present on `main`. PR #109 adds localized display of the server hold deadline and an explicit expired-reservation state, with pending/review/expiry tests. Exact guest-grant isolation, cancellation step-up, history and profile behavior are covered by the existing local database and application tests; see [Batch 07 verification](dev/BATCH_07_VERIFICATION.md). Owner review is pending. The production build could not fetch the existing Google Fonts in the sandbox; no font, schema, security policy, dependency or payment behavior was changed. Hosted preview and real payment remain separately gated.
## B08-08 review — 2026-12-29

The issue-linked draft PR records two local defects repaired and the verification evidence in [B08 verification](dev/BATCH_08_VERIFICATION.md). Local unit, DB, build and production-browser checks pass. The required GitHub CI run is `action_required` with zero jobs, and real sandbox/hosted-preview B08-07 evidence is separately blocked. No demo-release owner approval is recorded; this is not a release recommendation. Production remains separately unauthorized.
