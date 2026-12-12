# Decision log — 2026-12-08
Owner direction and reviewed local-demo defaults approved on 2026-12-08; production inputs and actual implementation verification remain open. D-43 is the approval overlay for earlier proposed design decisions.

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

| D-23 | Proposed | Non-exposed app_private schema, 27 business tables, constrained server DB roles and narrow functions; RLS plus explicit object authorization; verify Supabase pooler/role compatibility before build |
| D-24 | Proposed | One guest principal per booking; email OTP 8 digits, 10 minutes, five attempts, resend cooldown, scoped opaque grants and step-up for cancel/review; provider/cost/rates still to verify |
| D-25 | Proposed | Durable worker/date slot row, consistent transactional lock order, server-side price/policy snapshot, one allocation per booking, durable idempotency |
| D-26 | Proposed | Trusted operator provisions admin, AAL2, audited changes and sole-admin recovery; no hard admin cap; staff role changes controlled |
| D-27 | Proposed | Private media and contact data; short-lived signed URLs, encrypted sensitive fields, minimized worker access, audited admin reveal |
| D-28 | Proposed/open | Security/OTP/grant retention and backup targets are design defaults only; real-data retention, recovery plan, legal and merchant policy require approval |
| D-29 | Proposed | Versioned REST API with 66 operation contracts, explicit errors and idempotency; OpenAPI generation and runtime verification later |

| D-30 | Proposed | Modern premium wedding brand: ivory, burgundy, restrained gold and charcoal; neutral staff workspaces; logo, photo assets and font choices pending review |
| D-31 | Proposed | Mobile-first guest checkout in four stages (event, contact/proof, review/reserve, payment), optional sign-in secondary, no cart or signup gate |
| D-32 | Proposed | 27 route/screen groups, role-specific navigation, explicit server-derived booking/payment states, no fake dashboard aggregates |
| D-33 | Proposed | WCAG 2.2 AA target, 44px preferred touch controls, 320px reflow checks; actual rendered accessibility not yet tested |
| D-34 | Proposed/open | EN/BN core copy supplied; full localization remains P1, no incomplete locale switch; approved policies, assets and provider-specific flows still required |
| D-35 | Design disposition drafted | G-01–09 addressed by Batch 05 amendments; actual provider/runtime/production inputs not verified; no silent contract changes |

| D-36 | Proposed | Next.js 16 active LTS, Node 24 LTS, React 19 compatible, Tailwind v4, npm exact pins/lockfile; verify current patches and actual peer/runtime at B06 |
| D-37 | Proposed | Local-first Docker/Supabase, local mail capture and clearly labeled fake gateway; separate owner-authorized real sandbox, no live or paid services |
| D-38 | Proposed | API-01–66 preserved; API-67–75 add admin detail/calendar/case, invite/MFA and consent/verification; 75 operation design, OpenAPI draft, same-city P0, no new tables |
| D-39 | Proposed | Explicit allowed actions, cancellation/case evidence codes, scoped recovery, durable guest resend limits and provider-bound invite/MFA; runtime tests mandatory |
| D-40 | Proposed | 24 implementation tasks across B06–08, least-privilege PR CI and test matrix; CI example inactive until scripts exist |
| D-41 | Owner approved (local only) | Reviewed planning baseline integrated in main at 4f85f958f81e869b89f6ffc79c3070a544fc7724; B06 handoff authorized; actual Codex access and runtime checks remain unverified |
| D-42 | Open release gate | Synthetic demo policy only; actual merchant, verification delivery, refund/settlement, worker consent, legal/privacy/help, assets and hosted cost approval pending |

| D-43 | Owner-approved local-demo baseline | On 2026-12-08, owner approved reviewed design and proposed local defaults; reviewed head 8e3b9fc14470b2b145f882120609abe6f17beef1, integrated design SHA 4f85f958f81e869b89f6ffc79c3070a544fc7724. Approved B06 local-only handoff, no hosted/paid services, external delivery, live payment or deployment. See docs/dev/BASELINE_APPROVAL.md. Earlier proposed defaults apply for local demo only; open real-policy/provider/compensation inputs stay open. |
| D-44 | Implemented (B06-01) | Exact pins: Node 24.24.0, npm 11.21.3, Next.js 16.5.1, React 19.3.1, TypeScript 6.0.3 (eslint-config-next 16.5.1 requires TypeScript <6.1, so 7.x not used), ESLint 10.16.0, Tailwind 4.3.5, Vitest 5.1.2, supabase-js 2.120.0, @supabase/ssr 0.12.7, Zod 4.6.7. Fonts use system fallbacks until licensed WOFF2 files are self-hosted. See docs/dev/BATCH_06_VERIFICATION.md. |
| D-45 | Implemented (B06-02) | Local PostgreSQL 17.12 via Supabase CLI 3.6.0. All 27 tables in non-exposed app_private, RLS enabled+forced with zero policies until narrow routines exist (B06-03+ add per-routine policies for wb_routine_owner). Runtime roles created NOLOGIN; credentials provisioned per environment, never in migrations. Cross-table state rules (booking status vs slot) stay in transaction procedures (B07), DDL enforces single-table and FK invariants. Pooler/hosted compatibility not verified (no hosted project). |
| D-46 | Implemented (B06-03) | Public catalogue reads go through app_api SECURITY DEFINER routines owned by wb_routine_owner (RLS applies, no BYPASSRLS), SELECT-only policies + column grants, EXECUTE granted to app_read only. Routines return media object keys; the server signs URLs (none until storage, B07-05). API-02 cursor is an offset bound to an md5 filter digest (server-side signing can be added with B06-05 keys). Seed UUIDs are md5-derived with v4/variant bits. Ratings stay null until reviews exist (B07-08). |
| D-47 | Implemented (B06-04), owner review | Role and status come only from app_private.accounts via app_api.resolve_actor; JWT role/app_metadata/user_metadata are ignored. Admin business access requires an aal2 claim on every request. API-70 body adds `inviteToken` (the invite link nonce; only its SHA-256 digest is stored and matched) next to `newPassword`. First login after email confirmation registers a customer only. CSRF for cookie POSTs = exact Origin match with APP_ORIGIN (request origin only in local/test). Local config enables TOTP; hosted Auth settings unverified. |
| D-48 | Implemented (B06-05), owner review | Guest OTP stays app-specific (no auth.users). Code proof = HMAC(otp key, challengeId, pre-session digest, code); the challenge row fixes purpose, destination and booking. Durable limits in the DB (proposed values): 60 s cooldown and 5 sends/hour per scope, 30 starts/hour per IP HMAC, 5 failed attempts per 10 min across challenges in a scope, lock until the window passes; decoys count but are never delivered. CSRF for guest writes = exact Origin + X-CSRF-Token HMAC bound to `__Host-wb_pre` (start/verify) or `__Host-wb_guest` (logout); `src/proxy.ts` sets the pre-session, pages read the token via `getGuestCsrfToken()` (no extra API). Contact and OTP payload are AES-256-GCM (WB_DATA_KEYSET, context-bound); delivery is local capture only (`npm run mail:capture`, `.mail-capture/`), OTP payload purged after capture. Client IP from x-real-ip / first x-forwarded-for: trust depends on the hosting proxy (review before deploy). |
| D-49 | Implemented (B07-01), owner review | Calendar writes go through `app_api.calendar_block/unblock` owned by NOLOGIN `wb_calendar_owner`; role and status are re-read and locked in the DB (account rows FOR SHARE sorted by id, then worker profile, then the worker/date slot, then a stale hold's booking), so a writer on one worker/date waits and other workers/dates are independent (proved by `tests/db/calendar-concurrency.mjs` in `npm run test:db`). FOR SHARE needs an UPDATE column grant, so accounts/profiles get `update (updated_at)` with WITH CHECK (false) lock-only policies. Block only open (or stale-hold) dates, unblock only blocked; held/reserved → 409 DATE_UNAVAILABLE, past → 422 INVALID_STATE; PUT/DELETE are repeat-safe and audited once per change. API-31 Idempotency-Key is validated but not stored (PUT is naturally idempotent). Contract gap: OpenAPI allows a 1000-character reason, the slot column keeps 500, so the API accepts 500; admin unblock reasons are recorded by length only (no free text in audit). Stale holds are expired under the slot lock and by `expire_stale_holds` (app_operator). |

Historical Batch 01 snapshot: a9b1c50db35f5bb3ce4f469a34d8729261dbdfe0. Record changes with evidence and affected requirements. D-14 supersedes any earlier maximum-three proposal.
