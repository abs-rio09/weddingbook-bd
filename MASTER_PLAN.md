# Master plan
| Batch | Work | Gate |
|---|---|---|
| 01 | Vision, problem, market, stakeholders, FR, NFR, scope, PRD | Revised for owner direction |
| 02 | Use case, activity, sequence, class, state, architecture options, HLD, LLD, stack | Draft, traceability and PR review |
| 03 | ERD, schema, constraints/indexes, RLS, API, guest/role auth, payment, security | Contract and failure-case review |
| 04 | Sitemap, journeys, wireframes, design system, layouts, components, responsive, copy | Guest-first UX |
| 05 | Repo conventions, supported stack/pin plan, environment, API amendments/OpenAPI, backlog, Codex, CI/test plan, readiness | Owner approval before coding |
| 06 | Local bootstrap, DB roles/schema, fictional catalog, auth/guest, discovery, worker detail/compare, core checks | Core checks |
| 07 | Calendar, booking, payment, guest tracking, account/worker/admin dashboards, review | Sandbox E2E |
| 08 | Unit/integration/E2E, security, performance, fixes, preview, monitoring | Demo pass; production separate |
5–10 tasks per batch. No code until planning gate; no live money until policies/merchant/security approved.

Detailed pending implementation tasks: [B06–08 backlog](docs/dev/BACKLOG.md). Read [review](REVIEW.md) and [readiness](docs/dev/READINESS.md) before approval. Planning only; no active CI or implementation.
