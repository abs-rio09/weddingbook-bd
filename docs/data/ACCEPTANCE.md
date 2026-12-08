# Batch 03 traceability and planned acceptance cases
All cases specified, not executed. Map original stable IDs to Batch 03 design and required implementation tests. Batch 04 handles UI; Batch 05 configures test automation.

| Requirement | Contract | Planned test |
|---|---|---|
| FR-01 | API-01/02, SCHEMA/ACCESS | Approved active filtered cards, pagination |
| FR-02 | API-03/04, ACCESS | No private/unapproved profile or media |
| FR-03 | API-05 | 2–3 eligible offers, invalid IDs rejected |
| FR-04 | IDENTITY, API-06–10 | Optional signup, staff invite, protected access |
| FR-05 | INVARIANTS, API-04/31/32 | Two simultaneous same-worker/date holds, block race |
| FR-06 | API-14/15, INVARIANTS | Guest/account, stale version, server price, exact retry |
| FR-07 | PAYMENT, API-19–22 | Verified capture, duplicate/late, amount/risk |
| FR-08 | API-16–18, IDENTITY | Own history or scoped guest, cancel |
| FR-09 | IDENTITY, API-36–48 | Invite, approve, suspend, no public role grant |
| FR-10 | ACCESS, API-26–35 | Own profile/calendar/jobs, field isolation |
| FR-11 | INVARIANTS, API-35/52 | Completion after date, correct assignment |
| FR-12 | API-23/57/58 | One completed-owner review, hidden aggregate excluded |
| FR-13 | API-49–61, PAYMENT/ACCESS | Audited operations and reconciliation |
| FR-14 | IDENTITY, API-11–13 | No auth user, OTP single-use, scope/expiry/step-up |
| FR-15 | IDENTITY/ACCESS | One admin works; trusted grant/revoke, no cap |
| FR-16 | API-14/15, ERD | Standalone worker hire with no signup/bundle |
| NFR-01 | ACCESS/IDENTITY | Cross-role/object/direct grants deny |
| NFR-02 | INVARIANTS | Race, stale hold, cancellation release ownership |
| NFR-03 | PAYMENT | Replay, late, mismatch, ambiguous initiation |
| NFR-04 | SECURITY/ACCESS | PII projection, media, no secrets |
| NFR-05 | Batch 04 | WCAG target, keyboard and contrast |
| NFR-06 | Batch 04 | Mobile 360px guest checkout |
| NFR-07 | INVARIANTS/HLD | Query plan, representative load and web vitals |
| NFR-08 | SCHEMA/INVARIANTS | Reproducible migrations and module tests |
| NFR-09 | SECURITY/PAYMENT | Restore and reconcile |
| NFR-10 | SECURITY | Redacted audit, unresolved cases visible |
| NFR-11 | SCHEMA/API | Poisha exact rounding, Asia/Dhaka boundary |
| NFR-12 | SECURITY/PAYMENT | Sandbox defaults, isolated config |
| NFR-13 | IDENTITY/SECURITY | OTP abuse, decoy, scope, CSRF, revoked grant |
| NFR-14 | IDENTITY/ACCESS | MFA, live revoke, sole-admin recovery |

## Detailed test scenarios
| Test ID | Input / race | Expected invariant |
|---|---|---|
| DB-01 | Two offers for same worker/date, concurrent create | One active hold, other 409 |
| DB-02 | Different workers same date | Both can hold |
| DB-03 | Expired hold reclaimed, old callback | New hold retained; old booking terminal; case |
| DB-04 | Block/hold, cancel/rebook concurrent | No overwrite; slot/booking consistent |
| DB-05 | Same idempotency key same/different body | Same resource / conflict |
| DB-06 | Offer price changes after booking | Original snapshot/advance preserved |
| DB-07 | Guest/customer IDs both null or both set | DB rejects |
| AUTH-01 | Guest purchase without signup | No auth.users row added; scoped guest owner |
| AUTH-02 | Reuse OTP, parallel verify, wrong browser | At most one success; bounded failure count |
| AUTH-03 | Wrong reference/email, expired grant | Generic response; no booking data |
| AUTH-04 | Guest A asks for B, registered email matches guest | Deny; no auto-link |
| AUTH-05 | Worker A reads/completes B's job; customer edits role | Deny and audit safely |
| AUTH-06 | Admin missing MFA, revoked JWT, bootstrap one admin | Deny privileged action; sole active admin works |
| AUTH-07 | Routine revoke last admin; invite conflict | Block; controlled recovery only |
| AUTH-08 | CSRF, spoofed origin, direct PostgREST/SQL grant | Deny |
| PAY-01 | Valid independent callback then duplicate | One allocation and confirmation |
| PAY-02 | Browser success with no provider proof | Pending; no confirmation |
| PAY-03 | Wrong amount/currency/ID or high risk | Blocking case; no allocation |
| PAY-04 | Initiation timeout after remote creation | No new merchant transaction until reconciled |
| PAY-05 | Confirmed then old fail, extra success | No downgrade; extra funds case |
| PAY-06 | Late capture on cancelled/expired booking | No revival/slot takeover |
| PAY-07 | Refund request without verified evidence | No verified refund flag |
| PAY-08 | Provider unreachable/restart/poll | Durable retry, no fake failure |
| SEC-01 | Unapproved image, cross-worker object key | Deny signed URL/write |
| SEC-02 | Public payload/log/bundle inspection | No private data, credentials, OTP or raw provider card data |
| SEC-03 | Restore rehearsal | Reconcile payment and slot state before accepting orders |
| SEC-04 | Review injection/duplicate/hidden review | Safe output, one review, aggregate correct |
| E2E-01 | Guest photographer hire through sandbox and tracking | No signup, correct worker job, verified confirmation |
| E2E-02 | Registered hire and history | Own booking only; no guest account coercion |
| E2E-03 | Admin invite/approve, worker complete, customer review | Role isolation and audit |
All test IDs are design-level acceptance cases, not test code or results.

## Batch 05 additions (design only)
| Test ID | Contract | Expected |
|---|---|---|
| GAP-01 | API-67/68 | Admin AAL2 detail/calendar, no contact leak; other roles denied |
| GAP-02 | API-50/51/69/56 | Server allowed resolution codes, evidence and no force-paid; invalid/stale code denied |
| GAP-03 | API-11/70–74 | Resend invalidates old code without resetting budget; provider invite identity binding, AAL1 denied, signed recent TOTP required for reveal |
| GAP-04 | API-14/15 | Worker/event city mismatch denied; same-city only |
| GAP-05 | API-64 | Immutable synthetic policy bundle in demo; no unapproved production policy |
| GAP-06 | API-36/49/53/57 | Loaded previews, no false aggregate |
| GAP-07 | API-15/17/66 | Refresh and lost response recovery, no duplicate or auto-link |
| GAP-08 | API-02/05/17 | Sort whitelist, compare uniqueness, response shape, allowedActions, error code parity |
| GAP-09 | API-27/37–40/62/67/70/75 | Invite/approval transitions, stale version, suspension follow-up, no self elevation |
See [amendments](AMENDMENTS-v0.4.md). All nine are planned tests, not executed.
