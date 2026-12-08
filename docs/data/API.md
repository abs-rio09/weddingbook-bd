# API contract v0.4 (design, not implemented)
Batch 05 preserves API-01–66 and adds API-67–75. [Binding amendments](AMENDMENTS-v0.4.md) define DTOs, action flags, provider flows and gap dispositions; [OpenAPI draft](openapi.v1.json) machine-readable. Provider integration and generated types not yet tested.
Next.js Route Handlers under /api/v1. All IDs UUID unless specified; opaque cursors; booking reference nonsecret random string. JSON bodies strict schema (reject unknown protected fields); local date YYYY-MM-DD, UTC ISO timestamps, amounts decimal strings of integer poisha (e.g. "5000000"), BDT. Cap input lengths, pages, date range; version in quotes/optimistic writes. Public queries no PII; no raw rows. Success {data,meta?}; errors {error:{code,message,requestId,fields?}}. 400 invalid input, 401 missing/expired identity, 403 role/CSRF, 404 absent or unauthorized object (same response), 409 conflict/version/state/idempotency, 422 invalid business choice, 429 limit, 503 temporary provider/DB failure with Retry-After when applicable. Never include provider secrets, contact details or code in error. Private responses Cache-Control: no-store. GET read-only, except external auth callback provider contract isolated. All browser writes require same-origin verification + CSRF, JSON content-type, server identity; gateway callbacks separate validation. Auth routes delegated to Supabase SSR (no role field). 
Actor tags: P public, G verified guest capability, C verified active customer, W active worker, A active admin + AAL2, O trusted operator outside public API, S external sandbox callback. Checkout endpoints accept C or G explicitly; no account required.

## Public catalog and auth
| ID | Method / path | Actor | Request -> response |
|---|---|---|---|
| API-01 | GET /services | P | active city/category optional -> categories[{id,slug,name}], cities |
| API-02 | GET /workers | P | city,category,date,maxPriceMinor,sort (recommended/price_asc/price_desc/rating_desc),cursor,limit<=50 -> published worker cards, eligible offer summaries, nextCursor |
| API-03 | GET /workers/{slug} | P | slug -> public profile, approved media URL, skills, offers, aggregate rating/count |
| API-04 | GET /workers/{id}/availability | P | from,to max 90 days -> date/available list only, advisory |
| API-05 | GET /offers/compare | P | ids (repeated query parameter, 2–3 unique UUIDs, preserve order) -> public offer summaries, exclusions, advance estimates |
| API-06 | POST /auth/signup | P | email,password,displayName -> generic accepted; provider email confirmation; customer-only |
| API-07 | POST /auth/login | P | email,password -> provider session cookies, role landing; MFA challenge for admin |
| API-08 | POST /auth/logout | C/W/A | revoke provider session, clear cookies -> 204 |
| API-09 | POST /auth/reset-request | P | email -> generic accepted; provider reset flow |
| API-10 | POST /auth/reset-complete | verified recovery session | newPassword -> provider result; invalidate old sessions as supported |

Provider confirmation/reset/invite token exchange at /auth/confirm (outside /api/v1), exact SSR flow in AMENDMENTS-v0.4.md. No arbitrary next URL. Staff invite acceptance and MFA via API-70–74; AAL1 cannot access admin business routes.

## Guest access, checkout and payments
| ID | Method / path | Actor | Request -> response |
|---|---|---|---|
| API-11 | POST /guest/challenges | P or G step-up | purpose checkout/track/step_up, email for checkout/track, reference for track; step_up derives booking from grant; repeat request is resend, invalidates prior unconsumed challenge under same scope -> 202 {challengeId,expiresIn,resendAfterSeconds,codeLength} generic, decoy if mismatch; 429 Retry-After |
| API-12 | POST /guest/challenges/{id}/verify | pre-session | code -> 200 {scope,expiresAt,csrfToken,bookingId?}, secure cookie; generic invalid/expired |
| API-13 | POST /guest/logout | G | revoke grant/clear cookie -> 204 |
| API-14 | POST /checkout/quote | P | offerId,eventDate,eventCityId,guestCount? -> quote {offerId,workerId,offerVersion,policyId,totalMinor,advanceMinor,balanceMinor,currency,available,expiresAt}; advisory no reservation |
| API-15 | POST /bookings | C/G checkout | offerId,offerVersion,eventDate,eventCityId,eventType,guestCount?,contact{name,email,phone,address,notes?},policyId,acceptedTerms=true; Idempotency-Key -> 201 {id,reference,status,holdExpiresAt,amounts}; exact retry 200 same resource |
| API-16 | GET /bookings | C | cursor,limit,status -> own booking summaries only |
| API-17 | GET /bookings/{id} | C/G booking | authorized ID -> own status, snapshot, payment summary, hold expiry, allowed actions, contact masked by default |
| API-18 | POST /bookings/{id}/cancel | C/G booking + guest step-up | reason, Idempotency-Key -> cancelled pending or cancellation_requested confirmed, state result |
| API-19 | POST /bookings/{id}/payment-attempts | C/G booking | Idempotency-Key -> attemptId,status,hostedCheckoutUrl if valid session; 202 pending reconciliation if ambiguous |
| API-20 | GET /bookings/{id}/payment-status | C/G booking | -> sanitized attempts/outstanding/capture/review, no validation IDs |
| API-21 | POST /payments/sslcommerz/ipn | S | provider form payload -> bounded acknowledgment only after durable handling or retryable error; independent provider validation |
| API-22 | POST /payments/sslcommerz/return/{outcome} | S/browser | outcome success/fail/cancel untrusted; validate independently or enqueue reconciliation -> 303 fixed /booking/result, no secrets/PII or grant in URL |
| API-23 | POST /bookings/{id}/review | C/G booking + guest step-up | rating 1–5, comment?, Idempotency-Key -> 201 review if completed and no prior review |
| API-24 | GET /customer/profile | C | -> own safe profile |
| API-25 | PATCH /customer/profile | C | displayName,phone only -> updated profile; verified email changes provider workflow |

Guest booking detail recovered from cookie after provider cross-site POST (cookie may not be present during callback); generic result page reads same-site grant or asks to track using reference + verified contact. Account holder history identifies booking. No callback authorizes a guest or returns private data. Checkout quote does not lock price/date; commit recomputes and checks version/policy.

## Worker and admin
| ID | Method / path | Actor | Request -> response |
|---|---|---|---|
| API-26 | GET /worker/profile | W | own profile, pending submission and approved offers |
| API-27 | POST /worker/profile/submissions | W | baseVersion, allowed bio/displayName/media refs -> pending submission |
| API-28 | POST /worker/media/upload-grants | W | contentType,bytes,altText -> short-lived own draft upload grant and mediaId |
| API-29 | POST /worker/media/{id}/finalize | W | mediaId bound to own upload -> pending after inspection |
| API-30 | GET /worker/calendar | W | date range <=90 days -> own date/kind, no other contacts |
| API-31 | PUT /worker/calendar/{date}/block | W | reason?, Idempotency-Key -> own blocked date or conflict |
| API-32 | DELETE /worker/calendar/{date}/block | W | -> 204 if own blocked; never held/reserved |
| API-33 | GET /worker/jobs | W | cursor,status,date range -> assigned confirmed/cancellation_requested/completed summaries |
| API-34 | GET /worker/jobs/{id} | W | -> assigned job details, contact minimized and time-limited |
| API-35 | POST /worker/jobs/{id}/complete | W | Idempotency-Key -> completed if assigned active worker and after event date |
| API-36 | GET /admin/workers | A | status (profile),accountStatus?,city,cursor,limit -> roster summary |
| API-37 | POST /admin/workers/invites | A | email,displayName,cityId,reason,Idempotency-Key -> invited accountId and workerId, draft profile; not admin role |
| API-38 | PATCH /admin/workers/{id}/status | A | action approve/reject/suspend/activate,reason,version -> state, impact follow-up |
| API-39 | POST /admin/workers/{id}/submissions/{sid}/resolve | A | decision,reason,baseVersion -> reviewed submission |
| API-40 | POST /admin/workers/{id}/media/{mid}/resolve | A | decision,reason -> approved/rejected media |
| API-41 | GET /admin/catalog | A | -> categories,cities,worker qualifications,offers |
| API-42 | POST /admin/categories | A | slug,nameEn,nameBn? -> category |
| API-43 | PATCH /admin/categories/{id} | A | allowed label/active fields,reason -> updated category |
| API-44 | POST /admin/cities | A | slug,nameEn,nameBn? -> city |
| API-45 | PATCH /admin/cities/{id} | A | allowed label/active fields,reason -> updated city |
| API-46 | PUT /admin/workers/{id}/categories/{categoryId} | A | active,reason -> qualification |
| API-47 | POST /admin/workers/{id}/offers | A | categoryId,title,description,inclusions,exclusions,priceMinor,capacity?,durationText?,active,reason -> offer/version |
| API-48 | PATCH /admin/offers/{id} | A | same allowed fields,version,reason -> updated version; deactivate not delete |
| API-49 | GET /admin/bookings | A | status,worker,date,cursor -> masked summaries |
| API-50 | GET /admin/bookings/{id} | A | -> masked authorized details, pendingCancellation {requestId,status,reason}, allowedActions and allowedResolutionCodes; private contact requires API-65 |
| API-51 | POST /admin/bookings/{id}/cancel-resolution | A | requestId,decision approve/deny,resolutionCode,reason,Idempotency-Key -> resulting booking/case |
| API-52 | POST /admin/bookings/{id}/complete | A | reason,Idempotency-Key -> eligible completion only |
| API-53 | GET /admin/payments/reconciliation | A | status,reason,cursor -> paginated case summaries; detail via API-69 |
| API-54 | POST /admin/payments/{attemptId}/recheck | A | reason,Idempotency-Key -> 202 durable validation work, not client-confirmed payment |
| API-55 | POST /admin/payments/{attemptId}/refund-record | A | verified provider reference,amountMinor,reason,Idempotency-Key -> request/review; verified only from independent evidence; sandbox only |
| API-56 | POST /admin/reconciliation/{caseId}/resolve | A | resolutionCode,evidence reference,reason -> resolved if invariant checks, no resurrection |
| API-57 | GET /admin/reviews | A | status,cursor -> moderation queue |
| API-58 | PATCH /admin/reviews/{id} | A | status published/hidden,reason -> updated review |
| API-59 | GET /admin/audit | A | targetType,targetId,cursor,date -> redacted audit |
| API-60 | PUT /admin/workers/{id}/calendar/{date}/block | A | reason -> block only free |
| API-61 | DELETE /admin/workers/{id}/calendar/{date}/block | A | reason -> unblock only blocked |
| API-62 | PATCH /admin/workers/{id}/profile | A | allowed published fields,cityId,version,reason -> updated approved profile or draft; consent and version checks |
| API-63 | GET /workers/{id}/reviews | P | cursor,limit -> published moderated review text/rating with no private identity |
| API-64 | GET /policies/current | P | -> current immutable policy bundle ID, public reviewed text/links |
| API-65 | POST /admin/bookings/{id}/contact-reveal | A | reason, recent MFA -> minimum contact fields, audited, no-store |
| API-66 | GET /guest/session | G | -> scope,expiry,own booking ID if bound; no other booking lookup |
| API-67 | GET /admin/workers/{id} | A | -> scoped roster detail, account/profile states, version, consent/verification flags, submissions, approved offers, media (authorized short-lived preview URL when needed) and allowedActions; no raw credentials |
| API-68 | GET /admin/workers/{id}/calendar | A | from,to <=90 days -> date/kind only, allowedActions, no customer contact |
| API-69 | GET /admin/reconciliation/{caseId} | A | -> redacted case detail, booking/capture/allocation/refund state, evidence item IDs, allowedActions/resolutionCodes |
| API-70 | POST /auth/invites/accept | verified invite session | newPassword -> 200 worker acceptance; exact provider identity and outstanding invitation bound server-side, never role from client |
| API-71 | GET /auth/mfa | active or invited bound staff session | -> assurance level, enrolled TOTP factor IDs/status, nextAction; no TOTP secret in list |
| API-72 | POST /auth/mfa/enroll | verified active staff, AAL1 with no verified factor or fresh AAL2 | friendlyName? -> provider factorId and enrollment QR/manual secret, no-store, never logged |
| API-73 | POST /auth/mfa/challenge | verified staff session | factorId -> challengeId,expiresAt |
| API-74 | POST /auth/mfa/verify | verified staff session | factorId,challengeId,code -> upgraded SSR session, AAL2 and recent MFA proof; server validates claims |
| API-75 | PATCH /admin/workers/{id}/verification | A | verificationStatus,consentRecorded,consentEvidenceRef?,version,reason -> scoped worker detail; audited private verification and consent evidence, no role change |
No public admin grant API. See AMENDMENTS-v0.4.md for resolution codes, auth/session CSRF, sandbox policy bundle, DTO and state semantics. Operator-only provisioning documented in IDENTITY.md. Policy versions imported by trusted operator after reviewed text; no arbitrary public admin edit. Payment status and worker assignment never direct CRUD. All admin/worker mutations auditable; creation/invite/payment/cancel/completion/review/resolution use idempotency keys; PUT/DELETE designed repeat-safe; PATCH uses expected version where relevant and audit/dedupe. No physical goods API or payout.

## Concrete contract example (fictional)
POST /api/v1/bookings with Idempotency-Key and active guest checkout cookie or customer session:
```json
{"offerId":"00000000-0000-4000-8000-000000000101","offerVersion":3,"eventDate":"2027-02-12","eventCityId":"00000000-0000-4000-8000-000000000201","eventType":"wedding","guestCount":80,"contact":{"name":"Demo Customer","email":"demo@example.invalid","phone":"DEMO_TEST_ONLY","address":"Fictional event location"},"policyId":"00000000-0000-4000-8000-000000000301","acceptedTerms":true}
```
Illustrative schema, demo phone deliberately not valid production input; use sandbox fixture validation only in tests. Response example total 5000000 poisha = BDT 50,000, advance 1500000, balance 3500000. Return booking ID/reference, status pending_payment, holdExpiresAt, amounts. Never accept client-calculated price, worker assignment or role. 409 DATE_UNAVAILABLE, QUOTE_CHANGED, IDEMPOTENCY_CONFLICT, INVALID_STATE, PAYMENT_UNRESOLVED. 401 GUEST_PROOF_REQUIRED; 404 BOOKING_NOT_FOUND (same for unauthorized). OpenAPI draft accompanies this contract. Schema/code generation and actual runtime conformance remain implementation checks.
