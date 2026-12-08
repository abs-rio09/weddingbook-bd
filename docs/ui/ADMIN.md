# Admin operations UX
FR-09,11,13,15; NFR-01,03–04,08–10,12,14. [Access](../data/ACCESS.md), [payment](../data/PAYMENT.md). One admin sufficient; no numeric cap, no public admin registration or create-admin button. Extra admins provisioned by trusted operator outside ordinary UI. Admin login requires AAL2; live role/status, revocation deny. Sidebar/compact mobile navigation; no raw DB view or unsupported analytics.

| Screen | Layout / actions | API |
|---|---|---|
| UI-20 Overview | Bounded preview cards: pending worker approvals, recent bookings, payment cases, reviews; view-all links; no unsupported totals | 36,49,53,57 |
| UI-21 Workforce | Search/filter roster, invite dialog, worker detail with profile, qualification, media review, status, calendar block/unblock | 36–40,46,60–62 |
| UI-22 Catalog/offers | Active cities/categories, worker qualifications and offers; create/edit/version/deactivate | 41–48 |
| UI-23 Bookings | Masked list, date/worker/status filters, detail snapshot, cancellation decision, complete eligible job, contact reveal | 49–52,65 |
| UI-24 Payments | Reconciliation queue, reason/status/time, redacted evidence, recheck, record verified sandbox refund, resolve only allowed case | 53–56 |
| UI-25 Reviews | Published/hidden queue, plain-text comment, moderation reason | 57,58 |
| UI-26 Audit | Redacted event list, actor kind/action/target/time, filters and pagination | 59 |
 
### Workforce and service operations
Invite worker: email/name/reason, confirmation, idempotency; pending delivery/acceptance states, no claim accepted until server state. If conflict existing customer, operator handles, no automatic role upgrade. Approve worker/profile/media after consent/qualification; show current vs requested diff, status reason, version; reject with reason. Suspend/revoke requires consequence text and audit; existing jobs flagged for follow-up, no silent substitute/cancel. Worker detail includes calendar read from API-36/41 only if contract provides it (see gaps); block/unblock use 60/61. Category/city/qualification active toggle impact new bookings; existing snapshots retained. Offer edit form: named worker, category, price in BDT parsed exactly, inclusions/exclusions, capacity/duration optional, active, reason, version. No price on worker account editable. Stale version 409 review changes, don't overwrite.

### Booking and payment exceptions
Masked booking list default: ref, worker/service, date, booking status, independent payment/review state; no customer address/phone. Detail shows snapshot, allowed transitions. Reveal contact: explicit reason and recent MFA, POST 65, audit, display minimum fields temporarily; no export/copy-all action. Cancellation resolution: approve/deny with reason and resolution code, show financial obligation vs verified refund; no "refund completed" without evidence. Complete only eligible job after event date (52). No arbitrary reassign or force confirmed.
Reconciliation: distinct booking status, capture evidence, allocation, refund and review state. Display mismatch/late/extra/ambiguous flags with textual explanation. Recheck is queued (202), no manual Mark paid. Sandbox refund record requires verified provider reference, amount and reason; don't simulate success. Resolve only allowed evidence/code; blocking case remains open if unresolved. Retry idempotent, 409 refresh. Case detail in list expansion only fields from 53; detailed contract gap flagged. No automatic payouts, commissions or payroll.
 
### Feedback, accessibility and administration
Destructive or money-sensitive actions use explicit confirmation naming worker/booking/case, reason, consequences and safe cancel default; only allowed actions enabled after server permission check. No GET mutation for reveal. Mask sensitive evidence; server-provided correlation reference for support (no raw gateway/OTP/session). Success toast plus persistent row update; failure retains reason text in memory, no unreviewed state. Keyboard dialogs, focus return, table headers, mobile card alternative. Session expiry reauth and re-fetch; never replay a privileged action automatically after MFA. Empty queue says "No items in this filter" not unsupported zero counts. Sign out via 08. No admin creation UI.
