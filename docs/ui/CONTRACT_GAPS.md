# UI-to-API design review — Batch 05 dispositions
Nine prior gaps addressed at design level in [amendments](../data/AMENDMENTS-v0.4.md). No runtime implementation or owner approval. Original Batch 04 file preserved in its commit.

| Gap | Design disposition | Remaining implementation / release gate |
|---|---|---|
| G-01 | Add API-67 worker detail, API-68 calendar; scoped masked data and flags | Verify server DTO and role isolation |
| G-02 | Add API-69 case detail; API-50/51/53/56 allowed resolution enums and evidence rules | Verify sandbox evidence, no invented refund/force-confirm |
| G-03 | API-11 resend fields; API-70–74 invite/MFA; explicit provider exchange and fresh MFA design | Actual SSR, mail delivery, provider invite/MFA behavior test; cost approval before external email |
| G-04 | P0 worker city must equal event city and be active; no remote/travel promise | Owner approval for city scope; future travel feature separate |
| G-05 | Versioned fictional sandbox policy, honest help/status and no production CTA | Real reviewed terms/privacy/refund/merchant/help contacts and pricing required before launch |
| G-06 | Queue/list previews only; loaded item count labeled, no aggregates/earnings | Aggregate feature deferred, no added endpoint |
| G-07 | Removal/reorder deferred; memory-only quote form; safe resume existing scoped booking/idempotent retry | Verify refresh and lost response cases; no guest email-wide search |
| G-08 | Enumerated sort/compare/allowedActions/errors, immutable locale bundle, OpenAPI typed design | Generate and validate types, response schemas and UI parity during implementation |
| G-09 | Explicit invite/profile/account transitions, API-75 private consent/verification and server action flags; admin cannot set role/payment | Transaction/role tests, operator recovery |
All nine have a documented design disposition; none is claimed verified at runtime. G-05 production legal/merchant inputs and G-03 external provider configuration remain real blockers for production; they are not silently assumed resolved. P0 remains guest-first standalone hire.
