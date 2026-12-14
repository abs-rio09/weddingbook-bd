# UI ↔ API wiring handoff

Source snapshot: [`main` `5688073`](https://github.com/abs-rio09/weddingbook-bd/tree/5688073f82fa7a33c714e57a1e16ecc042a08f41), 29 actual `page.tsx` files. Proposed API mapping is from [OpenAPI v0.4](../data/openapi.v1.json), [binding amendments](../data/AMENDMENTS-v0.4.md) and [UI sitemap](../ui/SITEMAP.md); **IDs do not prove endpoints exist**. This document is a handoff for Claude's independently claimed [B06-08 #19](https://github.com/abs-rio09/weddingbook-bd/issues/19), not authority to modify security or provider logic.

`L/E/R` = explicit data **Loading / Empty / Error** UI (Y/N). `R=Y` also includes existing validation/404/payment failures; that does **not** mean transport errors or retries are handled. A `Suspense fallback={null}` is **not** a visible loading state. Public catalog wrappers have live loaders with fictional fallback; other previews are isolated UI.

| Route | UI | Current view | Props type / fields | Proposed APIs | Current fixture/source | L/E/R | Wiring gaps |
|---|---|---|---|---|---|---|---|
| `/` | UI-01 | `HomeView` | `HomeViewProps: locale, services:ServicesResponse, workers:WorkerCard[]` | API-01, API-02 | mockServices, mockWorkersPage | N/N/N | Wire public loaders; add catalog loading/empty/errors |
| `/services` | UI-02 | `ServicesView` | `{locale}` | API-01 | mockServices (catalog) | N/N/N | API-01 live projection; empty categories |
| `/workers` | UI-03 | `WorkerSearchView` | `Props: locale, query, services, workers` | API-01, API-02 | loadWorkerSearch → catalog mock fallback | N/Y/Y | Live fallback semantics; server errors/pagination |
| `/workers/[slug]` | UI-04 | `WorkerProfileView` | `{locale,profile:MockProfile}` | API-03, API-04, API-63 | loadWorkerProfile → catalog mock fallback | N/N/Y | Loading/error UI; review/availability freshness |
| `/compare` | UI-05 | `CompareView` | `{locale,ids?}` | API-05 | comparisonOffers from catalog mock | N/N/Y | Connect read-only compare API; invalid ID handling |
| `/checkout/[offerId]` | UI-06 | `CheckoutFlow` | `Props: locale, context:CheckoutContext, live?:LiveConfig` | API-14, API-64, API-11, API-12, API-15, API-19, API-66 | loadCheckout → mock; liveDriver/mockDriver | N/N/Y | Quote/hold expiry, actor/CSRF and provider boundaries (Claude) |
| `/booking/track` | UI-08 | `TrackFlow` | `{locale}` | API-11, API-12, API-66 | mock bookings via verifyMockTracking | N/N/Y | Real scoped grant and revoked/expired session (Claude) |
| `/booking/result` | UI-07 | `PaymentResultView` | `{locale,payment:PaymentStatus}` | API-66, API-16, API-17, API-20 | demoPaymentStates.pending | N/N/Y | Verified server state only; no callback-query trust (Claude) |
| `/terms` | UI-13 | `LegalView` | `{locale,page:LegalPage}` | API-64 | messages.legal demo copy | N/N/N | Approved company policy missing; demo-only |
| `/privacy` | UI-13 | `LegalView` | `{locale,page:LegalPage}` | API-64 | messages.legal demo copy | N/N/N | Reviewed privacy notice missing |
| `/cancellation-policy` | UI-13 | `LegalView` | `{locale,page:LegalPage}` | API-64 | messages.legal demo copy | N/N/N | Reviewed cancellation terms missing |
| `/help` | UI-13 | `LegalView` | `{locale,page:LegalPage}` | API-64 | messages.legal demo copy | N/N/N | Approved support details missing |
| `/login` | UI-10 | `AccountView` | `{locale,screen:AccountScreen}` | API-07, API-71, API-72, API-73, API-74 | local account form state | N/N/Y | Provider login/MFA, safe role destination (Claude) |
| `/register` | UI-11 | `AccountView` | `{locale,screen:AccountScreen}` | API-06 | local account form state | N/N/Y | Customer-only provider signup (Claude) |
| `/forgot-password` | UI-12 | `AccountView` | `{locale,screen:AccountScreen}` | API-09, API-10 | local account form state | N/N/Y | Recovery token flow; /reset-password absent (Claude) |
| `/dashboard/bookings` | UI-14 | `AccountView` | `{locale,screen:AccountScreen}` | API-16, API-17 | demoAccountBookings | N/N/N | Live own-only list, pagination, empty/error (Claude) |
| `/dashboard/profile` | UI-15 | `AccountView` | `{locale,screen:AccountScreen}` | API-24, API-25 | demoAccount | N/N/Y | Scoped profile read/edit + validated email (Claude) |
| `/worker/dashboard` | UI-16 | `WorkerView` | `{locale,screen:WorkerScreen,today,jobId?}` | API-33 | demoJobs, demoWorker | N/N/N | Assigned job summary without financial KPIs |
| `/worker/jobs` | UI-16 | `WorkerView` | `{locale,screen:WorkerScreen,today,jobId?}` | API-33 | demoJobs | N/N/N | Cursor, empty/error, own-job scope |
| `/worker/jobs/[id]` | UI-17 | `WorkerView` | `{locale,screen:WorkerScreen,today,jobId?}` | API-34, API-35 | demoJobs | N/N/Y | Guard/detail, safe contact window, completion |
| `/worker/calendar` | UI-18 | `WorkerView` | `{locale,screen:WorkerScreen,today,jobId?}` | API-30, API-31, API-32 | mockWorkerCalendar(today) | N/N/N | Live 90d window; held/reserved readonly |
| `/worker/profile` | UI-19 | `WorkerView` | `{locale,screen:WorkerScreen,today,jobId?}` | API-26, API-27, API-28, API-29 | demoWorker | N/N/Y | Submission/media upload grants; no preview save |
| `/admin` | UI-20 | `AdminView` | `{locale,screen:AdminScreen}` | API-36, API-49, API-53, API-57 | demoAdminRows | N/N/N | AAL2 guard and bounded queue stats (Claude) |
| `/admin/workers` | UI-21 | `AdminView` | `{locale,screen:AdminScreen}` | API-36, API-37, API-38, API-39, API-40, API-46, API-60, API-61, API-62, API-67, API-68, API-75 | demoAdminRows.workers | N/N/N | Detail/approval/verification actions, AAL2; no detail route |
| `/admin/catalog` | UI-22 | `AdminView` | `{locale,screen:AdminScreen}` | API-41, API-42, API-43, API-44, API-45, API-46, API-47, API-48 | demoAdminRows.catalog | N/N/N | Versioned catalog CRUD/validation (Claude) |
| `/admin/bookings` | UI-23 | `AdminView` | `{locale,screen:AdminScreen}` | API-49, API-50, API-51, API-52, API-65 | demoAdminRows.bookings | N/N/N | Detail/cancel decision + redacted reveal; no detail route |
| `/admin/payments` | UI-24 | `AdminView` | `{locale,screen:AdminScreen}` | API-53, API-54, API-55, API-56, API-69 | demoAdminRows.payments | N/N/N | Independent reconciliation evidence, NO force-confirm/refund claim |
| `/admin/reviews` | UI-25 | `AdminView` | `{locale,screen:AdminScreen}` | API-57, API-58 | demoAdminRows.reviews | N/N/N | Live moderation reason and pagination |
| `/admin/audit` | UI-26 | `AdminView` | `{locale,screen:AdminScreen}` | API-59 | demoAdminRows.audit | N/N/N | Redacted scoped cursor/filter + errors |

## Integration contract and safety notes

- All UI views above accept `locale: Locale`. Worker/admin/account wrappers pass a `screen` variant; worker job also passes an ID. Preserve **existing props signatures** when integrating; coordinate any changes before modifying a presentational view. Protected `page.tsx`, `src/components/booking/**`, auth/API/proxy, Supabase and `src/lib/types/payment.ts` are Claude-owned.
- Money from the API is **decimal-string integer poisha**; display only through `formatBDT`. Dates are Asia/Dhaka `YYYY-MM-DD`, timestamps UTC; API response envelopes use `{data,meta?}` or `{error}`. Never infer payment success from URL or callback; `API-20` returns scoped verified status. Calendar API-30/31/32 only permits open/blocked mutations within 90 days; held/reserved stay read-only.
- Current mocks are fictional, with `src/lib/mocks/catalog.ts`, `src/lib/mocks/worker-dashboard.ts`, `src/lib/mocks/admin.ts`, `src/lib/mocks/account.ts` and `src/lib/mocks/payment.ts`; checkout additionally uses `src/lib/catalog/mock-checkout.ts`, guest tracking `src/lib/mocks/bookings.ts`. Missing loading/empty/error states are tracked separately, not silently replaced with success.
- Sitemap-planned but **not on this source tree**: `/booking/[id]` (UI-09), `/reset-password` (UI-12), `/admin/workers/[id]` (UI-21), `/admin/offers` (UI-22), `/admin/bookings/[id]` (UI-23), provider `/auth/confirm` (UI-27). Claude should reconcile those with current integration and access guards. No real policy text or support contact is published by the demo legal pages.
- Auth/guest actor selection and CSRF, RLS/AAL2, worker/date exclusivity, payment evidence, idempotency, masked contacts and no-store private responses remain server-enforced, never trusted from mock actions. This doc makes no claim about full live coverage or production readiness.
