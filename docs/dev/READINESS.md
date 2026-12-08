# Readiness review and release gates
Planning drafts B01–B05 are available. Status: OWNER-APPROVED LOCAL-DEMO BASELINE; B06 LOCAL HANDOFF AUTHORIZED, EXECUTION NOT STARTED. No app/package/lockfile, actual database, provider account, Codex execution, active CI, deployment or runtime tests. Planning PRs #1–4 merged; [approval evidence](BASELINE_APPROVAL.md). 
## Gate A — authorize Batch 06 local implementation
Owner approved on 2026-12-08; merged design SHA 4f85f958f81e869b89f6ffc79c3070a544fc7724; approved defaults and scope in BASELINE_APPROVAL.md. Owner approval and PR integration satisfied. B06 local-only execution handoff ready; remaining preflight must be verified in actual Codex session. No paid/hosted resources, external email, live payment or deployment. Verify Codex repo read/write/checkout environment, model entitlement (not verified here), Docker/local Supabase capability and supported exact dependencies before bootstrap. If no provider/DB local capability, document and implement independent slices, do not claim integration.
## Gate B — local functional demo
Required implemented FR-01–16/NFR tests for scope, all relevant CI commands green, exact version lock, fresh migrations/seed, 30 fictional profiles, optional guest no auth user, single admin + role isolation, unique worker/date hold, payment fake explicitly labeled, duplicate/late/refund review, responsive/accessibility acceptance, no actual PII or secret. Local fake demo allowed only when approved; cannot claim real payment verified.
## Gate C — hosted sandbox demo (separate authorization)
Owner approves preview costs/provider scope, isolated Supabase preview project and authorized SSLCommerz sandbox merchant, approved verification delivery (local capture for local only), exact callback/session/expiry/risk mapping tested, hosted narrow DB roles/pooler and durable scheduler verified, no real customer data or funds. Configure secrets in protected environments; do not deploy from fork or auto-run migrations. Verify Vercel actual runtime, job frequency/limits, error/retry/monitoring, restore/reconcile. Report real sandbox smoke separately from fake. If missing any required credential/authorization, block hosted sandbox, not silently degrade.
## Gate D — real production (not authorized)
Reviewed company/worker agreements/consent, real policy/privacy/retention and cancellation/refund/settlement/compensation, merchant approval and actual enabled methods, secure paid infrastructure/cost approval, production data protection, monitoring/incident owner, restore drill, legal/security review, accessibility/usability and payment/concurrency tests, no unresolved critical/high exploitable issues. Owner explicitly approves deployment and real payment separately. Production disabled by default; never use test policy or mock payment as real service. Do not make legal/compliance claim.
 
## Readiness checklist
| Item | Status |
|---|---|
| User-confirmed role/guest/standalone requirements | Recorded |
| PRD/SRS, UML/HLD/LLD, ERD/schema/access, UX | Drafted |
| Gap G-01–09 design dispositions and OpenAPI | Drafted, review pending |
| Pin plan, env, CI/test and Codex backlog | Drafted |
| Exact versions installed/lock verified | Not run; B06-01 |
| Actual Supabase/role/grant/SDK/provider tests | Not run; B06/B07 |
| Codex execution/model/repo/runner permissions | Not verified in Codex |
| PR integration and owner baseline approval | Complete — approved design SHA recorded; B06 local handoff |
| Real branding, assets, legal/policy/merchant/email | Open; real launch gate |
| Application implementation | Not started; B06 pending execution |
See [review](../../REVIEW.md), [validation](VALIDATION.md), [handoff](HANDOFF.md). Do not confuse five planning batches with implemented software percentage.
