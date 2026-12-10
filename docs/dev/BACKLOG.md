# Ordered implementation backlog
24 tasks across B06–B08, eight per batch, P0 unless explicitly deferred. Baseline approved and merged, SHA 4f85f958f81e869b89f6ffc79c3070a544fc7724. B06–B08 local implementation is authorized one task/PR at a time under the [zero-budget local workflow](AGENT_SETUP.md); owner merges. External sandbox/preview and production remain separately gated. Scope is standalone worker hire and account-free guest checkout. Each task includes implementation + negative tests + evidence; no phase silently waived. FR/NFR and API references are design acceptance, not executed checks.

## Batch 06 — core foundation & discovery
| ID | Task | Depends on | Acceptance and evidence |
|---|---|---|---|
| B06-01 | Pin stack, create Next.js/TS project and UI shell; scripts, lockfile, minimal active CI | approved baseline | Versions/peer deps recorded, clean npm ci, lint/typecheck/unit/build, design checker + contract validation, no real secrets |
| B06-02 | Local Supabase and ordered schema migrations, narrow runtime roles/grants/RLS, transaction helper contracts | 01 | 27-table schema, migration reset from empty, privilege negatives, actual DB version/role/pooler compatibility; no hosted project |
| B06-03 | Deterministic fictional seed (30 worker profiles) and public catalog projections | 02 | repeatable seed, city/category/offer eligibility, approved-only projections and no PII (FR-01/02; API-01–04/63) |
| B06-04 | Optional customer auth, worker/admin fixture identity, SSR guards, provider invite/MFA/recovery adapters | 02 | FR-04/15, API-06–10/70–74, AAL1 admin denied, no role metadata escalation, exact invite binding, single admin works, local-only |
| B06-05 | App guest challenge/outbox/grant, CSRF and rate limiting; local mail capture | 02,04 | FR-14, API-11–13/66, no auth.users creation, parallel OTP/scope/resend/expiry tests, no external email |
| B06-06 | Landing, services and worker search/filter UI, responsive design tokens | 01,03 | UI-01–03; active categories, stable filters, loading/empty/error, 360px + keyboard |
| B06-07 | Worker detail/gallery, available date read and compare UI | 03,06 | UI-04/05, API-03–05/63, compare 2–3, safe media, advisory availability; no claim booking works yet |
| B06-08 | Core integration, docs, contract/role and accessibility checks | 01–07 | source/DB/API smoke, FR/NFR evidence for implemented slices, no unimplemented endpoint fake success, Batch 07 dependency readiness |

## Batch 07 — transactional and workspace features
| ID | Task | Depends on | Acceptance and evidence |
|---|---|---|---|
| B07-01 | Worker/date slots, block/unblock, transactional expiry and race tests | B06-02/05/07 | API-04/30–32/60–61/68; at most one hold per worker/date, different workers independent, lock order proven |
| B07-02 | Server quote, immutable policy/price snapshot, guest/customer checkout/reservation | 01, B06-04/05 | API-14/15/64; owner XOR, same-city, version/policy, replay safety, one hold, no signup; price exact poisha |
| B07-03 | Payment attempts, fake adapter + sandbox adapter, validation/reconciliation and durable jobs | 02 | API-19–22,54–56; never trust redirect; validated allocation once, late/mismatch/extra review; fake-only tests, real sandbox smoke separately authorized |
| B07-04 | Guest tracking, result and cancellation; customer booking history/profile | 02/03 | API-16–20/24/25/66, UI-07–09/14/15; verify exact grant, pending/review/expiry UX, cancellation step-up |
| B07-05 | Worker profile/submissions, media, calendar, assigned jobs and completion | 01/02, B06-04 | API-26–35; own jobs only, private contact window, approved rates read-only, media quarantine, eligible complete |
| B07-06 | Admin workforce, invite approval and catalog | B06-04,05 | API-36–48/60–62/67/68/75; AAL2, transitions/version/consent, no role picker or admin cap, suspension case |
| B07-07 | Admin bookings/case queues, cancellation, evidence, audit and sensitive reveal | 03/04/06 | API-49–56/59/65/69; no force-paid/reassignment, verified evidence, recent MFA, masked lists |
| B07-08 | Eligible reviews/moderation and end-to-end fake demo checks | 04/05/07 | API-23/57/58/63; unique completed booking review, redaction, guest→payment→worker→review, evidence and no live deployment |

## Batch 08 — verification & release readiness
| ID | Task | Depends on | Acceptance and evidence |
|---|---|---|---|
| B08-01 | Full migration/DB/RLS/invariant/parallel transaction regression | B07 | DB-01–07, AUTH-08, role routine tests; fresh local reset, no bypass, exact command evidence |
| B08-02 | Full auth, guest, provider-fake, payment and gap regression | B07 | AUTH-01–08, PAY-01–08, GAP-01–09; no false confirmation, failure/recovery proven |
| B08-03 | Playwright E2E and accessibility, responsive and bilingual copy review | B07 | E2E-01–03, UX-01–12, 320/360/390/768/1024/1440, screen-reader/keyboard/zoom; actual results |
| B08-04 | Security, dependency/secret scan and privacy review | 01–03 | T-01–16, SEC-01–04; no unresolved critical/high exploitable defects; document exceptions and fix |
| B08-05 | Performance and load, query plans | 01/03 | representative test method and NFR-07 measurements, no unverified scalability claims |
| B08-06 | Backup/restore, durable job/reconciliation and ops runbook | 01/02 | restore isolated fixture, recover dedupe/slot/keys, test scheduler failure and manual cases |
| B08-07 | Owner-authorized real sandbox smoke + preview readiness | 01–06 | if credentials/approval absent mark blocked, no fake pass; validated sandbox event paths, no real funds; actual preview separately approved |
| B08-08 | Final defect repair, review evidence, demo handoff/release gate | 01–07 | green required checks for intended demo, known limitations, owner decision; production separately blocked until full gate |

Dependency shorthand same-batch 01 etc; B07-06 depends on B07-05 for workforce UI plus B06 auth. Independent slices may proceed, but do not merge incompatible contract changes. If provider access missing, complete independent local fake tests and mark real sandbox tests blocked. Live task state is tracked in Issues #12–35; see [local workflow](AGENT_SETUP.md) and historical [baseline approval](BASELINE_APPROVAL.md). P1 full locale toggle, favorites, marketing notifications, bundles, rental/physical goods, multiple crews/shifts, commission/payout/payroll, real payments and auto-substitution excluded.
