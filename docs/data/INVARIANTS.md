# Constraints, indexes and transaction contracts
Design pseudocode only; no migration executed. FR-05–07,09–16, NFR-01–04,08–11,13–14. [Schema](SCHEMA.md).

## Database invariants (to enforce at DDL and restricted procedures)
- Owner XOR: num_nonnulls(customer_id,guest_id)=1 in bookings; actor XOR: num_nonnulls(actor_account_id,guest_id)=1 in idempotency_requests. Booking customer FK must be active customer at creation; staff idempotency keys scoped to verified worker/admin account, operation and key. Unique guest_id for bookings; account owner and worker/date/offer snapshot immutable. Guest grants checkout scope iff booking_id null; booking scope composite FK matches guest. Audit actor type checks and outbox owner XOR.
- Slot primary key worker_id,event_date, unique booking_id when nonnull, composite FK to booking triple. CHECK: open/blocked => booking and expiry null; held => both nonnull; reserved => booking nonnull and expiry null. No time-dependent CHECK/index predicate. Current-time logic inside transaction; public availability can treat stale hold as advisory free, not as authorization. Keep open placeholder to serialize absence.
- Booking status rules match state diagram; pending iff owned held slot (until expiry cleanup), confirmed/cancellation_requested/completed => owned reserved slot; cancelled/expired => no owned active slot. Cross-table consistency enforced by transaction procedures and deferred constraint triggers where practical, not invalid cross-table CHECK. Disallow direct state edits. Immutable allocation linked to matching booking + attempt. No resurrection.
- Integer poisha positive total and advance (offer min configured, provider min/max confirmed later); total = advance + balance, all nonnegative; currency BDT. For proposed 30%, half-up via integer-safe numeric calculation floor((total_minor*30+50)/100), avoid bigint overflow using numeric arithmetic. API money uses decimal strings of integer poisha. Exact price/version revalidation at checkout; no floating-point arithmetic. Positive guest count/capacity when given, bounded strings, 1–5 review.
- Unique active payment attempt via partial index where status IN (initiated,pending); ambiguous result stays pending/initiated, cannot retry under new ID. Payment validation IDs / provider transaction identifiers unique in provider/environment; allocation booking PK + attempt unique; no verified state regression. Refund amounts <= independently proven funds; cumulative verified/refund pending reservation under attempt lock, never mark verified without evidence. Open review blocks new attempt. High-risk/mismatch not allocated.
- Unique pending profile submission and cancellation per parent, unique review per completed booking; admin role cannot be self-created; no numeric admin cap. Routine last-active-admin revoke serialized by single transaction-level policy lock; break-glass external operator recovery separately audited.
- All writes affecting eligibility, slot ownership, booking/payment transitions use restricted procedures; no user-supplied role, owner ID, computed price or capture status.

## Lock ordering
Use READ COMMITTED with explicit row locks. All booking/availability/payment-affecting transactions lock in this order: global privileged-operation lock for admin grant/revoke only when needed, all involved account rows (actor and target worker, sorted by UUID), guest grant if used, idempotency row if used, worker profile, city/category/worker qualification/offer rows in documented type order and sorted IDs when eligibility is needed, worker_day_slots, bookings (sorted by UUID if multiple), payment_attempts (sorted), dependent allocation/event/reconciliation rows. Catalog/admin updates lock same relevant eligibility rows before changes; never lock booking then slot. Account suspension locks that account before affected worker rows; admin operation authorization checks live role in the same transaction. Avoid global deadlocks: acquire multiple account rows sorted by ID if needed; never hold challenge/grant locks across external calls. If obtaining target IDs without locks, re-read after locking and verify they did not change. Lock waits bounded; retry deadlock/serialization only on idempotent operations, max 2 with jitter. No external calls inside locks. Review actual lock ordering with concurrency tests before implementation approval.

## Core procedures (pseudocode)
Create booking:
1. Resolve verified customer or guest checkout capability; reject if both contexts ambiguous. Validate idempotency key and canonical body fingerprint. Lock relevant owner/grant, reserve idempotency row. Exact retry returns existing authorized resource, different fingerprint -> 409. Retain creation/payment idempotency mappings for at least resource lifecycle and reconciliation window; expired keys must not silently create a second resource (retain non-PII tombstone or reject reuse). Guest whose grant converted to booking scope may only replay matching create key.
2. Lock worker/account, qualification/category/offer, revalidate active approved, same city, version, policy and date not past in Asia/Dhaka; if version changed -> fresh quote. Compute snapshot and advance.
3. Insert open slot with ON CONFLICT DO NOTHING, then SELECT FOR UPDATE. Read wall clock after lock acquisition; if expired held slot, lock former booking, transition pending -> expired, clear owned slot; unresolved payment attempt remains for reconciliation. Never expire confirmed/reserved. If occupied/blocked, conflict. Insert booking + private contact, set slot held + same expiration, convert guest grant to booking scope atomically; write audit and idempotency resource. Commit.
4. Enqueue generic confirmation/reference notice only after creation; no payment until attempt persisted. Expired guest grant can reverify through tracking; no account creation.

Block/unblock: worker or admin scoped, same worker/date lock; block open only, may reclaim stale hold via same expiry procedure; unblock blocked only; never change another booking's slot. Staff suspension prevents new bookings, creates operations follow-up for existing jobs; does not silently cancel/reassign. Completing job after local event date retains historical reserved slot. Cancellation pending booking releases owned hold; confirmed request retains slot; approved cancellation releases only after authorized policy/evidence decision (refund work separately tracked, no claim refund complete). Rejected request restores confirmed. No automatic rebooking.

Reconcile payment: external validate first, then lock worker/date, booking and attempt using order; dedupe event; persist proven capture and risk/mismatch evidence. Unique provider ID collisions must not abort the case record: use conflict-safe insert/update or savepoint, keep normalized evidence, open review without attaching the conflicting ID. Allocate and confirm only if correct amount/currency, low risk, pending booking, live owned hold, eligible worker, no prior allocation and no open blocking case. Expired/cancelled/reassigned (future unsupported)/extra capture -> case, never take another hold; if already allocated same attempt, no-op apart from evidence. For stale hold mark expired using shared procedure. Maintain review flag from unresolved cases; late verified funds not lost. Cleanup job scans expired holds, locks each using same order; correctness independent of cleanup.

## Proposed indexes
| Table | Index / rationale |
|---|---|
| worker_profiles | unique slug; (city_id,status,id), account unique |
| worker_categories | PK(worker,category); (category_id,active,worker_id) |
| service_offers | (worker_id,active,price_minor,id), (category_id,active,price_minor,id) |
| worker_media | (worker_id,status,sort_order) |
| bookings | unique reference; (customer_id,created_at,id); unique guest_id; (worker_id,event_date,status); (status,hold_expires_at) |
| worker_day_slots | composite PK; (kind,hold_expires_at) for cleanup; (event_date,worker_id) if query plan needs |
| guest_challenges | (destination_hmac,purpose,created_at), (expires_at,status) |
| guest_grants | unique digest; (guest_id,expires_at); (booking_id,revoked_at) |
| payment_attempts | unique IDs as above; partial unresolved; (booking_id,created_at); (status,next_check_at) |
| payment_events | unique attempt/event key; (attempt_id,received_at) |
| reconciliation_cases | null-safe open unique; (status,opened_at) |
| cancellation_requests | unique pending; (status,requested_at) |
| reviews | unique booking; (status,created_at); worker aggregate via booking |
| audit_events | (target_type,target_id,occurred_at); (account_id,occurred_at) |
| notification_outbox | unique dedupe_key; (status,next_attempt_at) |
FK lookup indexes added where query plans/deletes need. Avoid unnecessary duplicate PK indexes; EXPLAIN on realistic synthetic load, verify DB version supports proposed null-safe index or use two partial indexes. No unsupported index performance claim.

Reference: https://www.postgresql.org/docs/current/explicit-locking.html (checked 2026-12-08).
