# Decision log — 2026-12-08
Owner direction is confirmed; technical and business proposals remain reviewable before implementation.

| ID | Status | Decision |
|---|---|---|
| D-01 | Proposed, revised | One named worker per local date across offers, replacing vendor/day; hourly/multi-shift deferred |
| D-02 | Proposed | 15-minute server-side hold; verify gateway compatibility |
| D-03 | Proposed/open | 30% sandbox advance, balance outstanding/offline by proposal; refund, settlement and worker compensation unresolved |
| D-04 | Proposed | SSLCommerz hosted sandbox; bKash only if merchant-enabled; no live money |
| D-05 | Open | Company pricing, revenue, contracting and compensation model; no payroll or commission in MVP |
| D-06 | Proposed | Modular monolith, patched Next.js 16, TypeScript, Tailwind, shadcn/ui, Supabase, Vercel; change from 15 requires baseline approval |
| D-07 | Proposed | Dhaka/Chattogram, 30 fictional worker profiles; configurable categories |
| D-08 | Proposed | English technical docs, Bangla discussions, bilingual landing copy; full i18n P1 |
| D-09 | Superseded | Previous vendor organization ownership model retired |
| D-10 | Owner direction | 5–10 tasks per batch; minimal manual review; GitHub planning PR; no coding until design approved |
| D-11 | Open | Worker verification/consent, privacy/retention, legal, labor and merchant policies |
| D-12 | Owner requirement | Three account roles; individual worker accounts; standalone named-worker hiring |
| D-13 | Proposed | Single-company roster; admin invites workers, approves profiles/offers/rates; worker manages availability/jobs |
| D-14 | Owner clarification | One admin sufficient; small team expected (around 1–5); no hard maximum or seat allocation mechanism. Trusted provisioning only; MFA and audited revocation proposed |
| D-15 | Proposed | Fixed price for one worker, service and date; independent bookings; no silent substitution; group/team bookings later |
| D-16 | Owner decision | Public GitHub, no license selected; exclude real private data and credentials |
| D-17 | Proposed | Confirmed booking doubles as job assignment; acknowledgement optional; complete eligible job after event; suspension does not cancel jobs automatically |
| D-18 | Proposed | Separate booking lifecycle from capture/refund/reconciliation; late funds never displace another hold or resurrect booking |
| D-19 | Owner requirement | All available services bookable as guest without forced registration |
| D-20 | Proposed | Single-use guest contact verification; email first candidate, phone for event contact; channel/expiry/rates/provider TBD; scoped booking grants |
| D-21 | Open | Product interpreted as bookable service for MVP; physical goods, inventory/rentals and delivery require separate scope if intended |
| D-22 | Proposed | Guest can track, cancel/request cancellation and review own eligible booking with fresh verification; explicit verified account linking P1 |

Historical Batch 01 snapshot: a9b1c50db35f5bb3ce4f469a34d8729261dbdfe0. Record changes with evidence and affected requirements. D-14 supersedes any earlier maximum-three proposal.
