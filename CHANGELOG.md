# Changelog
## Batch 02 — 2026-12-08
- Imported Batch 01 baseline, retained in Git history.
- Replaced vendor-centric design with individual workforce and standalone services.
- Guest checkout without account; scoped contact verification.
- One admin sufficient, no numeric cap; trusted access and audit.
- Added editable UML sources, architecture options, HLD/LLD, stack proposal, traceability and validation.
- Added secret exclusions, revised project records and Batch 03 handoff. Planning only.

## Batch 03 — 2026-12-08
- Added 27 proposed app-table schema and editable ERD.
- Designed worker/date transactional exclusivity, guest principal and grant isolation, narrow DB roles/RLS, 66 API operations and sandbox payment reconciliation.
- Added 16-threat model, acceptance scenarios and full FR/NFR traceability; recorded provisional assumptions and verified structural consistency.
- Added next UI/UX batch handoff. Planning only; no deployed schema, API, sandbox integration, runtime security tests or live payments.

## Batch 04 — UI/UX design
- Added role-specific sitemap, 27 screen/route groups, guest/customer/worker/admin journey specifications, component contracts, bilingual copy and responsive/accessibility rules.
- Added four editable SVG boards (28 representative frames), 14 checked static token contrast pairs, requirement traceability and usability acceptance scenarios.
- Recorded nine API/operational contract gaps without changing Batch 03 API IDs, and added docs/REVIEW.md plus Batch 05 handoff. Static design only, no running prototype or runtime tests.

## Batch 05 — Development automation and implementation readiness
- Verified candidate Next.js/Node supported release families and official framework/Auth/CI guidance; exact pins deferred to approved bootstrap.
- Added repository conventions, environment contract and placeholder template, local fake/sandbox boundaries, synthetic demo policy.
- Addressed nine UI/API gaps at design level; preserved API-01–66 paths/IDs, added API-67–75, OpenAPI draft, provider/MFA/guest/consent and schema clarifications; no new table.
- Prepared 24 implementation tasks, Codex master prompt and handoff, CI/test plan and inactive workflow example, readiness gates and consolidated owner review. No application code, active workflow or runtime test.

## Baseline approval — 2026-12-08
- Owner approved reviewed planning baseline and local-demo defaults; integrated PRs #1–4 in order using merge commits; final approved design SHA 4f85f958f81e869b89f6ffc79c3070a544fc7724, identical tree to reviewed head.
- Recorded approval, merge evidence, and local-only B06 handoff; aligned review/progress/decision/gate records. No application code, active CI, paid/hosted service, live payment or deployment.

## Repository housekeeping — 2026-12-08
- Organized README, documentation index, contribution/security guidance, PR and issue templates, and Batch 06 tracker; retained all approved planning files and historical branches.
- Updated task navigation and local artifact ignores. No application code, active workflow, repository settings, hosted services or deployment. Administration limitations documented in docs/dev/REPOSITORY_MAINTENANCE.md.

## Documentation consolidation — 2026-12-08
- Consolidated project context and six short requirements notes in docs/PRODUCT.md; combined roadmap, progress and task register in docs/STATUS.md. Moved review, decisions, contributing and diagrams under docs/. Combined redundant next-batch and maintenance notes with existing implementation documents. Historical content remains in earlier commits.
- Updated documentation links, agent entry point and planning checker. No change to approved product, API, schema, UI design, execution scope, application code or remote settings.

- Consolidation source checks: 285 local links across 68 Markdown files resolved; 41 planning task IDs, 30 requirement IDs, 75 API operations, 810 OpenAPI references, 27 matching schema/ERD names and 24 pending implementation tasks retained. Python checker updated but not executed; no runtime tests.

## B06-01 — Project bootstrap — 2026-12-11
- Added Next.js 16.5.1 + React 19.3.1 + TypeScript 6.0.3 app (App Router, `src/`), Tailwind CSS 4.3.5 and exact-pinned `package-lock.json`; Node 24.24.0 / npm 11.21.3.
- Added public UI shell (header, footer, skip link, landing placeholder) using DESIGN_SYSTEM tokens; no fake booking or worker data.
- Added Supabase browser/server client helpers (publishable key only, no service role) and fail-closed env validation rejecting production/live payment.
- Added Vitest unit tests (token contrast design check, env validation) and OpenAPI structural contract test; scripts `lint`, `typecheck`, `test`, `test:unit`, `test:contract`, `build`.
- Existing MVP CI workflow now has an app to run against. No database, hosted service or deployment.

## B06-02 — Local database schema — 2026-12-11
- Added Supabase CLI 3.6.0 (exact pin) local config with Data API auto-expose off.
- Added six ordered migrations: private `app_private`/`app_api` schemas, 27 tables from docs/data/SCHEMA.md, enums, indexes, owner/actor XOR, slot shape, money, payment uniqueness and null-safe open-case constraints.
- Added triggers: booking owner/worker/date/quote immutability and no terminal resurrection, validated payment never regresses, append-only audit/payment evidence.
- RLS enabled and forced on all 27 tables with no policies (deny by default); no grants to anon/authenticated/service_role or runtime roles; NOLOGIN runtime roles app_read/app_mutate/app_payment/app_delivery/app_operator and routine owner.
- Added `advance_minor` integer-poisha helper and pgTAP suites (43 tests); scripts `db:start`, `db:stop`, `db:reset:local`, `test:db` (guarded against hosted targets).

## B06-03 — Demo catalogue and public catalogue API — 2026-12-11
- Added deterministic fictional seed (`supabase/seed.sql`): 4 active + 1 inactive city, 6 active + 1 inactive category, 30 demo workers (26 published; pending, draft, suspended profile and suspended account hidden), offers, blocked dates, `.invalid` emails only.
- Added migration 000700: SECURITY DEFINER routines in `app_api` owned by `wb_routine_owner` for API-01/02/03/04/63, SELECT-only RLS policies and column grants for public fields, EXECUTE for `app_read` only. Filter-bound cursor, deterministic sorts, advisory availability.
- Added shared zod contracts (`src/lib/types/catalog.ts`), seed-generated frontend mocks (`src/lib/mocks/catalog.ts`), server repository with input validation and fail-closed output parsing, and `/api/v1` route handlers (503 when the DB is not configured).
- pgTAP now 70 tests; Vitest 70 tests.

## B06-04 — Account auth and role guards — 2026-12-11
- Migration 000800: `wb_identity_owner` routine owner; `resolve_actor` (app_read), `register_customer` and `accept_worker_invite` (app_mutate) with narrow column grants and policies (self-registration can only create an active customer; invite acceptance only invited worker -> active worker). Account trigger: role immutable, bound identity cannot be replaced, last active admin cannot be deactivated (advisory-lock serialized).
- Seed fixtures: one admin, one customer, one outstanding worker invite (fictional, local only).
- Server: actor resolution from verified JWT claims + live DB role, deny-by-default `authorize` (admin always needs AAL2), Origin-based CSRF check, Supabase Auth adapter, `src/proxy.ts` session refresh, routes API-06..10 and API-70..74 under `/api/v1/auth`.
- Local Supabase config enables TOTP MFA. pgTAP 92 tests; Vitest 183 tests; end-to-end run against local Supabase Auth.

## B06-05 — Guest verification, CSRF and rate limits — 2026-12-11
- Migration 000900: `wb_guest_owner` and `wb_delivery_owner` (NOLOGIN, NOBYPASSRLS, column grants, no DELETE policies). Routines `guest_start_challenge`, `guest_verify_challenge`, `guest_logout` (app_mutate), `guest_session` (app_read), `outbox_claim` / `outbox_complete` (app_delivery). Durable cooldown, hourly and IP budgets under advisory locks; resend expires the previous challenge; failed attempts always commit; track mismatch returns a same-shape decoy that is never delivered; step-up derives booking and destination from the live grant.
- Server `src/server/guest/`: key loading (distinct 256-bit keys, versioned AES-256-GCM keyset), email normalization, 8-digit codes, opaque 256-bit tokens stored as digests, session-bound CSRF tokens. Routes API-11/12/13/66 under `/api/v1/guest`. `src/proxy.ts` sets the `__Host-wb_pre` pre-session; verify rotates it.
- Local mail capture `scripts/mail-capture.mjs` (`npm run mail:capture`), refuses outside local/test capture mode, never sends email.
- pgTAP 121 tests; Vitest 198 tests; end-to-end run against local DB.

## B07-01 — Worker calendar: block, unblock and hold expiry — 2026-12-12
- Migration 20261212000100: `wb_calendar_owner`; `calendar_read` (app_read), `calendar_block` / `calendar_unblock` (app_mutate), `expire_stale_holds` (app_operator). Documented lock order, stale hold expired under the slot lock (pending booking → expired, audited), held/reserved never overwritten, past dates refused, audit once per change.
- Server `src/server/calendar/` and routes API-30/31/32 (`/api/v1/worker/calendar`) and API-60/61/68 (`/api/v1/admin/workers/{id}/calendar`), worker for own calendar, admin with AAL2 for any worker.
- `npm run test:db` now also runs a two-connection concurrency check. pgTAP 151 tests; Vitest 213 tests; end-to-end run against local Supabase Auth + DB.

## B07-02 — Booking quote and checkout reservation (backend) — 2026-12-12
- Migration 20261212000200: `wb_booking_owner`; `policy_current` (API-64) and `checkout_quote` (API-14) for app_read, `booking_create` (API-15) for app_mutate. Server-computed exact poisha amounts, offer version / policy / same-city checks under the documented lock order, one hold per worker/date (reusing `lock_slot`, now SECURITY DEFINER), idempotent replay, guest grant conversion, audit.
- Seed: demo policy `content_digest` is now the SHA-256 of `docs/dev/DEMO_POLICY.md` (contract pattern).
- Server `src/server/booking/` and routes `/api/v1/policies/current`, `/api/v1/checkout/quote`, `/api/v1/bookings` (X-WB-Actor-Mode, Idempotency-Key, Origin + session-bound CSRF for guests). Contact fields encrypted per field.
- `npm run test:db` also runs `tests/db/booking-concurrency.mjs`. pgTAP 185 tests; Vitest 233 tests; end-to-end run (guest and customer) against local Supabase Auth + DB.

## B07-03 — Payment attempts, validation, allocation and reconciliation (backend) — 2026-12-12
- Migration 20261212000300: `wb_payment_owner`; `payment_start` / `payment_status` / admin recheck, refund request and case resolve (app_mutate); `payment_session_set`, `payment_initiation_unknown`, `payment_apply_evidence`, `payment_due_checks` (app_payment). One unresolved attempt per booking, deduplicated evidence, allocation exactly once, review cases for amount/currency mismatch, high risk, late capture, extra capture and provider id conflicts. Sandbox environment only.
- Server `src/server/payment/`: local fake gateway (signed validation ids, ledger in `.fake-gateway/`), SSLCommerz **sandbox** adapter (fixed sandbox host, not called in tests), exact BDT/poisha conversion, polling job.
- Routes API-19/20 (`/api/v1/bookings/{id}/payment-attempts`, `/payment-status`), API-21/22 (`/api/v1/payments/sslcommerz/ipn`, `/return/{outcome}` → 303 `/booking/result`), API-54/55/56 (admin, AAL2), internal `/api/v1/internal/payment-poll` (Bearer `WB_JOB_AUTH_SECRET`), local-only fake checkout pages.
- `npm run test:db` also runs `tests/db/payment-concurrency.mjs`. pgTAP 228 tests; Vitest 266 tests; end-to-end run against local Supabase Auth + DB with the fake gateway.

## B07-04 (backend slice) — Booking history and booking detail — 2026-12-13
- Migration 20261213000100: read-only `booking_list` (API-16) and `booking_detail` (API-17) owned by `wb_booking_owner`, executed by app_read; owner check `booking_reader` (active customer, or the live booking-scope guest grant of exactly that booking; everyone else gets a generic 404).
- Server `src/server/history/`; routes `GET /api/v1/bookings` (customer, keyset cursor) and `GET /api/v1/bookings/{id}` (customer or guest). Contact is decrypted and masked on the server; the API-20 payment summary is included.
- pgTAP 252 tests (24 new); Vitest 293 tests (7 new); end-to-end run against local Supabase Auth + DB.

## B07-04 (slice 2) — Booking cancellation (API-18) — 2026-12-13
- Migration 20261213000200: `booking_cancel` (app_mutate, owner `wb_booking_owner`). `pending_payment` → `cancelled` and the owned hold is released; `confirmed` → `cancellation_requested` with one pending cancellation request (slot kept; decision and refund are admin work). Idempotency-Key with keyed fingerprint; audit. Guests need a fresh step-up (10 minutes, same booking), otherwise `STEP_UP_REQUIRED` (WB403).
- Route `POST /api/v1/bookings/{id}/cancel` (exact Origin, X-WB-Actor-Mode, guest CSRF).
- pgTAP 274 tests (22 new); Vitest 296 tests; end-to-end run including guest step-up via API-11/12.

## B07-04 (slice 3) — Customer profile (API-24/25) — 2026-12-13
- Migration 20261213000300: `customer_profile_get` (app_read) and `customer_profile_update` (app_mutate), owner `wb_identity_owner`. Only the active customer of the verified subject; displayName and phone only (email stays with the auth provider); optimistic concurrency with `expectedUpdatedAt` (stale → 409 `PROFILE_CHANGED`); audit records changed field names, not values.
- Route `GET/PATCH /api/v1/customer/profile` (auth wrapper: exact Origin on PATCH, live customer role).
- pgTAP 268 tests (16 new); Vitest 297 tests; end-to-end run against local Supabase Auth + DB.

## B06-08 (slice 1) — Live catalogue pages — 2026-12-13
- `/workers` and `/workers/[slug]` read the real catalogue (API-01/02/03/04/63) when `WB_DB_READ_URL` is set; fictional mocks otherwise.
- New `src/server/catalog/pages.ts` (validated filters, bounded cursor paging, Dhaka-day 90-day availability) and route `loading.tsx` fallbacks.
- Vitest 312 tests (7 new); Playwright 56 passed (mock mode); live check against local Supabase.

## B06-08 (slice 2) — Live guest checkout — 2026-12-13
- `/checkout/[offerId]` runs the real guest flow when configured: server quote, email code (API-11/12), booking (API-15) and fake-gateway payment start (API-19); fictional preview otherwise.
- New `src/lib/booking/checkout-driver.ts` (mock and live drivers, safe redirect allowlist); `loadCheckout` in `src/server/catalog/pages.ts`; route `loading.tsx`; `booking.live` messages in EN/BN.
- Vitest 319 tests (7 new); Playwright 56 passed (mock mode); live browser run against local Supabase.

## B06-08 (slice 3) — Live booking result and tracking — 2026-12-14
- `/booking/result` shows the booking of this browser's guest grant with server-verified payment state (API-66/17/20), with pay/retry (API-19) and re-check; no trust in gateway return parameters.
- `/booking/track` runs the real email-code lookup (API-11 track, API-12, API-17) and links to the result page.
- New `src/lib/booking/live-booking.ts`, `src/server/history/pages.ts`, `LiveResult` and `LiveBookingSummary`; `booking.result` and `tracking.live` messages in EN/BN.
- Vitest 326 tests (7 new); Playwright 56 passed (mock mode); live browser run: checkout → fake pay → result (confirmed) → tracking in a fresh browser.

## B06-08 (slice 4) — Live customer account pages — 2026-12-16
- `/login`, `/register`, `/forgot-password` use the real auth APIs (API-07/06/09) with generic answers; login lands on the role's real page.
- `/dashboard/bookings` (API-16) and `/dashboard/profile` (API-24/25) for signed-in customers; signed-out users go to sign-in, staff see a customer-only notice; sign-out via API-08.
- New `src/server/customer/pages.ts`, `src/lib/customer/account-api.ts`, `src/components/customer/*`; `customer` messages in EN/BN.
- Vitest 346 tests (10 new); Playwright 64 passed (mock mode); live browser run: sign-in → bookings → profile edit → sign-out, worker blocked.

## B06-08 (slice 5) — Customer checkout and cancellation UI — 2026-12-16
- Signed-in customers book on `/checkout/[offerId]` without an email code (actor mode customer), with name and phone prefilled from their profile.
- New `/dashboard/bookings/[id]`: booking status, pay/retry and cancel for the customer's own booking; the gateway return sends customers to My bookings.
- Guest cancellation on `/booking/result` with a step-up email code (API-11 step_up, API-12, API-18); confirmed bookings become cancellation requests.
- New `CancelBooking`, `LiveBookingPanel`, `bookingCanceller`, `startPayment` (guest or customer); `booking.result.cancel` and new `customer` messages in EN/BN.
- Vitest 353 tests (7 new); Playwright 64 passed (mock mode); live browser run: customer checkout → fake pay → detail → cancellation request; guest checkout → result → step-up → cancelled.

## Royal design and animated home page
- Shared royal styles for buttons, links that act as buttons, fields, cards, dialogs, navigation and the footer; press, hover, focus, disabled and loading states.
- New home page: 3D shapla on an alpona floor with pointer parallax, marigold garlands, search form to `/workers`, tilting service and worker cards, booking steps, trust section and closing call to action, in EN and BN.
- Pause control for the hero; motion stops off-screen and under reduced motion. Bundled web fonts through `next/font`.

## B07-04 — Booking expiry and hold deadline — 2026-12-29
- Added localized display of the server hold deadline for pending bookings and a distinct expired-reservation state on the live result page; review-required payments continue to suppress retry actions.
- Added focused pending/review/expiry tests. Local unit, DB, lint, typecheck and planning checks passed; production build was blocked by unavailable Google Fonts network access. See [B07 verification](docs/dev/BATCH_07_VERIFICATION.md).
## B08-08 — Final defect repair and release-gate handoff — 2026-12-29
- Fixed the full-route accessibility test's render-timing race by waiting for the main CTA to become visible before keyboard checks.
- Replaced remote Google Font fetching with the D-44 system fallbacks so production builds do not require Google Fonts network access.
- Recorded local quality, database, production E2E and dependency-check results, known limitations, owner authorization and the blocked demo/production release gates in `docs/dev/BATCH_08_VERIFICATION.md`.
