# WeddingBook BD — Product Requirements Document

**Version:** 1.0 (legacy draft; proposed MVP, not owner-approved)  
**Date:** 8 December 2026  
**Market:** Bangladesh | **Pilot:** Dhaka and Chattogram (Chittagong)  
**Currency:** BDT | **Business timezone:** Asia/Dhaka  
**Delivery:** Four-week portfolio/pilot MVP; production payment launch is a separate gate.

## 1. Product vision

WeddingBook BD is a mobile-first marketplace where customers discover, compare and book wedding and event service packages from approved local vendors. Vendors manage their listings, availability and bookings in one place. Administrators verify vendors and handle operational exceptions.

### Problem and value proposition

Event planning often requires contacting multiple vendors individually to obtain prices and availability. WeddingBook BD aims to make package inclusions, prices and available dates transparent, reduce repetitive inquiries, and provide a traceable booking and advance-payment experience.

### Success criteria (pilot targets, not forecasts)

- Publish 30 clearly marked fictional vendors for development/demo, then recruit at least 10 real approved vendors for a pilot.
- A customer can complete discovery, comparison and a sandbox booking without staff intervention.
- Concurrent booking attempts never produce two active reservations for the same vendor/date.
- Every successful payment is independently validated and reconciled to one transaction record.
- All core flows work on a 360 px mobile viewport and desktop.
- Track search-to-detail, detail-to-checkout, checkout-to-confirmed and vendor onboarding completion; establish real baselines before committing to conversion targets.

## 2. Users and access

| Role | Responsibilities |
|---|---|
| Guest | Browse approved vendors and active packages, compare, see date availability, register/sign in. |
| Customer | Manage own profile, create bookings, pay advance, view own bookings, request cancellation, review completed bookings. |
| Vendor | Customer capabilities plus manage own vendor application, packages, gallery, blocked dates and bookings; view own gross booking/advance totals. |
| Admin | Approve/reject/suspend vendors, resolve booking/payment exceptions, moderate reviews, inspect audit trail. |

Users start as customers. A vendor application can be created by an authenticated user; ownership does not itself grant approval. Admin privilege is granted only by a trusted operator. No client may set its own privileged role, booking payment status or vendor approval status. One vendor business per owner for MVP.

## 3. Scope and priorities

### P0 — required

- Public landing page, search and paginated vendor directory.
- Categories: venue, decoration, photography and catering; event types: wedding, holud, engagement, reception, birthday, corporate and other.
- Filter by city, category, event type, event date and maximum package price; sort by price or rating.
- Vendor profiles, galleries, package cards and comparison of up to three packages.
- Customer authentication, availability calendar and single-package booking checkout.
- 30% advance through SSLCommerz sandbox; show bKash only if enabled by merchant configuration.
- Vendor onboarding, packages, calendar, booking dashboard and earnings summary.
- Admin approval, booking/payment exception management and completed-booking reviews.
- Responsive design, keyboard accessibility, validation, empty/error/loading states and basic testing.

### P1 — if core flows are stable

- English/Bangla interface toggle, favorites, email notifications, subtle motion, basic analytics and additional search refinements. Landing-page bilingual copy may be prepared independently of full localization.

### Out of scope

Multi-vendor cart, hourly slots, multiple crews/rooms per vendor, dynamic quotations, automated refunds or vendor payouts, escrow, platform commission, native apps, live chat, AI recommendations, direct bKash API, production card handling and nationwide rollout.

## 4. Functional requirements and acceptance criteria

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-01 | Discovery | Search results include only approved vendors with active matching packages; filters combine correctly, persist in URL and support reset/pagination. |
| FR-02 | Vendor details | Show gallery, location, service types, rating/count, active packages, inclusions, exclusions, price and available dates. Unapproved vendor URLs are not public. |
| FR-03 | Compare | Select 2–3 packages; compare vendor, price, inclusions, limits, duration and estimated advance. Comparison never guarantees availability. |
| FR-04 | Auth | Sign up, verify email, sign in/out, reset password. Protected pages reject unauthorized access server-side. |
| FR-05 | Availability | Past dates, blocked dates, held dates and confirmed reservations cannot be booked. Public calendar exposes availability only, never customer details. |
| FR-06 | Checkout | Signed-in customer selects one package/date, supplies contact details, event type, guest count, address and notes, reviews immutable price/policy summary and accepts terms. Server revalidates availability and price. |
| FR-07 | Payment | Create a unique payment attempt and hosted checkout session server-side. Confirmation requires provider validation and matching amount, currency and transaction ID; repeated notifications cannot duplicate confirmation. |
| FR-08 | Customer dashboard | List only own bookings, display status, advance, balance and booking reference; permit cancellation requests under published policy. |
| FR-09 | Vendor onboarding | Vendor submits business details and sample images; admin approves/rejects with reason. Pending or suspended listings do not appear publicly. |
| FR-10 | Vendor dashboard | Vendor can manage own packages, images and available dates; view own bookings and gross totals; cannot overwrite payment state or edit another vendor. |
| FR-11 | Booking fulfilment | Vendor may mark confirmed bookings completed after event date; admin can resolve disputes. Booking completion does not imply that an offline balance was collected. |
| FR-12 | Reviews | One review (1–5 stars, optional comment) per completed booking by its customer; hide moderated reviews from public aggregates. |
| FR-13 | Admin | Admin can inspect applications, suspend vendor listings, moderate reviews, resolve cancellation/refund exceptions and view audit events; sensitive mutations log actor and reason. |

## 5. User flows

**Customer:** Home → search/filter → vendor detail → compare (optional) → select package/date → sign in if necessary → event information → checkout summary → create reservation → gateway → pending/result page → verified confirmation → dashboard → completed event → review.

**Vendor:** Register → vendor application → admin review → approved dashboard → create/activate packages and gallery → set blocked dates → receive confirmed bookings → fulfil event → mark completed.

**Admin:** Secure sign-in → approval queue → verify application → approve/reject → monitor bookings/payment exceptions → resolve cancellations → moderate reviews → audit log.

**Payment failure:** Return to booking result → verify current state → retry only while eligible or make a new reservation after expiration. Never silently charge again.

## 6. Pages and routes

| Route | Audience | Purpose |
|---|---|---|
| `/` | Public | Hero, search, categories, featured vendors, how it works, trust/FAQ and footer. |
| `/vendors` | Public | Filters, search results, comparison selector. |
| `/vendors/[slug]` | Public | Profile, gallery, packages, reviews and calendar. |
| `/compare` | Public | Comparison table. |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Public | Authentication. |
| `/auth/callback` | Public callback | Complete supported authentication redirect securely. |
| `/checkout/[packageId]` | Customer | Date, event information, order summary and payment. |
| `/booking/result/[bookingId]` | Customer | Verified/pending/failure state, next action. |
| `/dashboard`, `/dashboard/bookings/[id]` | Customer | Booking list and detail, cancellation and review. |
| `/dashboard/profile` | Customer | Profile and contact preferences. |
| `/vendor/apply` | Authenticated | Vendor application. |
| `/vendor/dashboard`, `/vendor/bookings/[id]` | Vendor | Operational overview and booking details. |
| `/vendor/profile`, `/vendor/packages`, `/vendor/calendar`, `/vendor/earnings` | Vendor | Listing, service inventory, calendar, earnings summary. |
| `/admin`, `/admin/vendors`, `/admin/bookings`, `/admin/payments`, `/admin/reviews`, `/admin/audit` | Admin | Moderation and operations. |
| `/about`, `/contact`, `/faq`, `/terms`, `/privacy`, `/cancellation-policy` | Public | Support and reviewed policies. |

## 7. Booking, availability and payment rules

### Availability model

For MVP, each vendor can fulfil only one event per local calendar date, across all packages. This is deliberately conservative. Store event dates as PostgreSQL `date`; store timestamps as `timestamptz`. All past-date checks use Asia/Dhaka.

`calendar_slots` is the single source of reservation exclusivity, with a unique `(vendor_id, event_date)` constraint. A slot is either blocked, held or reserved. Absence of a slot means open (subject to vendor and package eligibility). All create/release/block/confirm operations run in a database transaction through restricted server-side functions. Lock or atomically upsert the slot, never rely on a UI availability check. Expired holds may be reclaimed transactionally; a scheduled cleanup is supplementary, not required for correctness. A vendor cannot block a held/reserved date.

### Booking state machine

- `pending_payment` → `confirmed`, `expired`, `cancelled`, or `payment_review`.
- `confirmed` → `completed`, `cancellation_requested`, or `payment_review` (exception only).
- `cancellation_requested` → `confirmed` (denied) or `cancelled` (approved and financial resolution recorded).
- `expired` / `cancelled` → `payment_review` only for unexpected verified funds or other exceptional reconciliation.
- `payment_review` → `confirmed` only if a valid active reservation can be secured and funds match; otherwise resolve to `cancelled` or `expired`, with refund handling recorded. Never displace another reservation.
- `completed` is terminal for ordinary customer/vendor actions.

Cancellation requests keep the slot reserved until an authorized decision. A cancelled booking releases its slot only if that booking owns it. Preserve full booking history.

### Money and checkout

- Store money as integer poisha (`bigint`), 100 poisha = 1 BDT. Never use floating point for accounting.
- Advance = 30% of package total, rounded to the nearest poisha (half up). Balance = total minus advance.
- Example: package BDT 50,000 → advance BDT 15,000 → remaining BDT 35,000.
- Price, inclusions, policy version and currency are snapshotted at checkout. A vendor price change does not change an existing booking.
- Proposed hold duration: 15 minutes. Server calculates expiration. Make duration configurable and align with gateway session behavior before live launch.
- Reserve a slot and create a booking atomically. Payment session creation occurs separately, with recoverable failure handling and an idempotency key; allow at most one unresolved active payment attempt per booking.
- Use SSLCommerz hosted checkout; do not collect card details. The customer return URL is not proof of payment.
- Receive IPN, call gateway transaction validation, compare amount/currency/transaction ID, check risk result and process atomically. Return URLs may trigger the same reconciliation logic.
- Payment and booking updates are idempotent; unique provider transaction identifiers prevent duplicate credit. An old callback must not downgrade a successful payment. Keep a late or duplicate successful charge visible for manual resolution; do not confirm an expired booking automatically or overwrite another reservation.
- If an amount mismatch, risk flag, unexpected successful payment or late payment occurs, flag it for admin review, preserve records and do not show normal confirmation until resolved. Keep refund status separate from original capture status.
- Remaining 70% is arranged directly with the vendor for MVP; the app displays it as an outstanding balance, not verified collection. Dashboard earnings distinguish confirmed gross booking value, verified advances and expected balances; no payout claim.
- No real funds in MVP. Production merchant approval, payout arrangements, vendor contracts, cancellation/refund terms and operational reconciliation must be settled before live checkout.

## 8. Database design (Supabase PostgreSQL)

Use UUID primary keys unless otherwise specified, foreign keys, UTC timestamps, `created_at`/`updated_at` as appropriate, explicit checks and migrations. Fields below are the logical contract; Codex must implement and test SQL, not simply expose direct unrestricted CRUD.

| Table | Key columns / constraints |
|---|---|
| `profiles` | `id` PK/FK auth.users, `full_name`, `phone`, `avatar_path`; own profile only. |
| `user_roles` | `user_id` FK, `role` (customer/admin), composite PK; managed only by trusted code. Vendor capability derives from ownership/application state. |
| `cities` | `id`, unique `slug`, `name_en`, `name_bn`, `is_active`. |
| `categories` | `id`, unique `slug`, `name_en`, `name_bn`. |
| `event_types` | `id`, unique `slug`, `name_en`, `name_bn`. |
| `vendors` | `id`, unique `owner_id` FK profiles, unique `slug`, `name`, `description`, `city_id` FK, public `service_area`, `status` (draft/pending/approved/rejected/suspended), `is_demo`, `submitted_at`, `approved_at`. Private contact and verification data separate. |
| `vendor_private` | `vendor_id` PK/FK, `business_contact`, `verification_notes`; restricted to owner/admin with notes protected from owner edits. Avoid collecting identity documents in MVP. |
| `vendor_categories` | `vendor_id`, `category_id`, composite PK; FKs. |
| `vendor_images` | `id`, `vendor_id` FK, `storage_path`, `alt_text`, `sort_order`, `is_cover`. |
| `packages` | `id`, `vendor_id` FK, `category_id` FK, `name`, `description`, `price_minor` positive, `currency` BDT, `inclusions` JSON array, `exclusions` JSON array, `duration_hours` nullable positive, `max_guests` nullable positive, `is_active`. Category must belong to vendor. |
| `package_event_types` | `package_id`, `event_type_id`, composite PK; FKs. |
| `bookings` | `id`, unique `reference`, `customer_id` FK, `vendor_id` FK, `package_id` FK, `event_type_id` FK, `event_date`, `guest_count` positive, `contact_name`, `contact_phone`, `event_address`, `notes`, `package_snapshot` JSONB, `policy_version`, `total_minor`, `advance_minor`, `balance_minor`, `currency`, `status`, `hold_expires_at`, `confirmed_at`, `completed_at`, unique `(customer_id, idempotency_key)`. Ensure package belongs to vendor, totals consistent and nonnegative. |
| `calendar_slots` | composite PK `(vendor_id,event_date)`, `kind` (blocked/held/reserved), unique nullable `booking_id` FK, `hold_expires_at`, private `reason`; blocked has no booking, held has expiration, reserved has booking and no expiration. Ensure slot and booking vendor/date agree. |
| `payments` | `id`, `booking_id` FK, `provider`, unique `merchant_transaction_id`, nullable unique `provider_transaction_id` scoped to provider, `expected_minor`, `captured_minor`, `currency`, `status` (initiated/pending/validated/failed/cancelled/expired/review), `refund_status` (none/requested/partial/refunded/failed), `refunded_minor`, `validated_at`, `risk_flag`, `session_id` restricted. |
| `payment_events` | `id`, `payment_id` FK nullable, `event_key` unique, `event_type`, `received_at`, redacted `metadata`, `processed_at`, `error_code`; server/admin only. |
| `cancellation_requests` | `id`, `booking_id` FK, `requested_by`, `reason`, `status` (pending/approved/denied), `resolved_by`, `resolved_at`, `resolution_notes`; at most one open request per booking. |
| `reviews` | `id`, unique `booking_id` FK, `rating` check 1–5, `comment`, `status` (published/hidden), `created_at`. Derive customer/vendor from booking. |
| `audit_logs` | `id`, `actor_id` nullable for system, `action`, `entity_type`, `entity_id`, `reason`, redacted `metadata`, `created_at`; append-only through server. |

### Relationships and indexes

- auth.users 1:1 profiles; profiles 1:0..1 vendors; vendors 1:N packages/images/bookings/slots.
- Vendors N:M categories; packages N:M event types; customers 1:N bookings; bookings 1:N payments/cancellation requests and 1:0..1 reviews.
- Index vendor status/city, category mapping, package vendor/active/price, bookings customer/date and vendor/date/status, slots by date, payments booking/status, and published review aggregation. Use unique constraints and partial unique indexes for active attempts/open cancellation requests.
- Prefer restrict deletion for booking and payment history; deactivate listings instead. Cascades only for safe dependent records. Use a safe public vendor projection, excluding private contacts, customer information and payment records.

## 9. API contract

Use Next.js App Router Route Handlers under `/api`. JSON endpoints use `{ data }` or `{ error: { code, message } }`; use 400 validation, 401 unauthenticated, 403 forbidden, 404 not found, 409 availability/state conflict, 429 rate limited, 500 unexpected. Never leak internal secrets or raw provider payloads. Enforce authorization in server functions and RLS. Gateway endpoints accept provider form posts and use appropriate acknowledgment/redirect responses instead of the JSON envelope.

| Method and path | Access | Purpose |
|---|---|---|
| GET `/api/vendors` | Public | `city`, `category`, `eventType`, `date`, `maxPrice`, `sort`, `page`, `limit` (max 50). |
| GET `/api/vendors/[slug]` | Public | Approved vendor, active packages, public reviews. |
| GET `/api/vendors/[id]/availability` | Public | `from`, `to` (max 90 days), date availability only. |
| GET `/api/packages/compare?ids=...` | Public | Up to 3 active package records. |
| POST `/api/bookings` | Customer | Validate checkout; atomically create hold and booking; require idempotency key. |
| GET `/api/bookings` | Customer | Own bookings, pagination. |
| GET `/api/bookings/[id]` | Authorized participant/admin | Booking detail appropriate to role. |
| POST `/api/bookings/[id]/cancel` | Customer | Cancel eligible pending booking or request confirmed cancellation. |
| POST `/api/payments/initiate` | Booking owner | Create or reuse eligible SSLCommerz payment attempt, return hosted checkout URL. |
| POST `/api/payments/ipn` | Gateway | Validate provider message, reconcile payment and booking. |
| POST `/api/payments/return/[outcome]` | Gateway/browser | Reconcile if possible; redirect to authorized result page. Treat outcome as untrusted. |
| POST `/api/reviews` | Customer | Add review for own completed booking. |
| POST `/api/vendor/application` | Authenticated | Create/submit application. |
| PATCH `/api/vendor/profile` | Owner | Update allowed listing fields; no approval fields. |
| GET/POST `/api/vendor/packages` | Owner | List/create packages. |
| PATCH/DELETE `/api/vendor/packages/[id]` | Owner | Update/deactivate package. |
| POST/DELETE `/api/vendor/images` | Owner | Add/remove own gallery image metadata and authorized storage objects. |
| GET/POST/DELETE `/api/vendor/calendar` | Owner | Read, block/unblock own dates. |
| GET `/api/vendor/bookings` | Owner | Own bookings only. |
| POST `/api/vendor/bookings/[id]/complete` | Owner | Complete eligible confirmed booking. |
| GET `/api/vendor/earnings` | Owner | Gross values, validated advances net of recorded refunds, expected balance; date range. |
| GET `/api/admin/vendors` | Admin | Application queue. |
| PATCH `/api/admin/vendors/[id]` | Admin | Approve/reject/suspend with reason. |
| GET `/api/admin/bookings` | Admin | Search bookings/exceptions. |
| GET `/api/admin/payments` | Admin | Reconciliation queue. |
| POST `/api/admin/bookings/[id]/resolve` | Admin | Authorized state/cancellation resolution with audit. |
| POST `/api/admin/payments/[id]/resolve` | Admin | Record verified manual refund/reconciliation evidence; no pretend refunds. |
| GET `/api/admin/reviews` | Admin | Moderation queue. |
| PATCH `/api/admin/reviews/[id]` | Admin | Publish/hide review. |
| GET `/api/admin/audit` | Admin | Paginated redacted audit log. |

Auth uses Supabase Auth via server/browser clients; profile update may use a restricted server action. Prefer shared domain services over duplicate business logic. Availability and payment writes must use the same transactional rules regardless of entrypoint.

## 10. Technical architecture

- Next.js 15 App Router + TypeScript (requested version; use latest patched 15.x only while supported, verify security status before deploying, plan migration to supported major). Pin dependencies and commit lockfile; do not use `create-next-app@latest` if the intention is specifically v15.
- Tailwind CSS and shadcn/ui (compatible versions); use Server Components for read-heavy pages and Client Components only where interaction requires them.
- Supabase: PostgreSQL, Auth, Storage, RLS, restricted RPCs for atomic transitions. Validate data with Zod or equivalent. Use official SSR authentication approach; verify identity and permissions on server.
- SSLCommerz sandbox, provider credentials server-only. Vercel deployment with separate development/preview and production configuration. Optional motion only after core features; respect reduced-motion settings.
- Suggested repository: `app/`, `components/`, `lib/auth/`, `lib/db/`, `lib/payments/`, `lib/validation/`, `lib/services/`, `supabase/migrations/`, `supabase/tests/`, `tests/`, `docs/`, `seed.json`, `.env.example`.
- Env variable contract: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or compatible project anon key), `SUPABASE_SERVICE_ROLE_KEY` (or supported secret key), `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_ENV=sandbox`, `APP_URL`, `BOOKING_HOLD_MINUTES=15`. Secrets must not appear in browser bundles, logs, Git or seed files.
- Database migrations and repeatable seed import are source-controlled; use fictional vendor data and placeholder/licensed assets. Seed exactly 30 vendors, proposed 15 per city, with 2–3 packages each and deterministic IDs/slugs; mark demos clearly. Do not seed real phone numbers or fabricated reviews presented as real.

## 11. Security, privacy and nonfunctional requirements

- RLS enabled on exposed tables; least-privilege grants. Public sees only approved public data. Customers read own records; vendors read only own business and related booking details necessary for fulfilment; admins use trusted role checks. Restrict state-changing financial/calendar RPCs to trusted server calls or rigorously authorize invokers. Never use user-editable auth metadata as admin proof.
- Separate private from public records; protect verification notes and transaction records. Storage ownership policies, type/size limits (proposed 5 MB per image), safe image processing, and no public private documents.
- Validate inputs, safe redirect targets, rate-limit login/search/checkout/review as appropriate, protect cookie-authenticated mutations against CSRF, and independently validate gateway notifications. Avoid logging PII and payment credentials.
- Use HTTPS, keyboard focus, descriptive labels, alt text, accessible contrast, reduced motion, responsive layouts and meaningful feedback. Target WCAG 2.2 AA as a design goal; verify before claiming compliance.
- Target mobile LCP ≤ 2.5 s, CLS ≤ 0.1 and INP ≤ 200 ms under representative test conditions; real-user measurement is a later validation task. Paginate directory, optimize images, and avoid caching private or stale checkout data.
- Establish backup and restore procedures, error reporting and reconciliation queue. Review data retention, privacy notice, consumer terms, vendor consent and applicable Bangladesh legal/merchant requirements before production; this PRD is not legal approval.

## 12. UI direction

Elegant but practical wedding theme: ivory background, deep burgundy primary, muted gold accents and dark charcoal text. Use readable sans-serif body text, restrained serif headings, and Bangla-capable fallback fonts. Keep search and booking CTA prominent; clear package prices and availability. Never use color alone for statuses. Full UI specification and visual assets belong in a separate `docs/UI.md` (not included in this PRD).

## 13. Four-week implementation roadmap

| Week | Work | Exit gate |
|---|---|---|
| 1 — Foundation | Scaffold pinned Next.js project, shadcn/ui, layout, landing, Supabase migrations/auth/RLS, fictional seed, public directory. | Local setup reproducible; build/lint/typecheck pass; seeded search works; auth and basic RLS tested. |
| 2 — Marketplace | Vendor detail, comparison, vendor application, admin approval, package/gallery management, date calendar and atomic slot/booking RPCs. | Customer can select an eligible date and create a hold; competing requests cannot double-book. |
| 3 — Transactions | Checkout, SSLCommerz sandbox initiation/IPN/return validation, retries, late-payment exceptions, customer and vendor booking dashboards. | Sandbox success/failure/cancellation and duplicate/late callback tests pass; totals and permissions correct. |
| 4 — Pilot demo | Earnings, reviews, admin exception resolution, responsiveness, accessibility, security tests, docs and Vercel preview. | All P0 checks pass, known limitations recorded; demo uses sandbox and fictional data. |

If time is limited, defer P1 localization beyond landing copy, animations, favorites and analytics before compromising payment integrity or authorization.

## 14. Test plan and release gates

- Unit: advance rounding, price snapshots, date/timezone validation, state transitions, filter validation.
- Integration: migrations from empty database, seed repeatability, RLS allow/deny per role, vendor approval visibility, storage isolation, idempotent checkout, competing requests for same date (exactly one hold), vendor blocks versus held slots, stale hold cleanup.
- Payment: valid success, failed/cancelled payment, callback without return, return without trusted validation, invalid amount/currency/transaction, risk flags, repeated/reordered events, callback after hold expiration, double successful payment, network timeouts. Verify no double booking and no double credit.
- End-to-end: guest discovery → customer checkout → sandbox confirmation → vendor sees only own booking → completion → verified review; admin rejection and cancellation flows. Test on mobile and desktop.
- Quality commands: `npm run lint`, `npx tsc --noEmit`, `npm run build`, automated unit/integration/E2E scripts as configured. Add database policy tests using local Supabase where available. Keep README setup instructions and `.env.example` updated.
- Release gate: no unresolved critical authorization, payment, booking concurrency or privacy defects. Production is blocked until vendor agreements, payment merchant activation, payout and refund policy, legal/privacy review, monitoring and operational owner are confirmed.

## 15. Open decisions (owner approval required)

1. Confirm one vendor/one event per day vs later multi-crew or time-slot scheduling.
2. Approve 15-minute reservation holds and the interaction with gateway expiry.
3. Approve cancellation/refund terms, remaining-balance handling and vendor settlement model before real payment.
4. Confirm whether merchant account enables bKash; direct integration is deferred.
5. Confirm platform revenue model (none implemented), real-vendor verification checklist, bilingual scope and brand assets.
6. Confirm Next.js 15 requirement versus starting on a currently supported newer major; version must be security-supported at deployment.

## 16. Instructions for Codex

Read this PRD as a preliminary input. Follow root `AGENTS.md` and the approved design baseline before making application changes. Implement one authorized milestone at a time, keep changes reviewable, and do not implement P1 before P0 is stable. Ask before changing stack or core business rules. Write migrations, server-side validation, tests and acceptance criteria alongside features. Report files changed, commands run, results and remaining blockers. Do not commit or push to GitHub without owner review/approval. Never use live payment credentials or real personal data in development.

**First implementation task (only after planning approval):** Inspect the repository, establish compatible pinned dependencies and project layout, configure shadcn/ui and create the base responsive navbar/footer. Add `.env.example` and a README. If `docs/UI.md` does not exist, use section 12 as temporary visual guidance and do not invent a final design system. Run available lint/typecheck/build checks and stop for review.

## 17. Implementation references

- Next.js version 15: https://nextjs.org/docs/15/app/guides/upgrading/version-15
- Supabase Next.js quickstart: https://supabase.com/docs/guides/getting-started/quickstarts/nextjs
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- SSLCommerz API and IPN validation: https://developer.sslcommerz.com/doc/v4/index.html
- SSLCommerz sandbox documentation: https://sandbox-gw.sslcommerz.com/docs

