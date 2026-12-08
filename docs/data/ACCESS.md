# Access control, grants and RLS
FR-04,08–15; NFR-01,04,13,14. Deny by default. This is a proposed server-mediated architecture, not an applied policy.

## Database boundary
- All 27 business tables in non-exposed app_private schema, explicit RLS enabled and grants revoked from PUBLIC, anon, authenticated. Revoke default privileges for new objects. No business table or privileged SECURITY DEFINER function exposed in PostgREST/GraphQL. Supabase Auth used for identity, not authorization by editable metadata. Browser never receives a DB password or secret/service-role key.
- Next.js server connects through TLS pooler using constrained application DB roles (app_read, app_mutate, app_payment, app_delivery, app_operator); verify platform support and connection limits before implementation. Each role may EXECUTE only relevant narrow functions in a non-exposed routine schema; no direct table SELECT/INSERT/UPDATE/DELETE, no DDL, no arbitrary SQL endpoint. Parameterized calls only. Separate runtime and migrations; operator credential unavailable to ordinary app. Server verifies identity then supplies actor context; no arbitrary actor ID accepted from request. Callback/notification roles cannot impersonate customers/admins.
- Functions owned by scoped NOLOGIN, non-superuser, NOBYPASSRLS roles. Use explicit RLS policy only for required table operations for each function-owner role; FORCE RLS where appropriate and test. SECURITY DEFINER uses fixed empty search_path, qualified identifiers, explicit EXECUTE grants, no dynamic user SQL. Do not accidentally grant function execution to PUBLIC. Private helper functions do not form recursive policies. RLS here is defense against direct/broad table access; narrow functions enforce user/guest object-level predicates; do not claim service-role or definer access automatically enforces end-user RLS.
- If Supabase client Data API is not needed, disable it after verifying Auth/Storage behavior. If not possible, deny every business schema/table/function via exposure and grants. Auth and Storage management remain separately constrained. No public SELECT * projection. Supabase secret key only for isolated Auth invitation/recovery and signed media broker if required, never general business reads/writes.
- Each function validates live account status, role, AAL where needed, target ownership, permitted fields, state transition and relevant grant in transaction. Read checks as close to query as possible; suspension/revocation denies subsequent requests. Existing issued short-lived media URLs can remain valid until expiry, documented residual risk.

## Role/action matrix (via application API)
R = scoped read; M = approved mutation; none = deny. Customer means active verified account; guest means verified scoped grant except public catalog.
| Resource | Public | Guest | Customer | Worker | Admin |
|---|---|---|---|---|---|
| Published catalog/media/reviews | R | R | R | R | R |
| Accounts, profiles | none | none | own R/M safe profile | own R | roster R, trusted status operations |
| Cities/categories/offers | published R | published R | published R | published + own draft R | R/M |
| Worker profile/private/submissions | published only | published only | published only | own safe R, submit M | R/M, private notes admin only |
| Worker day slots | availability boolean | same | same | own date/kind R, block/unblock M | R/M scoped operations |
| Bookings/contact | none | exact booking R/M | own R/M | assigned confirmed/cancellation_requested/completed job R, eligible complete M | R/M via state procedures |
| Payment attempts | none | own booking sanitized R/initiate | same | no payment identifiers or customer finance | R, reconcile via restricted operation |
| Payment events/allocations/refunds | none | sanitized outcome only | same | none | redacted R and verified resolution |
| Guest challenges/grants | none direct | proof/rotate/revoke own session via API | none direct | none | no raw digest/token; support status only |
| Cancellations/reviews | published reviews only | own eligible M | own eligible M | review public, job status only | resolve/moderate M |
| Audit/reconciliation/outbox/idempotency | none | none direct | none direct | none | redacted operations/audit R, resolve only |
Admin list masks customer contact; detail reveal for legitimate operation with audit; no raw DB browsing by admin UI. Worker completed job contact access ends after proposed 7 days; historical job summaries remain without address/phone. Worker cannot mutate published price, owner, role, payment, other worker or moderation fields. Guest tracking never allows listing all bookings by contact.

## Storage
Private buckets for draft and approved images; server-authorized signed read URL for approved published worker media (proposed 5 min TTL). Worker upload to own draft via one-time short-lived broker grant with random key, bound worker, max size/type; quarantine until server checks actual image bytes, strips EXIF, re-encodes and admin approves. No SVG/HTML/executable files, public bucket, arbitrary remote URL import or private documents in MVP. storage.objects RLS: deny general anon/authenticated reads/writes; only designated authorized path operations if direct upload is adopted, test owner/path and status. Signed upload issuance and finalization must verify actor; never let user choose another worker key. Unapproved media is never signed for public. Revocation invalidates future grants; issued URLs expire, not immediate. No image of real worker without consent.

## Policy tests (planned)
Try direct Data API table/view/function access as anon/authenticated; privileged routine EXECUTE by unauthorized role; RLS/grants together; worker A accesses B, customer A accesses B, guest grant A accesses B; change request owner/role/price/payment; suspended/revoked account and stale JWT; missing AAL2; last admin recovery; media cross-path and rejected image; public projection contains no contact/financial/digest fields. Assert deny not just hidden UI. Verify function owner, search_path, default privileges and no bypass grants in migration review. Run local Supabase pgTAP and API tests in implementation.

Official references checked 2026-12-08: https://supabase.com/docs/guides/database/postgres/row-level-security ; https://supabase.com/docs/guides/api/securing-your-api ; https://supabase.com/docs/guides/database/postgres/roles .
