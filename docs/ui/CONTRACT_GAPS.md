# UI-to-API design review — gaps, not implemented
No Batch 03 API ID changed. Resolve these at Batch 05 contract gate, not by fabricating UI data.

| Gap | Impact | Proposed resolution |
|---|---|---|
| G-01 | Admin worker detail and calendar need readable scoped worker details/current date kinds; API-36 roster summary and API-41 catalog do not explicitly return all detail | Extend 36/41 contract with scoped detail or add reviewed admin GET routes; until then no detailed calendar preview, only explicit date block/unblock with server conflict |
| G-02 | Admin payment case expanded detail/evidence and cancellation request need exact allowed actions, request ID/resolution code list | Specify redacted detail fields and permitted resolution choices in 49/50/53; add detail endpoint only if needed; never guess code or mark paid |
| G-03 | OTP resend, auth callback/MFA/invite/reset exact provider flows and recent MFA for contact reveal not fully defined | Finalize response cooldown/retry and provider SSR flows in Batch 05; no invented provider screens or messages |
| G-04 | City semantics for worker service area and event city not fully approved | Current quote contract checks eligible city; avoid promising travel/remote service, clarify policy |
| G-05 | Real help channel, privacy/terms/cancellation text and production rates not approved | Sandbox fixtures only; no invented contact or production CTA; require reviewed policy before launch |
| G-06 | Admin/worker dashboards have list endpoints, no aggregate counts or earnings | Use list previews and loaded counts only; no fake KPIs; aggregate endpoint only if approved |
| G-07 | Portfolio remove/reorder and quote pending-checkout recovery not fully specified | No removal until contract approved; memory-only form and verified booking tracking; define safe resume behavior |
| G-08 | Public compare selection and sort options, API error payload allowed actions, locale policy version not fully enumerated | Define in typed API/OpenAPI contract; use validated sort options and policy bundles, no hardcoded unsupported actions |
| G-09 | Admin approval of worker invite/profile and activation transitions need clear server action flags | Define allowed transitions/role status per worker detail; no generic edit of role/payment |
All are implementation contract review items, not blockers to UI draft. Preserve owner requirements and sandbox boundary. Record any API amendment in decision log and acceptance matrix.
