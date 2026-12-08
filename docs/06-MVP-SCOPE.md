# 06 — MVP scope and success gates

## In scope (P0)
Public landing, vendor directory, city/category/date/event/budget filters, vendor profile, package comparison, authentication, vendor application/approval, package and availability management, single-package checkout, sandbox advance, customer/vendor dashboards, admin exception queue, completed-booking reviews, responsive design and core security tests.

## P1 (defer if P0 is unstable)
Full Bangla/English UI, favorites, email notifications, subtle animations, analytics. Bilingual landing copy is design-ready independently.

## Explicit exclusions
Multi-vendor cart, hourly bookings, multiple crews per date, dynamic quote pricing, direct bKash API, platform commissions, automated refunds/payouts, escrow, chat, AI recommendations, native apps and nationwide rollout. No real funds or actual payout records in demo.

## Proposed business constraints
Dhaka and Chattogram, four vendor categories, BDT and Asia/Dhaka. One event per vendor per day; 15-minute temporary hold; 30% advance rounded to nearest poisha, 70% remaining balance arranged offline. These are draft choices D-01–D-04; architecture can evaluate alternatives before baseline approval.

## Demo exit gate
Fictional seed; public discovery and sandbox end-to-end flow; role and storage isolation; concurrent booking tests; validation/replay/late-payment tests; responsive and accessible core pages; reproducible setup and green configured checks. Production launch is separate and requires merchant approval, contracts, policies, support ownership, security review and recovery procedures. Four-week implementation is a target after planning, not a guaranteed delivery date.
