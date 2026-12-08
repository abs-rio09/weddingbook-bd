# UI/UX acceptance checklist and implementation handoff
Design verification vs runtime distinction: all following acceptance tests are planned, not executed. [Batch 03 acceptance](../data/ACCEPTANCE.md) remains authoritative for DB/API security. No scope change approved in this batch.

| Requirement | UI coverage | Planned acceptance |
|---|---|---|
| FR-01 | UI-01–03 | Filter active approved worker/offer, preserve search |
| FR-02 | UI-04 | Approved gallery/price/skills, safe public reviews |
| FR-03 | UI-05 | Compare 2–3 standalone offers |
| FR-04 | UI-10–12,27 | Optional signup, invited staff, no role picker |
| FR-05 | UI-04,06,18 | Recheck date, 409 conflict, no double booking |
| FR-06 | UI-06 | Guest/C review contact, quote, policy and reserve |
| FR-07 | UI-06,07,09,24 | Hosted payment, no success on redirect alone |
| FR-08 | UI-08,09,14 | Scoped tracking/history, cancellation states |
| FR-09 | UI-21,22 | Invite/approve/suspend with reason |
| FR-10 | UI-16–19 | Own jobs/calendar/profile, no approved rate edit |
| FR-11 | UI-17,23 | Complete eligible job only |
| FR-12 | UI-04,09,25 | One eligible review, safe moderation |
| FR-13 | UI-20–26 | Audited admin operations, masked contacts |
| FR-14 | UI-06,08,09 | No hidden auth account, OTP, scoped access |
| FR-15 | UI-10,20–26,27 | AAL2 trusted operator, one admin enough, no cap |
| FR-16 | UI-01–06 | Individual hire, no mandatory package or login |
| NFR-01 | all protected | Server role/ownership deny, not just hidden UI |
| NFR-02 | UI-04,06,18,21 | Availability conflict and expiry UX |
| NFR-03 | UI-07,09,24 | Unresolved/late/duplicate payment states |
| NFR-04 | UI-03,04,09,17,23,24 | No private data in public/unauthorized views |
| NFR-05 | all screens, DESIGN_SYSTEM | Keyboard, contrast, zoom, focus, semantics |
| NFR-06 | all screens, COPY_RESPONSIVE | 320/360/390/768/1024/1440 reflow |
| NFR-07 | public flows | Measure LCP/CLS/INP, network/device |
| NFR-08 | component contracts | Reusable typed states, stories/tests |
| NFR-09 | UI-24 | Reconcile and recover; no fake confirmation |
| NFR-10 | UI-24,26 | Redacted audit and meaningful safe errors |
| NFR-11 | UI-04,06,09,18 | Exact BDT and Asia/Dhaka dates, BN text |
| NFR-12 | UI-06,07,24 | Sandbox banner, no live pay |
| NFR-13 | UI-06,08,09 | OTP paste, generic responses, expired scope |
| NFR-14 | UI-10,20–27 | Admin MFA, revocation, recovery without role edit |

## Usability scenarios (planned)
| ID | Test | Expected outcome |
|---|---|---|
| UX-01 | First-time guest books photographer alone on 360px mobile | No signup/password, understands price/date, reaches sandbox handoff |
| UX-02 | Quote changed/date becomes unavailable | Clear explanation, choose another date or accept new quote; no silent worker switch |
| UX-03 | OTP wrong/expired/resend, paste, keyboard/screen reader | Generic safe error, bounded attempts, recovery without account |
| UX-04 | Return from gateway without cookie, unresolved payment, late success | Generic track path, no duplicate pay or false confirmed |
| UX-05 | Guest tracking on another device, account with same email | Only proven booking; no automatic linking |
| UX-06 | Registered customer history and guest review/cancel | Correct ownership, step-up, distinct cancellation state |
| UX-07 | Worker blocks date, conflict, completes eligible job | Own schedule only; completion not payment mutation |
| UX-08 | Worker edit/media upload | Pending moderation, rejected/retry state, no public draft |
| UX-09 | Single admin invites/approves, edits offer, resolves case | Trusted role, version/reason/audit, no force paid or admin cap |
| UX-10 | Admin contact reveal and session expiry | Explicit reason and recent MFA; no automatic replay |
| UX-11 | Keyboard-only, focus/dialog, 200% zoom, 320px, Bangla expansion | No trapped/obscured focus or loss of functionality |
| UX-12 | Loading/empty/503/retry and slow network | Accessible status, no layout shift or duplicate submission |
Proposed usability pilot: 5 guest/customer participants + 3 workers + 1 operator with fictional data, observe task completion/time/error and confusion about signup, price and status. Revise design based on evidence, not a claimed result. Test WCAG with automated scanner plus manual keyboard/screen reader; actual rendered text/colors/zoom and disabled/focus states; do not claim conformance from token ratios alone.

## Implementation handoff
Batch 05: refine repo conventions, environment, supported dependency pins, component/test conventions, typed API contract and API gaps, Codex tasks, CI, release checklist. Break implementation into public catalog, identity/guest verification, booking/availability, sandbox payment, role workspaces and operational hardening. Use design tokens, route IDs, components and exact API IDs; review API amendments explicitly. No code until approved baseline. Source-controlled SVG boards are not final assets or HTML. Real photos, logo, font licenses, policy, translations and contact channel need review. Keep public repository fictional and credentials out.


Batch 05: incorporate GAP-01–09 in [data acceptance](../data/ACCEPTANCE.md); read [amended contract](../data/AMENDMENTS-v0.4.md). Admin detail/calendar/cases use APIs 67–69; invite/MFA 70–74; UI shows only server-allowed actions and generic errors. No new UI route group, no scope expansion. Runtime tests still pending.
