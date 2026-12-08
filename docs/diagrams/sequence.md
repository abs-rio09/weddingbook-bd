# Sequence: booking, payment and exceptions
```mermaid
sequenceDiagram
 actor G as Guest or customer
 participant A as Application
 participant V as Contact verifier
 participant D as PostgreSQL
 participant P as Sandbox gateway
 actor W as Worker
 G->>A: Select offer and date
 opt Guest
 A->>V: Issue verification challenge
 G->>A: Submit proof
 A->>D: Consume challenge and establish scoped guest principal
 end
 G->>A: Checkout with idempotency key
 A->>D: Atomic booking and worker/date hold
 D-->>A: Booking or conflict
 alt Hold acquired
 A->>D: Persist payment attempt
 A->>P: Create hosted session
 P-->>G: Hosted checkout
 P->>A: IPN or callback
 A->>P: Validate transaction independently
 P-->>A: Verified amount, currency, reference, status
 A->>D: Atomic reconciliation and ownership check
 alt Valid capture and current unexpired owned hold
 D-->>A: Confirm and assign worker
 W->>A: Read own confirmed job
 else Late, duplicate or invalid evidence
 D-->>A: No duplicate confirmation; exception if needed
 end
 G->>A: Scoped status request
 A-->>G: Authorized status only
 else Conflict
 A-->>G: Date unavailable
 end
```
Gateway redirect is never proof. Network failure after session creation is ambiguous; reconcile existing attempt before creating another. No DB transaction held across external calls.