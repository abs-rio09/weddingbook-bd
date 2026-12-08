# 05 — Requirements index and priorities

The existing PRD FR-01 through FR-13 are preserved verbatim in `PRD.md` section 4; their acceptance criteria form the initial functional baseline. `SRS.md` adds explicit NFR identifiers and traceability. All requirements below are proposed P0 unless marked otherwise.

| ID | Capability | Key test |
|---|---|---|
| FR-01 | Search and filter | Only approved matching active packages |
| FR-02 | Vendor details | Hide unapproved profiles |
| FR-03 | Package comparison | Compare 2–3 eligible packages |
| FR-04 | Authentication | Protected routes deny invalid sessions |
| FR-05 | Calendar | No past/blocked/held/reserved booking |
| FR-06 | Checkout | Revalidate price/date and snapshot totals |
| FR-07 | Advance payment | Validate provider transaction; replay safe |
| FR-08 | Customer dashboard | Own bookings and cancellation requests |
| FR-09 | Vendor onboarding | Admin approval before public visibility |
| FR-10 | Vendor dashboard | Owner isolation, manage package/calendar |
| FR-11 | Fulfilment | Complete eligible confirmed booking only |
| FR-12 | Reviews | One per completed owned booking |
| FR-13 | Administration | Trusted roles and audit records |

P1: full bilingual interface, favorites, email notifications, animation, analytics. Landing-page bilingual copy can be prepared during design. Critical rules: one vendor/day (D-01); 15-minute hold (D-02); sandbox-only checkout, 30% advance and 70% outstanding balance; no real payout/refund claims (D-03/04). See `SRS.md` for NFR tests and `PRD.md` for detailed flows and requirements. Future requirements must carry stable IDs, priority, acceptance tests and decision links.
