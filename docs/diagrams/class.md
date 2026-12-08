# Domain class diagram (conceptual, not SQL)
```mermaid
classDiagram
 class Account {
  UUID id
  Role role
  AccountStatus status
 }
 class WorkerProfile {
  UUID id
  UUID accountId
  ApprovalStatus status
 }
 class ServiceCategory
 class Offer {
  UUID id
  integer pricePoisha
  boolean active
 }
 class GuestPrincipal
 class GuestChallenge
 class GuestGrant
 class Booking {
  UUID id
  date eventDate
  BookingStatus status
  integer totalPoisha
 }
 class Slot {
  UUID workerId
  date eventDate
  SlotKind kind
 }
 class PaymentAttempt
 class PaymentEvent
 class CancellationRequest
 class Review
 class AuditEvent
 Account "1" -- "0..1" WorkerProfile
 WorkerProfile "1" -- "*" Offer
 ServiceCategory "1" -- "*" Offer
 Account "0..1" -- "*" Booking : customer owner
 GuestPrincipal "0..1" -- "*" Booking : guest owner
 GuestPrincipal "1" -- "*" GuestChallenge
 GuestPrincipal "1" -- "*" GuestGrant
 WorkerProfile "1" -- "*" Booking : assigned worker
 Offer "1" -- "*" Booking
 WorkerProfile "1" -- "*" Slot
 Booking "0..1" -- "0..1" Slot : active reservation
 Booking "1" -- "*" PaymentAttempt
 PaymentAttempt "1" -- "*" PaymentEvent
 Booking "1" -- "*" CancellationRequest
 Booking "1" -- "0..1" Review
 Account "0..1" -- "*" AuditEvent
```
Booking owner XOR account/guest. Grant scoped to specific booking or initial verified checkout; guest principal is not an auth account. Slot unique worker/date. Account role controlled by server. Payment capture and booking status separate.