# Low-level design — module contracts
| Module | Responsibility | Contract/invariant |
|---|---|---|
| Identity | Authenticated account and live role | Deny inactive users; trusted provisioning; no hardcoded admin cap |
| GuestAccess | Challenge, verification, grant, revocation | No auth account; single-use digest, rate limit, short TTL, scope and anti-enumeration |
| Catalog | Published worker, category and offers | Safe projection; approved active only; compare no guarantee |
| Workforce | Invite, profile, offer approval and status | Admin controls publication and approved pricing; worker owns allowed edits |
| Availability | Date query and block | Unique worker/date; lock or atomically create slot; block cannot overwrite active hold |
| Booking | Quote, create, cancel, complete | Owner XOR; immutable snapshots; request fingerprint idempotency; exclusive slot |
| Payment | Initiate, validate, reconcile | Persist attempt before provider call; one unresolved attempt; unique provider transaction; monotonic capture |
| Reviews | Publish/moderate | One per completed booking; verified owner |
| Operations | Audit, exceptions, reporting | Append-only redacted audit; explicit reason, no fictitious refunds |
Dependency direction: UI/API -> application services -> domain rules -> repositories/adapters. Booking/availability/payment transition together via DB transactions. No network calls inside locks. All mutation entrypoints share same transition policy. Restricted privileged RPCs must validate actor/ownership; service role never client-side; guest server actions explicitly authorize principal and scope.
Checkout algorithm: verify actor/guest proof; validate offer and date; in transaction lock worker/date and recheck eligibility, expire stale owned hold safely, insert booking and hold, record idempotency fingerprint. Conflicting request returns 409. Persist payment attempt, call provider outside transaction. On callback verify provider evidence, lock worker/date and booking/attempt in consistent order, deduplicate; confirm only if current owned unexpired hold and correct funds; otherwise record reconciliation without displacing another slot. Cleanup supplementary. Completion and cancellation require allowed transition and actor; no silent substitution. Exact schemas/lock order/API next batch.
Guest tracking: generic response to contact/reference request; challenge to stored verified contact, consume once; establish booking-specific HttpOnly Secure SameSite cookie, expiry and revocation; CSRF for mutations, no sensitive URL/logs. No account linking in P0. Verification channel and TTL TBD.