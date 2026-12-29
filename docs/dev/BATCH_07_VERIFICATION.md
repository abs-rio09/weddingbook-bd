# Batch 07 verification log

Evidence for Batch 07 tasks, recorded per task. Local/fake only; no hosted services.

## B07-01 — Worker/date calendar, block/unblock, transactional expiry, race tests

- Branch: `agent/B07-01`. Starting SHA: `81a324d` (main after #74 and #69).
- Local stack: `supabase start` (DB, Auth, PostgREST, Kong), PostgreSQL 17.12.

### Local results (2026-12-12)
| Command | Result |
|---|---|
| `npm run test:db` | pass, 6 files / 151 tests (30 calendar) + `tests/db/calendar-concurrency.mjs` ok |
| `npm test` | pass, 19 files / 213 tests (6 new calendar unit tests) |
| `npm run lint`, `typecheck`, `build`, `check:planning` | pass; 4 calendar route files |
| End-to-end against local Supabase Auth + DB (`next dev`; local-only DB logins; fixture passwords set only in the local DB for the run) | pass, see below |

End-to-end run: anonymous → 401; worker01 login → 200; own calendar → 200 with kinds and allowed actions; block without Idempotency-Key → 400; foreign Origin → 403 `CSRF_INVALID`; block → 200 `blocked`; repeat → 200 (no second audit row); past date → 422 `INVALID_STATE`; unblock → 204, then `open`; worker on the admin route → 403; customer on the worker calendar → 403; admin at aal1 → 403 `MFA_REQUIRED`; public API-04 still reports seeded blocked dates as unavailable.

pgTAP B07-01 checks: EXECUTE boundaries (app_read / app_mutate / app_operator / anon), own kinds and actions, past dates, 90-day range, admin read; customer, suspended worker, other worker and admin-as-self refused (42501); block, repeat no-op, single audit row, unblock and repeat; past refused; admin reason required; live hold and reserved dates never blocked or unblocked (WB409); stale hold reclaimed with its pending booking expired; sweep expires exactly the stale hold.

Concurrency check (two real connections): while A holds the (worker, date) slot lock, B on the same slot times out on the lock (55P03), C on another worker and on another date proceeds; after A commits, the waiting B sees `blocked` and exactly one change is recorded.

### Not run / not applicable
- Admin calendar end-to-end at aal2 needs a TOTP enrolment for the admin fixture; covered by pgTAP and unit tests.
- Hold creation is B07-02 (checkout); holds here are inserted by the tests.

## B07-02 — Quote, policy snapshot and checkout reservation (backend)

- Branch: `agent/B07-02`. Starting SHA: `ee3b311` (main after #77). Frontend mock checkout is a separate slice.

### Local results (2026-12-12)
| Command | Result |
|---|---|
| `npm run test:db` | pass, 7 files / 185 tests (34 booking) + calendar and booking concurrency checks ok |
| `npm test` | pass, 22 files / 233 tests (7 new booking unit tests) |
| `npm run lint`, `typecheck`, `build`, `check:planning` | pass; 3 new route files |
| End-to-end against local Supabase Auth + DB (`next dev`, local-only DB logins and fixture password) | pass, see below |

End-to-end run: policy → 200 (64-hex digest, demoOnly); quote without CSRF token → 403; quote → 200 (BDT 9,000 = 900000 poisha, advance 270000, balance 630000, available); wrong city → 422 `CITY_UNSUPPORTED`. Guest: checkout challenge → captured code → verified checkout grant; booking without actor mode → 400; contact email not the verified one → 401 `GUEST_PROOF_REQUIRED`; wrong CSRF → 403; booking → 201 `pending_payment` with reference; exact retry → 200 same booking; same key with a different body → 409 `IDEMPOTENCY_CONFLICT`; another booking under the converted grant → 401; guest session → booking scope with that booking. Customer: login → booking on the held date → 409 `DATE_UNAVAILABLE`; another date → 201; customer mode without a session → 401. Quote for the held date → `available: false`. No auth user was created for the guest; contact columns hold ciphertext only.

pgTAP B07-02 checks: EXECUTE boundaries, policy digest/demoOnly, exact quote amounts, blocked date unavailable, other city 422, inactive offer and pending worker have no quote, past date; customer booking holds the slot with server amounts and one encrypted contact, replay creates nothing, key reuse with a different body, one hold per worker/date, stale version, outdated policy, wrong city, admin as customer, unknown identity; guest destination mismatch, guest booking without auth user, grant conversion, replay, no second booking; an expired hold is reclaimed and its booking expires.

Booking concurrency check (two real connections): a second checkout on the same worker/date waits on the slot lock (55P03 under a 300 ms timeout) and gets `WB409` after the first commits; a checkout for another worker proceeds; exactly one booking exists.

### Not run / not applicable
- Payment start (API-19) and any provider call: B07-03.
- Reference notice email after booking (outbox): not implemented yet.
- `guestCount` is stored but not checked against the offer capacity.

## B07-03 — Payment attempts, validation, allocation and reconciliation (backend)

- Branch: `agent/B07-03`. Starting SHA: `8c0193e` (main after #78). No SSLCommerz call was made: the sandbox adapter is unit-tested with a mocked `fetch`; a real sandbox smoke run needs separate authorization and credentials.

### Local results (2026-12-12)
| Command | Result |
|---|---|
| `npm run test:db` | pass, 8 files / 228 tests (43 payment) + calendar, booking and payment concurrency checks ok |
| `npm test` | pass, 26 files / 266 tests (18 new payment unit tests) |
| `npm run lint`, `typecheck`, `build`, `check:planning` | pass; 10 new route files |
| End-to-end against local Supabase Auth + DB (`next dev`, `WB_PAYMENT_MODE=fake`, local-only DB logins incl. `app_payment`) | pass, see below |

End-to-end run (guest): booking → 201; payment status → `pay_advance`; start without CSRF → 403, without actor mode → 400; start → 200 pending with the fake hosted URL; start again → the same attempt (no second session); status without the guest cookie → 401; fake checkout page → 200; forged IPN (`status=VALID`, bad val_id, wrong amount) → acknowledged but nothing allocated (`check_status`); fake pay success → IPN delivered; browser return → 303 `/booking/result`; status → `validated` / `allocated`, verified advance 285000, outstanding 665000; start again → 409 `INVALID_STATE`; poll job without secret → 401, with secret → 200. DB: booking `confirmed`, one allocation, slot `reserved`. Admin recheck at aal1 → 403 `MFA_REQUIRED`.

End-to-end run (customer, lost IPN): booking → start → the shopper pays at the fake gateway but IPN and return never arrive → status `pending`; the poll job queries the gateway by tran_id → `allocated`; status → `validated` / `allocated`.

pgTAP B07-03 checks: EXECUTE boundaries per pool; owner check (customer, guest booking grant, others P0002); customer flow start → session → validated capture → booking confirmed, slot reserved, one allocation; duplicate and replayed evidence; amount mismatch, failure then retry, expired hold with wrong amount, high risk, late capture, unknown transaction, provider id conflict all open review cases without allocation; due-check leasing; admin recheck, refund request bounded by capture, case resolve rules.

Payment concurrency check (two real connections): the same validated capture arrives as IPN and return at once; the second waits on the attempt lock and gets `duplicate`/`replay`; a different capture afterwards is `extra_capture`; exactly one allocation, booking confirmed once, one open case.

### Not run / not applicable
- Real SSLCommerz sandbox (separately authorized).
- Admin payment routes end-to-end at aal2 need a TOTP enrolment for the admin fixture; covered by pgTAP and unit tests.
- Hosted scheduler for the poll job: the endpoint exists; nothing schedules it yet (no hosted resources).
- API-53/69 case listing/detail and refund verification from provider evidence.

## B07-04 (backend slice) — Booking history (API-16) and booking detail (API-17)

- Branch: `agent/B07-04`. Starting SHA: `bfdb415` (main after #83). Read-only; no new role, no writes.

### Local results (2026-12-13)
| Command | Result |
|---|---|
| `npm run test:db` | pass, 9 files / 252 tests (24 history) + calendar, booking and payment concurrency checks ok |
| `npm test` | pass, 32 files / 293 tests (7 new) |
| `npm run lint`, `typecheck`, `build`, `check:planning` | pass; 1 new route file, GET added to `/api/v1/bookings` |
| End-to-end against local Supabase Auth + DB (`next dev`) | pass, see below |

End-to-end run: guest booking → detail 200 with masked contact (`D***`, `h***@example.invalid`, `***77`), payment summary `none`, actions `pay_advance`; detail without actor mode → 400; guest asking for history → 400 (customer only); no guest cookie → 401; booking reference instead of id → 404. Customer: three bookings → history page 1 (2 items, cursor) → page 2 (1 item, no cursor); malformed cursor → 400; customer reading the guest booking → 404; own detail → 200; history without a session → 401.

pgTAP checks: EXECUTE only for app_read, private owner check, STABLE; own bookings only, (createdAt, id) order, limit, cursor without repeats, no contact data in the list, money as integer strings, status filter, invalid status/limit, admin refused; customer and guest detail, allowed actions for live and expired bookings, contact only as ciphertext; guest grant never opens another booking or a customer booking; another account and an expired grant get 404.

### Not run / not applicable
- Cancellation (API-18), profile (API-24/25) and step-up: not in this slice.
- Contact reveal: none here (admin API-65 is separate).

## B07-04 (slice 2) — Booking cancellation (API-18)

- Branch: `agent/B07-04-cancel` (on top of `agent/B07-04`).

### Local results (2026-12-13)
| Command | Result |
|---|---|
| `npm run test:db` | pass, 10 files / 274 tests (22 cancel) + 3 concurrency checks ok |
| `npm test` | pass, 32 files / 296 tests (3 new) |
| `npm run lint`, `typecheck`, `build` | pass; 1 new route file |
| End-to-end against local Supabase Auth + DB (`next dev`, fake gateway) | pass, see below |

End-to-end run: guest booking; cancel with a wrong CSRF token → 403; cancel without step-up → 403 `STEP_UP_REQUIRED`; step-up challenge (API-11, purpose step_up) → 202; captured code → verify 200 (same grant); cancel without reason → 400; cancel → 200 `cancelled`; same key → 200 replay; new key → 409 `INVALID_STATE`; detail shows `cancelled`; customer cancelling the guest booking → 404. The released date is booked again by the customer (201), paid through the fake gateway, then cancel → 200 `cancellation_requested`. DB: the cancelled booking holds no slot; the confirmed one keeps `reserved` with one pending request.

pgTAP checks: EXECUTE only for app_mutate; pending → cancelled with hold released and `cancelled_at`; replay, idempotency conflict, no second change, one audit row; confirmed → request with the slot kept and one pending request, no second request; guest without step-up, with an 11-minute-old step-up and on another booking refused; guest with fresh step-up cancels and the hold is released; admin as owner, bad key and empty reason refused.

## B07-04 (slice 3) — Customer profile (API-24/25)

- Branch: `agent/B07-04-profile` (from main `150fae7`; main with the cancellation PR merged in afterwards).

### Local results (2026-12-13)
| Command | Result |
|---|---|
| `npm run test:db` | pass, 10 files / 268 tests (16 profile) + 3 concurrency checks ok |
| `npm test` | pass, 33 files / 297 tests (4 new) |
| `npm run lint`, `typecheck`, `build`, `check:planning` | pass; 1 new route file |
| End-to-end against local Supabase Auth + DB (`next dev`) | pass, see below |

End-to-end run: profile without a session → 401; customer → 200 `{displayName, phone, updatedAt}`; PATCH without Origin → 403; PATCH with `email` → 400; PATCH name (Bangla) + phone → 200; the same stale `expectedUpdatedAt` again → 409 `PROFILE_CHANGED`; clearing the phone → 200; admin → 403.

pgTAP checks: EXECUTE per pool; own profile without internal ids or role; admin and worker refused (42501); trimmed name, phone set and cleared, one audit row per change with field names only; bad phone, long name, empty change and stale version refused.

## B07-04 (UI follow-up) — Hold deadline and expired-reservation UX

- Branch: `copilot/agentb07-04`, PR #109. Code source SHA: `891ce570826330b861ebac19c7f280c699ce57c3` (`Clarify booking expiry and hold deadline`), based on `main` at `dfcff8a5d9687b59962f37cc53b813dfe6a70daf`.
- Scope: show the API-provided hold expiry for pending bookings; distinguish an expired reservation from a closed payment state; retain review messaging and suppress payment actions while review is required. EN/BN copy and focused UI tests only; no API, DB, security policy, payment or dependency changes.

### Local results (2026-12-29)
| Command / check | Result |
|---|---|
| `npm ci` | pass; existing ESLint peer-range warnings; zero vulnerabilities reported |
| `npx vitest run tests/dom/live-result.test.tsx` | pass, 9 tests |
| `npm test` | pass, 43 files / 360 tests |
| `npm run lint`, `npm run typecheck`, `npm run check:planning` | pass |
| `npm run test:db` | pass, 11 pgTAP files / 290 tests; calendar, booking and payment concurrency checks pass. Includes exact guest-grant binding, cross-booking denial and expired-grant denial. |
| `npm run db:stop` | pass; disposable local Supabase stack stopped |
| Secret scan / CodeQL | no secrets detected; 0 CodeQL alerts |
| `npm run build` | blocked: Next.js could not reach `fonts.googleapis.com` for existing `next/font` imports; no build pass claimed |

Acceptance evidence: DOM tests verify the pending hold deadline, payment-review messaging with no retry, and explicit expired-reservation messaging with no pay/cancel action. Existing pgTAP/API tests cover exact booking-grant scope, guest cancellation step-up, customer history and profile ownership. No live payment, hosted service or real data was used. Handoff: owner review of PR #109; rebuilding requires access to the already configured Google Fonts fetch or a separately reviewed font-hosting change.
