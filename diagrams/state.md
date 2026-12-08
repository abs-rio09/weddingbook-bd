# State machines
## Booking
```mermaid
stateDiagram-v2
 [*] --> pending_payment
 pending_payment --> confirmed: verified capture and live owned hold
 pending_payment --> expired: hold elapsed
 pending_payment --> cancelled: authorized cancellation
 confirmed --> cancellation_requested: authorized request
 cancellation_requested --> confirmed: request denied
 cancellation_requested --> cancelled: authorized resolution
 confirmed --> completed: eligible job completed
 expired --> [*]
 cancelled --> [*]
 completed --> [*]
```
No automatic revival. A reconciliation flag is orthogonal, including late capture on terminal bookings. Confirmed/cancellation_requested retains slot until authorized cancellation or event completion; retain historical reserved date through completion (past dates unavailable).
## Payment capture
```mermaid
stateDiagram-v2
 [*] --> initiated
 initiated --> pending
 initiated --> failed: definitive failure
 pending --> validated: independently verified capture
 pending --> failed: definitive failure
 pending --> expired: session expired
 failed --> validated: verified unexpected capture
 expired --> validated: verified late capture
```
Validated is monotonic; duplicate/reordered failures cannot downgrade it. Mismatch/risk/ambiguous outcome is separate review status, not trusted capture. Refund lifecycle separate: none/requested/partial/refunded/failed, with evidence. No automatic real refunds.