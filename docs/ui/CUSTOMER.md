# Customer and guest experience
FR-01–08,12,14,16; NFR-01–07,11–13. [Routes](SITEMAP.md), [identity](../data/IDENTITY.md), [payment](../data/PAYMENT.md). Main conversion goal: hire one person without compulsory signup; transparency before collecting data. Use fictional examples only.

## Journey C1: discovery to named worker
1. Home hero: category, city, event date (optional search fields), primary Explore services, secondary Track booking. Category tiles reflect API-01; no fake social proof or claims. Browse results API-02, filter by category/city/date/budget/sort; keep filter in URL without contacts. Card: approved image, worker display name, skill/city, offer title and from price based on eligible offers, review rating/count if present; no invented availability, "Check dates" when none chosen. Accessible compare toggle. Loading skeleton same dimensions, empty clear filters/change date, errors retry.
2. Worker details API-03/04/63: approved gallery, bio, skills, offer price/scope/inclusions/exclusions/duration/capacity if present, honest rating and review count, availability (90-day window max, date navigation). Choose one offer and date, CTA Book this service. Calendar status label available/unavailable/past; public does not reveal who reserved or reason. Date selection advisory, server rechecks at booking. Compare 2–3 offers via 05; remove item, per-offer CTA, not bundle/cart. Mobile cards compare by attribute; clear link back preserving search.

## Journey C2: guest checkout (UI-06)
Single-column mobile, desktop form + sticky order summary. Four short stages in same route: Event → Contact & verification → Review → Payment. Progress step label and back; no fake countdown before hold. On entry default guest if signed out; optional small Sign in link, never mandatory account or password. Signed-in verified customer skips guest proof; staff receives explicit sign-out message, guest/customer context never mixed.
| Step | Data / actions | API / acceptance |
|---|---|---|
| Event | offer, date, city, event type, guest count optional; summary worker/offer, date, capacity | 14 quote; local date Asia/Dhaka; show quote version/expiry internally, stale quote recheck |
| Contact | name, verified email, phone, address, notes optional; labels and minimal collection explanation | 11 request checkout proof, 12 verify; email input remains editable until proof; changing verified email requires new proof; 66 session scope |
| Review | immutable worker/offer, date, event city, snapshot inclusions, total/advance/balance, policy version and unchecked terms consent | 64 policy text and 14 refresh; 15 create with Idempotency-Key; no client money/worker override |
| Payment | server returns pending booking, reference, hold expiry, amounts; show server-driven remaining time and pay advance | 19 initiate hosted sandbox URL; use same key for exact retry; 20 status; no card fields in app |
OTP: one accessible 8-digit text input, inputmode numeric, autocomplete one-time-code, paste allowed; label + resend cooldown, generic error, max attempts, no code in URL. 8 digits/10min, 60s resend, 5 attempts proposed D-24; derive actual timing from server response/config, not hardcoded UI. Generic "If the details are eligible, we will send a code" on tracking challenge; don't reveal existence. No guest account creation. Secure token never displayed. No localStorage/sessionStorage for PII, OTP, tokens or raw form; in-memory form until submitted, refresh may require re-entry, recovery via scoped tracking. On verification expiry keep non-sensitive selection and reverify; no automatic transfer. Two simultaneous submit clicks blocked in UI + idempotency server. Reserve only at final confirmation, not on quote.
Price example: total BDT 20,000.00, advance BDT 6,000.00, balance BDT 14,000.00 (30% proposed; display authoritative API amounts). Show clear "Sandbox demo — no real money" in demo. Policy and pricing review before payment. If quote changed, show previous vs new and require explicit acceptance; if date unavailable, reselect, never substitute worker. If request result lost, retry exact key or track verified booking; do not create duplicate order. 401 reverify, 403 session/CSRF refresh, 404 generic unavailable, 409 conflict, 422 field/business error, 429 retry timing, 503 retry after safe check.
 
## Journey C3: payment/result/track
Gateway returns via API-22 to fixed /booking/result, which never trusts URL outcome. Generic shell until server checks 66 and scoped 17/20; logged-in account may select own pending booking via 16. No cookie/expired proof? Track UI-08, enter booking reference + original email, request generic code, verify and redirect to exact authorized booking. No public reference lookup or email-wide list.
| Server state | User-facing title | Action |
|---|---|---|
| pending_payment + no attempt | Reserved temporarily | Pay advance while hold valid |
| pending_payment + unresolved attempt | Checking payment | Check status; do not pay again; explain delay |
| confirmed | Booking confirmed | Show assigned worker/date, verified advance and outstanding balance |
| pending_payment + definitive failed attempt | Payment not completed | Retry only if server allowed, hold live |
| expired | Reservation expired | New date/booking if no unresolved funds; track review if needed |
| cancelled | Booking cancelled | View recorded resolution; no automatic refund claim |
| cancellation_requested | Cancellation requested | Wait for reviewed decision; slot retained |
| completed | Service completed | Eligible review, not duplicate |
| review_required (any booking state) | Payment needs review | Show neutral banner; no new payment when blocking; follow status/help |
Always preserve booking state and orthogonal payment/reconciliation state. No confirmation animation until server says confirmed. Display reference in authorized view, not credential. Hold countdown derived from server timestamp, no second-by-second screen reader announcements; announce expiry once, refresh state. If page closed mid-pay, track later. No promise of instant email confirmation, actual channel TBD.

## Journey C4: manage and review
C dashboard list filters and own bookings; guest sees only verified booking, not dashboard or signup prompt. Booking detail shows snapshot, event date, masked contact, payment summary, allowed actions from server. Pending cancel or confirmed request needs confirmation/reason; G must freshly verify step_up for cancel/review per identity contract. Show cancellation terms before submit. Status cancellation requested is not cancelled; no refund promise. Completed booking permits one 1–5-star review plus optional bounded comment, plain text, no contact. After submission display success and disable duplicate; moderation may hide. Account optional after booking, but no automatic linking existing guest booking; explain separate tracking. Profile only editable safe fields (24/25). No forced signup at any point.
