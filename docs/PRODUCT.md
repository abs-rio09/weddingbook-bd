# Product overview

Approved context and original Batch 01 notes. Binding requirements remain [PRD](PRD.md) and [SRS](SRS.md); [decisions](DECISIONS.md) and [approval](dev/BASELINE_APPROVAL.md) supersede earlier proposals.

## Project context v0.5
Owner direction (2026-12-08): customer, individual worker and admin accounts; each worker has their own account; customers can hire an individual photographer or order any available service without a bundled wedding package OR an account. One admin is enough to launch; usually 2–5 admins at most operationally, not a software cap. Guest is an unauthenticated actor, not a fourth account role.

Approved local-demo model: one company-managed roster; photography, design, decoration, event support and other configurable categories (exact catalog TBD). Physical merchandise, rental inventory, shipping and full-team packages are not confirmed for MVP. Worker contracting/compensation and pricing authority open. One worker/date per booking; multiple independent bookings permitted. No forced or silent account creation. Guests verify contact and obtain scoped booking access; registered customers get history. Workers/admins authenticate.

Approved local-demo pilot: Dhaka/Chattogram, BDT/Asia/Dhaka, 30 fictional profiles, 15-minute hold, 30% illustrative advance. Next.js 16/Node 24 direction approved for local implementation; exact patched versions to verify. See [decisions](DECISIONS.md). GitHub source of truth; batches of 5–10 tasks, English documentation, Bangla discussion. Codex/CI not configured.

Batch 03 design: [data/API/security contracts](data/README.md). 27 logical app tables, 66 original API operation contracts (75 after Batch 05 amendment), separate verified guest grant without an auth account; admin provisioned individually, no seat cap. Design accepted for local implementation under D-43; runtime verification pending. No database or application deployed.

Batch 04: [UI/UX drafts](ui/README.md), four representative SVG wireframe boards, proposed visual tokens, bilingual core copy and route/journey mapping. [Owner review](REVIEW.md). Full localization remains P1; brand direction approved for local demo; no real assets approved. Batch 05 resolves contract and automation gates.

Batch 05: [development readiness](dev/README.md), [amended API](data/AMENDMENTS-v0.4.md), 75 proposed API operations and 27 app tables, 24 pending implementation tasks, local-only bootstrap and separate sandbox/production gates. [REVIEW.md](REVIEW.md) is owner review entry. Baseline approved on 2026-12-08, integrated design SHA 4f85f958f81e869b89f6ffc79c3070a544fc7724. Batch 06 local-only handoff authorized, not started; see [approval](dev/BASELINE_APPROVAL.md) and [handoff](dev/BATCH_06_HANDOFF.md). No B07/B08 authorization. No active Codex bridge or CI.

## Vision v0.2
Make individual event service hiring accessible without requiring registration. Give a wedding company a workspace for each worker and a small admin team. Customers may hire a photographer alone, compare approved people and standalone services, and book as guest or registered customer. Pilot proposal: 30 fictional profiles, mobile discovery-to-sandbox-confirmation, worker job visibility and operational supervision. Measure completion, booking reliability and user comprehension; no traction claims. Not a payroll service or multi-company marketplace.

## Problem v0.2
Hypotheses to validate: bundled offers hinder standalone hiring; signup adds friction; manual schedules cause conflicts; workers lack individual job views. Address via fixed-price standalone offers, guest checkout, worker/date exclusivity and isolated dashboards. Observe guest and account checkout, worker calendar updates, admin onboarding and job completion. Interview prospective customers, workers and operators with consent; measure drop-off and support needs rather than asserting prevalence.

## Market and business v0.2
Original Batch 01 public directory research is retained in Git history. Sources to recheck: https://dhumdham.co/, https://biyebaribd.com/, https://palkiweds.com/, https://www.fastwedd.com/, https://ayojok.com/. Compare bundled agencies, freelancer hiring and directories. Proposed differentiation: company-managed workforce, named-worker hiring, optional signup and reliable date/price workflow. No verified market demand, uniqueness, revenue forecast or willingness-to-pay. Proposed research: 10 customers and 10 workers/operators; assess booking friction, pricing and scheduling. Worker engagement, compensation, revenue, settlement and legal status open. Sandbox advance is not profit.

## Stakeholders v0.2
| Actor | Responsibility | Boundary |
|---|---|---|
| Guest customer | Browse, verify contact, book/pay, track, cancel/request and review | No account; own booking via scoped proof |
| Registered customer | Same services plus own history/profile | No other customer data |
| Worker | Individual account, portfolio edits for review, calendar, own assigned jobs | No other worker's data or payment, approval or role mutation |
| Admin | Roster, approve offers/rates, booking oversight, exceptions, moderation/audit | Trusted provisioned account, no shared login or public admin registration; one enough, no hard cap |
| Gateway | Hosted checkout and validation | Callback untrusted until independently verified |
| Owner/operator | Approve policy and release; control privileged provisioning | Not a fourth public role |
Worker sees necessary event details for authorized confirmed assignments; suspension revokes access and triggers follow-up; no silent replacement. Worker membership does not establish legal employment.

## Requirements index v0.2
Canonical FR-01–FR-16: [PRD](PRD.md). NFR-01–NFR-14: [SRS](SRS.md). [Traceability](architecture/TRACEABILITY.md). FR-01–13 preserve original intent, replacing external vendor ownership and mandatory login; FR-14 guest authorization, FR-15 trusted admin provisioning (no numeric cap), FR-16 standalone order/optional registration. All P0. P1: full i18n, notifications, favorites, account linking and team/group features subject to approval.

## MVP scope v0.2
P0: public service catalog, individual worker profiles/offers, filtering/comparison, date availability, account-free guest and optional account checkout, sandbox advance, secure guest tracking, customer dashboard, worker onboarding/profile/calendar/assigned jobs, admin management, cancellation/reconciliation, reviews and accessibility/security. One admin sufficient; additional trusted admins can be provisioned without hardcoded cap.
Proposed: one worker/service/date, fixed price, 15-minute hold, 30% advance; separate bookings for additional services. No mandatory package. Deferred: multi-worker bundles, hourly shifts, automatic substitution, direct bKash, payroll, commissions, live money, physical inventory/shipping, external vendor organizations. Physical products are unconfirmed.
Demo gates: guest purchase creates no auth account; only one active reservation per worker/date; scoped guest access; unauthorized admin provisioning denied, revocation tested; sandbox validation, duplicate/late cases; role isolation and accessible mobile flow. Production separately gated.
