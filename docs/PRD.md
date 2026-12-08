# PRD v0.2 — worker-centric, guest-first (draft)
Owner clarified three account types, individual worker accounts, standalone hiring, no compulsory registration and one admin sufficient. No fixed admin count limit. Supersedes vendor-centric historical draft (commit a9b1c50db35f5bb3ce4f469a34d8729261dbdfe0).

## Product and flows
Guest or customer browses approved worker offers by city/category/date/budget, selects a named worker and service, enters date/event/contact data, verifies guest contact if not signed in, accepts quote/terms, holds slot, pays sandbox advance and views independently verified status. Guest tracks through fresh booking-specific contact verification; registered customers have history. No password or forced account, including hidden account creation. Worker uses personal account for assigned jobs, availability and completion. Admin operates roster, offers and exceptions. Additional independent service bookings permitted.

## Functional requirements (P0)
| ID | Capability | Acceptance |
|---|---|---|
| FR-01 | Discovery | Active approved workers/offers only; city/category/date/budget filters and pagination |
| FR-02 | Details | Approved portfolio, skills, offer price/inclusions and availability, no private data |
| FR-03 | Compare | 2–3 eligible offers; price/scope clear; availability rechecked |
| FR-04 | Accounts | Optional customer signup/login; invited worker/admin individual accounts; unauthorized protected access denied |
| FR-05 | Availability | Worker/date exclusivity across offers; past/blocked/held/reserved dates unavailable |
| FR-06 | Checkout | Guest or account; validate contact/event, terms, quote; atomically hold slot and snapshot price |
| FR-07 | Payment | Hosted sandbox initiation and independent validation; duplicate/late/risk/mismatch never double-confirm |
| FR-08 | Manage booking | Registered history; guest scoped own booking; cancellation policy |
| FR-09 | Workforce onboarding | Admin invites, approves profile/offer, activates/suspends; no public admin enrollment |
| FR-10 | Worker dashboard | Own allowed profile edits, availability and assigned jobs only; no approved price/payment mutations |
| FR-11 | Fulfilment | Eligible confirmed job completed after event date by assigned active worker or audited admin |
| FR-12 | Reviews | One by authorized account or verified guest booker per completed booking; moderation |
| FR-13 | Admin operations | Roster/offers/exceptions/reviews; audit sensitive actions |
| FR-14 | Guest authorization | Contact verification creates no auth user; scoped expiring grants; reference or email alone insufficient |
| FR-15 | Admin provisioning | One admin sufficient; additional admins trusted provisioning only; MFA/live role checks; revocation works; no numeric cap |
| FR-16 | Standalone order | Guest/customer hires individual photographer or other published standalone service without bundle or registration |

## Proposed business rules
One named worker per local date, not company-level capacity. Snapshot worker, service, price, policy. Booking references either customer account OR guest checkout principal (exclusive). Confirmed booking is job assignment. No silent substitution. Verify guest contact separately from authentication. Keep private contact separate from public profile. Money integer poisha; proposed advance 30% half-up and balance difference. Proposed 15-minute hold; expiry reclaimed under lock. Confirmed/cancellation-requested retain reservation until authorized release; cancelled/expired release only owned slot. Payment return untrusted; validate provider transaction, expected amount/currency and risk; late successful funds to reconciliation, no revival. No real payment or compensation claim.

## Pages
Public home, /services, /workers, /workers/[slug], /compare, /checkout/[offerId], /booking/track, /booking/result, /login, /register, policy/support pages. Registered /dashboard/bookings and profile. Worker /worker/dashboard, /worker/calendar, /worker/jobs/[id], /worker/profile. Admin /admin/workers, /admin/offers, /admin/bookings, /admin/payments, /admin/reviews, /admin/audit. Booking reference is not credential. API/UI next batches.

## Release
Fictional profiles and sandbox only until verified. Production needs worker/company terms, consent, refund/settlement, merchant, privacy/security review. Physical goods/inventory and team bundles unconfirmed/deferred. See [decisions](../DECISIONS.md), [SRS](SRS.md), [architecture](architecture/README.md).
