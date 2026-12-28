# Batch 06 verification report

## B06-01 — Stack pin, Next.js/TS bootstrap, UI shell, scripts, lockfile, CI

- Branch: `agent/B06-01`. Starting SHA: `63a56d9c6e4ba3ec2e32d9206bc04f65ce6967e8` (main).
- Baseline ancestry: GitHub compare `4f85f958…...63a56d9c` → `ahead` by 9, behind 0 (baseline is an ancestor).
- Runtime: Node v24.24.0 (official tarball, SHA-256 verified), npm 11.21.3. Registry: registry.npmjs.org.
- Scaffold: `create-next-app@16.5.1` (TypeScript, ESLint, Tailwind, App Router, `src/`), then pinned with `npm install --save-exact`.

### Pinned versions and peer checks
| Package | Version | Note |
|---|---|---|
| next / eslint-config-next | 16.5.1 | latest stable 16.x on 2026-12-11; engines node >=20.9 |
| react / react-dom | 19.3.1 | within next peer range ^19 |
| typescript | 6.0.3 | eslint-config-next peer `>=4.8.4 <6.1.0`; npm `latest` is 7.0.2, so not used |
| eslint | 10.16.0 | eslint-config-next peer `>=9` |
| tailwindcss / @tailwindcss/turbopack | 4.3.5 | |
| vitest | 5.1.2 | engines `^22.12 \|\| ^24 \|\| >=26` |
| @supabase/supabase-js / @supabase/ssr | 2.120.0 / 0.12.7 | ssr peer `^2.114.0` |
| zod | 4.6.7 | |
| @types/node / @types/react / @types/react-dom | 24.19.5 / 19.3.3 / 19.3.0 | |

### Local results (2026-12-11, Linux x64)
| Command | Result |
|---|---|
| `python3 scripts/check_planning.py` | pass |
| `python3 scripts/agent_queue.py selftest` | pass |
| `npm ci` (fresh, node_modules removed) | pass, 0 vulnerabilities |
| `npm audit --audit-level=high` | pass, 0 vulnerabilities |
| `npm run lint` (`eslint --max-warnings=0`) | pass |
| `npm run typecheck` (`next typegen && tsc --noEmit`) | pass |
| `npm test` (Vitest) | pass, 3 files / 30 tests |
| `npm run build` | pass, `/` and `/_not-found` static |

Tests: design-token contrast checker (14 documented pairs recomputed and matched to DESIGN_SYSTEM.md; CSS tokens in sync), fail-closed env validation (rejects production, live payment, secret key in public var, never echoes values), OpenAPI 3.1 structure (75 unique API-NN operations, actor/responses present, all internal `$ref` resolve).

### Not run / not applicable
- `test:db`, `test:integration`, `test:e2e`, `scan:secrets`: not defined yet (B06-02+). CI skips DB and browser steps until `supabase/migrations` and `playwright.config.*` exist.
- No Supabase project, Docker DB, hosted service, external email or deployment used. `.env.example` holds local placeholders only.
- GitHub Actions result: see the PR checks (not claimed here).

## B06-02 — Local Supabase, migrations, roles, RLS

- Branch: `agent/B06-02`. Starting SHA: `93bcfa4` (main after #42).
- Tools: Supabase CLI 3.6.0 (npm, exact pin), Docker 29.9.3, local PostgreSQL **17.12** (`select version()`), pgTAP 1.3.3, pg_prove image 3.36.
- Config: `supabase/config.jsonc` from `supabase init`, `api.auto_expose_new_tables: false`.

### Migrations (applied in order from empty by `supabase db reset --local`)
| File | Content |
|---|---|
| 000100_schemas_and_roles | app_private, app_api; revoke + default-privilege revokes; NOLOGIN runtime roles |
| 000200_types_and_helpers | 20 enums, `touch_updated_at`, `reject_mutation`, `advance_minor` |
| 000300_identity_catalog | 11 identity/catalog tables |
| 000400_guest_and_booking | 7 guest and booking/slot tables, booking immutability trigger function |
| 000500_payment_operations | 9 payment/operations tables, payment guard function |
| 000600_triggers_rls_grants | triggers, RLS enable+force on all tables, privilege sweep |

### Local results (2026-12-11)
| Command | Result |
|---|---|
| `npm run test:db` (start, reset from empty, pgTAP) | pass, 2 files / 43 tests |
| `SUPABASE_DB_URL=x npm run db:reset:local` | refused, exit 2 (hosted guard) |
| `npm run lint`, `typecheck`, `test` | pass |

pgTAP covers: 27 tables by name, RLS enabled+forced, zero policies, no schema usage/table/function privilege for anon/authenticated/service_role/runtime roles, empty search_path on all functions, NOLOGIN/NOBYPASSRLS runtime roles, direct reads denied (42501) as anon/authenticated/service_role; owner XOR, money sum, offer-worker FK, one booking per guest, booking immutability, slot shape and one row per worker/date, cross-worker slot FK, guest grant scope/owner, one unresolved payment attempt, validated evidence and no regression, append-only events/audit, null-safe open case, audit actor shape, advance rounding and bigint overflow.

### Not run / not applicable
- Narrow routines, per-routine RLS policies and concurrency/lock-order tests: B06-03+ and B07-01.
- Pooler, TLS and hosted role compatibility: not verified (no hosted project, not authorized).
- GitHub Actions result: see PR checks.

## B06-03 — Fictional seed and public catalogue projections

- Branch: `agent/B06-03`. Starting SHA: `e1d5d95` (main after #43). Added `pg` 8.23.1 / `@types/pg` 8.23.1 (exact).
- Seed: 30 workers (26 published), 5 cities (1 inactive), 7 categories (1 inactive), 63 offers (1 inactive), 10 blocked dates. Fictional names with placeholder surnames, `workerNN@example.invalid`, `is_demo = true`.

### Local results (2026-12-11)
| Command | Result |
|---|---|
| `npm run test:db` (reset with seed + pgTAP) | pass, 3 files / 70 tests |
| `npm run lint`, `typecheck` | pass |
| `npm test` (Vitest) | pass, 7 files / 70 tests |
| `npm run build` | pass; 5 dynamic `/api/v1` routes |
| `next start` + curl against local DB | API-01/02/03/04/63 return 200 with contract shapes; unknown param, limit 51, garbage cursor → 400; pending worker → 404; no `WB_DB_READ_URL` → 503 |

pgTAP B06-03 checks: deterministic IDs and `.invalid` emails; EXECUTE only for app_read (not anon, not internal helpers); all app_api routines owned by wb_routine_owner; app_read cannot read tables; inactive city/category/offer hidden; exactly 26 published workers; WorkerCard/WorkerPublic key allowlists; city/date filters; price_asc order; two pages cover all workers; cursor bound to filters; 90-day availability cap.

### Not run / not applicable
- The curl check connected as `postgres` (routines are SECURITY DEFINER so results are the same); an `app_read` login is environment-provisioned and was not created.
- No images seeded and no URL signer yet (B07-05); ratings are null until reviews exist.
- Catalogue UI pages are on the frontend track, not in this PR.

## B06-04 — Account auth, role guards, invites, staff MFA

- Branch: `agent/B06-04`. Starting SHA: `aaa4f3c` (main after #64).
- Local stack: `supabase start` (DB, Auth v2.199.0, PostgREST, Kong; other services excluded), TOTP enabled in `supabase/config.jsonc`.

### Local results (2026-12-11)
| Command | Result |
|---|---|
| `npm run test:db` | pass, 4 files / 92 tests |
| `npm test` | pass, 15 files / 183 tests (19 auth unit tests) |
| `npm run lint`, `typecheck`, `build` | pass; 10 auth routes + proxy |
| End-to-end against local Supabase Auth + DB (`next start`, app_read/app_mutate given local-only logins for the run) | pass, see below |

End-to-end run: signup → 202 (also 202 for an existing email); wrong password → 401; login → 200 customer, created via `register_customer`; customer on `/auth/mfa` → 403; logout → 204, then 401; invite accept with wrong token → 400, with fixture token → 200 worker; worker login → 200; MFA status → `enroll`; enroll → factor + secret; wrong TOTP → 400; correct TOTP → 200 `aal2`; status → `none`. POST without trusted Origin → 403 `CSRF_INVALID`; no auth env → 503.

pgTAP B06-04 checks: EXECUTE boundaries (app_read / app_mutate / anon / authenticated), DB-only role resolution, customer registration idempotent and never changes an existing role, blank name rejected, routine owner cannot insert an admin (RLS 42501), role update blocked, sole admin cannot be suspended but can once a second admin exists, invite wrong nonce / already-bound identity / reuse rejected, exact account bound, audit rows written.

### Not run / not applicable (B06-04)
- Admin login with MFA end-to-end: admin fixture has no password (operator provisioning); covered by unit tests and DB tests.
- Reset-complete (API-10) end-to-end needs the recovery email link (mail capture excluded in this run); unit-tested only.
- Hosted Supabase Auth settings (email confirmation, TOTP, redirect allow-list) not verified; no hosted project.

## B06-05 — Guest verification, CSRF, rate limits, local mail capture

- Branch: `agent/B06-05`. Starting SHA: `25e9cf2` (main after #67/#68, MVP CI success).

### Local results (2026-12-11)
| Command | Result |
|---|---|
| `npm run test:db` | pass, 5 files / 121 tests (29 guest) |
| `npm test` | pass, 17 files / 198 tests (14 guest unit tests) |
| `npm run lint`, `typecheck`, `build` | pass; 4 guest routes |
| End-to-end against local DB (`next dev`, app_read/app_mutate/app_delivery given local-only logins for the run, random local keys) | pass, see below |

End-to-end run: first page load sets `__Host-wb_pre` (Secure, HttpOnly, SameSite=Lax, Path=/). Start without X-CSRF-Token → 403 `CSRF_INVALID`; foreign Origin → 403; checkout start → 202 `{challengeId, expiresIn 600, resendAfterSeconds 60, codeLength 8}`, `Cache-Control: no-store`; resend within 60 s → 429 `Retry-After: 60`; `npm run mail:capture` wrote one file to `.mail-capture/` for the normalized address; wrong code → 400 `INVALID_PROOF`; right code → 200 checkout grant + CSRF token; replay → 400; session → 200 checkout; logout with the pre-session token → 403, with the guest token → 204; session after logout → 401 `GUEST_PROOF_REQUIRED`; track with a wrong email → same 202 shape, no outbox row; step-up without a grant → 401. Outbox row ended `sent` with payload purged.

pgTAP B06-05 checks: EXECUTE boundaries (app_mutate / app_read / app_delivery / anon / service_role), checkout outbox exactly once, 60 s cooldown, wrong code and wrong pre-session fail and are counted, single use, session and logout, lock after 5 failures rejects the right code, decoy track never delivered and never verifies, matching track yields a booking grant, step-up refused without grant and bound to the caller's grant, worker claims only real messages, payload purged after delivery. Structure tests now also cover the two new owner roles (no table-level grants, NOLOGIN/NOBYPASSRLS, policy allow-list without DELETE).

### Not run / not applicable (B06-05)
- Real email delivery: not authorized (`WB_MAIL_SEND_BUDGET=0`); capture only.
- Concurrency under parallel requests is covered by advisory locks and `for update` row locks, not by a load test.
- Frontend forms for guest checkout/track (ChatGPT, B06-07) are not part of this PR; they use `getGuestCsrfToken()`.

## B06-08 (slice 1) — Live catalogue pages

- Branch: `feat/B06-08-live-catalog` (from main `a6181c0`). No schema, RLS, API or package change.

### Local results (2026-12-13)
| Command | Result |
|---|---|
| `npm run lint`, `typecheck`, `check:planning` | pass |
| `npm test` | pass, 35 files / 312 tests (7 new in `tests/unit/catalog-pages.test.ts`) |
| `npm run test:e2e` (builds, mock mode, desktop + 360px) | pass, 56 passed, 2 skipped |
| Live `next dev` with `WB_DB_READ_URL` against local Supabase seed | pass, see below |

Live run: `/workers` lists the seeded workers; `?city=dhaka&category=photography` shows only Dhaka photographers; `?date=2027-02-30` shows field errors and makes no DB call; `/workers/ayaan-photography-1` renders the seeded profile (API-04 returns 90 days); `/workers/nope` renders not found. No "uncached data" errors after adding the route `loading.tsx` boundaries.

### Not run / not applicable
- Checkout, track, result and dashboard wiring: later B06-08 slices.
- Worker images: media signing arrives with storage (B07-05), so live tiles show no photo yet.

## B06-08 (slice 2) — Live guest checkout

- Branch: `feat/B06-08-guest-checkout` (from main `af100ec`). No schema, RLS, API, package or workflow change.

### Local results (2026-12-13)
| Command | Result |
|---|---|
| `npm run lint`, `typecheck` | pass |
| `npm test` | pass, 36 files / 319 tests (5 driver unit, 1 live DOM flow, 1 loadCheckout) |
| `npm run test:e2e` (builds, mock mode, desktop + 360px) | pass, 56 passed, 2 skipped |
| Live browser run (`next build` + `next start`, local Supabase, mail capture, fake gateway) | pass, see below |

Live run (headless Chrome): profile → offer link → checkout shows the local-demo note and 89 open dates; choosing a date and "Holud" returns the server quote (advance BDT 2,550.00); details with address → API-11 202; the 8-digit code from `.mail-capture/` → API-12 200; terms accepted → API-15 201 and API-19 200; the browser lands on `/api/v1/payments/fake/checkout/<tran>`. DB: newest booking `pending_payment`, event type `holud`, one payment attempt.

Note: `next start -H 127.0.0.1` builds request URLs with `localhost`, so a local browser run on 127.0.0.1 needs `APP_ORIGIN=http://127.0.0.1:3100`; otherwise the exact-Origin check answers 403 `CSRF_INVALID` (correct behaviour).

### Not run / not applicable
- Signed-in customer checkout: later slice (needs the account UI wiring).
- `/booking/result` still shows the preview state; wiring it to API-20 is the next slice.

## B06-08 (slice 3) — Live booking result and tracking

- Branch: `feat/B06-08-result-track` (from main `5688073`). No schema, RLS, API, package or workflow change.

### Local results (2026-12-14)
| Command | Result |
|---|---|
| `npm run lint`, `typecheck`, `check:planning` | pass |
| `npm test` | pass, 38 files / 326 tests (3 helper unit, 4 DOM: result none/retry/confirmed, live tracking) |
| `npm run test:e2e` (mock mode, desktop + 360px) | pass, 56 passed, 2 skipped |
| Live browser run (`next start` with `APP_ORIGIN`, local Supabase, mail capture, fake gateway) | pass, see below |

Live run (headless Chrome): guest checkout for a Nusrat Sample offer → fake gateway "Pay (success)" → "Return to WeddingBook" (API-22) → `/booking/result` with no query string shows reference, status Confirmed, verified advance BDT 2,700.00, outstanding BDT 6,300.00 and masked contact. A fresh browser on `/booking/result` sees "no booking for this browser". The same fresh browser tracks the booking with reference + email + captured 8-digit code and sees the same confirmed booking; its "See payment status" link opens the result page for that grant.

### Not run / not applicable
- Signed-in customer views: slice 4. Customer checkout: later slice.
- Guest cancellation UI (API-18 with step-up): later slice.

## B06-08 (slice 4) — Live customer account pages

- Branch: `feat/B06-08-customer-account` (from main `c922939`). No schema, RLS, API, package or workflow change. Auth landing paths changed (owner review).

### Local results (2026-12-16)
| Command | Result |
|---|---|
| `npm run lint`, `typecheck`, `check:planning` | pass |
| `npm test` | pass, 42 files / 346 tests (3 helper unit, 7 DOM: sign-in validation/success/wrong password, signup, profile changed-fields/409/phone) |
| `npm run test:e2e` (mock mode, desktop + 360px) | pass, 64 passed, 2 skipped |
| Live browser run (`next start` with `APP_ORIGIN`, local Supabase) | pass, see below |

Live run (headless Chrome, seed users with a local-only password set in the local DB): signed-out `/dashboard/bookings` → `/login`. Wrong password shows the generic message. Correct password lands on `/dashboard/bookings` with the empty state. A customer booking created through API-15 (X-WB-Actor-Mode customer) then shows in the list with its reference and "Awaiting advance payment". Profile edit (name + phone) saves and survives a reload. Sign out → `/`, and `/dashboard/profile` then goes to `/login`. Register and forgot-password show the neutral confirmations. A worker signs in to `/worker/dashboard` and sees the customer-only notice on `/dashboard/bookings`.

### Not run / not applicable
- Email confirmation and password-reset completion links (local mail service not started); signup only checked for the neutral 202 answer.
- Customer checkout from the checkout page (actor mode customer) and the guest cancellation UI: slice 5.

## B06-08 (slice 5) — Customer checkout and cancellation UI

- Branch: `feat/B06-08-customer-checkout-cancel` (from main `a3636c9`). No schema, RLS, API, package or workflow change.

### Local results (2026-12-16)
| Command | Result |
|---|---|
| `npm run lint`, `typecheck`, `check:planning` | pass |
| `npm test` | pass, 42 files / 353 tests (3 cancel client unit, 3 cancel panel DOM, 1 customer checkout DOM) |
| `npm run test:e2e` (mock mode, desktop + 360px) | pass, 64 passed, 2 skipped |
| Live browser run (`next start` with `APP_ORIGIN`, local Supabase, mail capture, fake gateway) | pass, see below |

Live run (headless Chrome):
1. Signed-in customer opens a checkout. Name and phone are prefilled, and the flow has no code step.
2. Fake gateway "Pay (success)" → "Return to WeddingBook" lands on `/dashboard/bookings`.
3. "View and manage" shows "Advance received, booking confirmed".
4. Cancelling with a reason gives "Cancellation requested". After a reload the cancel action is gone.
5. In a fresh browser, a guest checkout with an email code, left unpaid, then `/booking/result` with Cancel → reason → step-up code (captured mail) → confirm gives "The booking is cancelled".
6. DB: the customer booking is `cancellation_requested` with 1 cancellation request row; the guest booking is `cancelled`.

### Not run / not applicable
- Refund processing for cancellation requests (admin side, later batch).

## Royal design and animated home page (D-60)

- Branch: `feat/royal-home` (from main `ae798be`). No schema, RLS, API, package or workflow change.

### Local results (2026-12-25)
| Command | Result |
|---|---|
| `npm run lint`, `typecheck`, `check:planning` | pass |
| `npm test` | pass, 43 files / 358 tests (5 new DOM tests: pause, off-screen stop, tilt, touch and reduced motion, loading button) |
| `npm run test:e2e` (mock mode, desktop + 360px) | pass, 70 passed, 2 skipped (new: home search, pause control, reduced motion) |
| Screenshots in EN and BN at 1280px and 360px | reviewed, no horizontal scroll |

### Not run / not applicable
- Safari, Firefox and real phones; only headless Chrome was used. Frame rate on low-end phones was not measured.
- Scroll-linked entrances need `animation-timeline`; browsers without it show the content without the effect.
