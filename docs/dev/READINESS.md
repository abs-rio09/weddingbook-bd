# Readiness review and release gates
Planning drafts B01–B05 are available. Status: READY FOR OWNER REVIEW, NOT IMPLEMENTATION-APPROVED. No app/package/lockfile, actual database, provider account, Codex execution, active CI, deployment or runtime tests. GitHub planning branch/PR exists after commit. 
## Gate A — authorize Batch 06 local implementation
Owner explicitly approves reviewed baseline SHA after PR dependency review/integration; confirm material proposals: single-company roster, P0 same-city and standalone worker/date, 15-min hold/30% demo advance, email OTP/local capture, scope exclusions, stack major families and proposed brand. Confirm no physical inventory/team cart in P0 unless amended. Authorize local-only code branch and tests; no paid/hosted resources. Record decision and SHA. Verify Codex repo read/write/checkout environment, model entitlement (not verified here), Docker/local Supabase capability and supported exact dependencies before bootstrap. If no provider/DB local capability, document and implement independent slices, do not claim integration.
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
| PR integration and owner baseline approval | Pending |
| Real branding, assets, legal/policy/merchant/email | Open; real launch gate |
| Application implementation | Not started |
See [review](../../REVIEW.md), [validation](VALIDATION.md), [handoff](HANDOFF.md). Do not confuse five planning batches with implemented software percentage.
