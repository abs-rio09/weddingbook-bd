# Logical ERD — v0.3
PostgreSQL; split into two readable diagrams. AUTH_USERS is managed by Supabase. All other named entities correspond to the 27 proposed app tables in [schema](../docs/data/SCHEMA.md). Cross-diagram entities share the same identity.

## Identity, catalog, guest and booking
```mermaid
erDiagram
 AUTH_USERS o|--o| ACCOUNTS : linked
 ACCOUNTS ||--o| CUSTOMER_PROFILES : owns
 ACCOUNTS ||--o| WORKER_PROFILES : owns
 WORKER_PROFILES ||--o| WORKER_PRIVATE : protects
 WORKER_PROFILES ||--o{ PROFILE_SUBMISSIONS : proposes
 CITIES ||--o{ WORKER_PROFILES : based_in
 CITIES ||--o{ BOOKINGS : event_city
 WORKER_PROFILES ||--o{ WORKER_CATEGORIES : qualified
 SERVICE_CATEGORIES ||--o{ WORKER_CATEGORIES : classified
 WORKER_CATEGORIES ||--o{ SERVICE_OFFERS : permits
 WORKER_PROFILES ||--o{ WORKER_MEDIA : displays
 WORKER_PROFILES ||--o{ BOOKINGS : assigned
 SERVICE_OFFERS ||--o{ BOOKINGS : snapshots
 POLICY_VERSIONS ||--o{ BOOKINGS : accepted
 ACCOUNTS o|--o{ BOOKINGS : customer_owns
 GUEST_PRINCIPALS o|--o| BOOKINGS : guest_owns
 GUEST_PRINCIPALS o|--o{ GUEST_CHALLENGES : verifies
 BOOKINGS o|--o{ GUEST_CHALLENGES : tracking_scope
 GUEST_PRINCIPALS ||--o{ GUEST_GRANTS : authorizes
 BOOKINGS o|--o{ GUEST_GRANTS : scopes
 BOOKINGS ||--|| BOOKING_CONTACTS : protects
 WORKER_PROFILES ||--o{ WORKER_DAY_SLOTS : locks
 BOOKINGS o|--o| WORKER_DAY_SLOTS : reserves
 ACCOUNTS o|--o{ IDEMPOTENCY_REQUESTS : retries
 GUEST_PRINCIPALS o|--o{ IDEMPOTENCY_REQUESTS : retries
```
Booking owner is exactly one customer account OR one guest principal; a guest principal is per booking attempt, not a shared identity keyed by email. Day slot PK (worker_id, event_date). Grant can start without booking only in checkout scope; it transitions to the same booking after creation.

## Financial and operations
```mermaid
erDiagram
 BOOKINGS ||--o{ PAYMENT_ATTEMPTS : attempts
 PAYMENT_ATTEMPTS ||--o{ PAYMENT_EVENTS : records
 BOOKINGS ||--o| PAYMENT_ALLOCATIONS : credits
 PAYMENT_ATTEMPTS ||--o| PAYMENT_ALLOCATIONS : allocated
 PAYMENT_ATTEMPTS ||--o{ PAYMENT_REFUNDS : refunds
 BOOKINGS ||--o{ RECONCILIATION_CASES : investigates
 PAYMENT_ATTEMPTS o|--o{ RECONCILIATION_CASES : concerns
 BOOKINGS ||--o{ CANCELLATION_REQUESTS : requests
 BOOKINGS ||--o| REVIEWS : permits
 ACCOUNTS o|--o{ AUDIT_EVENTS : acts
 BOOKINGS o|--o{ NOTIFICATION_OUTBOX : informs
 GUEST_CHALLENGES o|--o{ NOTIFICATION_OUTBOX : delivers
```
Allocation is at most one matching validated advance per booking, regardless of callback count. Late/extra captures remain recorded but unallocated; no booking resurrection. Audit may have a verified guest/system actor without account. Outbox can represent a challenge OR booking notice (exclusive).