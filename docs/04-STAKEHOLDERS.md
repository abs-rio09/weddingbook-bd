# 04 — Stakeholders and responsibilities

| Stakeholder | Goals | Permissions / limits |
|---|---|---|
| Guest | Discover and compare | Public approved listings only |
| Customer (including family/event organizer) | Plan, book, pay advance, track status, review | Own profile/bookings; cannot alter payment confirmation |
| Vendor owner | Publish accurate packages and manage dates | Own business; public listing requires approval; relevant booking details only |
| Admin/operator | Verify listings, moderate and resolve exceptions | Trusted role only; sensitive actions audited; no secret disclosure |
| Gateway | Hosted checkout and validation | External system; callbacks untrusted until verified |
| Project owner | Scope, funding, release and policies | Approves material decisions and release gates |
| AI development agents | Design, implement, verify | Repository-scoped permissions; no independent production release |

## Primary journeys
Guest searches and compares; customer authenticates, creates booking/hold, pays sandbox advance and checks verified result; vendor applies, obtains approval, manages packages and dates, fulfils and completes events; admin approves/rejects and handles exceptions. A completed booking enables one customer review.

## Responsibility rules
Vendor owns package accuracy and real-world calendar updates. Platform owns application state, authorization, transaction reconciliation and support escalation. Production refund and settlement accountability is unresolved (D-03). The gateway alone cannot establish that a vendor is trustworthy or an event was fulfilled.
