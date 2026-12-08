# WeddingBook BD — Owner review (Batch 01–04)
**Status:** planning and design drafts ready for review; no application implemented. Date: 2026-12-08. Branch: planning/batch-04. Review this file first, then linked design documents.

## 1. What you requested (preserved)
- Customer can hire a photographer, designer, decorator or other available individual worker without buying a whole wedding package.
- Customer account is optional; no hidden account creation for guests; verification and scoped booking tracking.
- Each worker has their own account, profile, service and assigned-job/calendar view.
- One trusted admin is enough; additional admins allowed, no fixed software cap.
- Company-managed workforce is current design proposal; not a multi-vendor marketplace.
- Public GitHub; no live credentials, real personal data or implementation before planning approval.

## 2. Review at a glance
| Batch | Deliverables | Review evidence |
|---|---|---|
| 01 | 8 revised requirements drafts | [PRD](docs/PRD.md), [SRS](docs/SRS.md), [scope](docs/06-MVP-SCOPE.md) |
| 02 | 9 system design drafts | [Architecture](docs/architecture/README.md), [diagrams](diagrams/README.md), PR #1 |
| 03 | 8 data/API/security drafts | [Data design](docs/data/README.md), [27-table ERD](diagrams/erd.md), [API](docs/data/API.md), PR #2 |
| 04 | 8 UI/UX drafts | [UI design index](docs/ui/README.md), [wireframes](docs/ui/wireframes/README.md), this review |
Four of eight batches drafted. Actual development progress not measured by this fraction.

## 3. UI preview — choose a board
| Board | What to review |
|---|---|
| [Public discovery](docs/ui/wireframes/01-public.svg) | Home, search, worker profile, compare; individual service prominent |
| [Guest checkout](docs/ui/wireframes/02-checkout.svg) | Event, contact, verification, price, reserve, sandbox payment, result and tracking |
| [Customer/worker](docs/ui/wireframes/03-workspaces.svg) | Optional account history, assigned jobs, worker calendar/profile |
| [Admin](docs/ui/wireframes/04-admin.svg) | Small-team queues, roster, masked booking detail, payment case |

Brand proposal: burgundy #70283D, ivory #F8F4ED, gold #B89559 (decorative), charcoal #262320; public premium design, staff utility-first. [Design system](docs/ui/DESIGN_SYSTEM.md). Boards are representative vector sketches at reduced scale, not actual responsive browser screenshots. [27 screen groups](docs/ui/SITEMAP.md), [Bangla/English copy](docs/ui/COPY_RESPONSIVE.md).

## 4. Owner review checklist (unchecked = not yet explicitly approved)
- [ ] Brand palette, typography direction and landing headline.
- [ ] Guest-first flow: choose worker/date, contact verification, quote/terms, reserve, hosted checkout and tracking; no compulsory signup.
- [ ] Worker account: own profile/availability/jobs, admin approval of pricing and publishing.
- [ ] Admin workspace: one account sufficient, trusted additional provisioning; no unsupported earnings/payout or force-paid controls.
- [ ] Business scope: whether physical goods/rental/shipping, multiple workers in one cart or full event packages are needed in P0 or later.
- [ ] Proposed booking rules: one worker/date, 15-minute hold, 30% advance; cancellation/refund and settlement policy still open.
- [ ] Guest verification: email OTP vs SMS/other channel; provider/cost and retention.
- [ ] Pilot city/category coverage, worker consent, actual imagery/logo, approved contact/help and policy text.
- [ ] Stack and API amendments (Batch 05), then approve implementation baseline.
You can review by saying what to change in Bangla; no need to manually edit files. Existing confirmed owner requirements do not require reconfirmation.

## 5. Important open items
[Decision log](DECISIONS.md) D-01–35; [UI/API contract gaps](docs/ui/CONTRACT_GAPS.md) G-01–09. Resolve server-returned allowed actions, admin details, provider-specific auth/OTP and safe policy/price contracts before implementation. Real payment, refund, worker compensation, legal/privacy and live merchant policy are separate release gates. No actual customer/worker records, commercial photos or brand assets have been supplied. Sample copy and prices are illustrative only.

## 6. What was checked and what was not
[Batch 04 validation](docs/ui/VALIDATION.md): static source, counts, local links (sampled) and token contrast; review-level consistency. [Acceptance](docs/ui/ACCEPTANCE.md) is a plan, not executed usability tests. SVGs have no external assets or scripts. Browser rendering, visual screenshot QA, full accessibility audit, actual usability trials and runtime security tests are not performed. No application code or live systems.

## 7. Next step
[Batch 05 handoff](NEXT_BATCH_PROMPT.md): automation, supported version plan, environment, API amendments, Codex instructions, task backlog, CI/test strategy and readiness gate. Keep PR #1 → #2 → Batch 04 review dependency in order. No merge or coding until explicitly authorized.
