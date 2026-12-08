# Decision log

All entries are provisional unless explicitly approved by the owner. Starting the planning batch is not acceptance of individual business choices. Drafting can use the proposed defaults; dependent implementation and live release remain gated.

| ID | Proposal / status | Rationale / resolution gate |
|---|---|---|
| D-01 | Proposed: one vendor/event per day | Conservative concurrency model; assess multi-crew feasibility in Batch 02 |
| D-02 | Proposed: 15-minute hold | Limit stale holds; align with gateway expiry before payment implementation |
| D-03 | Proposed: 30% advance, 70% offline; refund/settlement unresolved | Advance is not platform revenue; obtain policies and merchant agreement before live payment |
| D-04 | Proposed: SSLCommerz sandbox; bKash only if merchant-enabled | Direct integration deferred; verify gateway capabilities before integration |
| D-05 | Proposed: no MVP commission; future revenue model unselected | Validate demand and vendor economics before monetization |
| D-06 | Proposed: Next.js 15 candidate plus Supabase etc. | Compare supported versions and architecture options in Batch 02; no outdated deployment |
| D-07 | Proposed: Dhaka/Chattogram, four categories, 30 fictional vendors | Limit pilot scope; confirm vendor recruitment and coverage |
| D-08 | Proposed: English technical docs, Bangla discussions, bilingual copy; full i18n P1 | Reduce scope while enabling accessible local UX |
| D-09 | Proposed: one vendor business per account, trusted admin role | Review multi-business and staff needs in Batch 02 |
| D-10 | Proposed: milestone approval, 5–10 tasks, bounded auto-repair | Owner requested low oversight; repository integration still not configured |
| D-11 | Open: vendor verification and legal/privacy/retention policies | Required before real vendor or production payment operations |

Record future decisions with date, alternatives, tradeoffs, approval evidence and affected artifacts.
