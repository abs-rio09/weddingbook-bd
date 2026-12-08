# CI, quality gates and test matrix (proposal)
No active Actions workflow, packages, migrations, tests or branch rules installed in Batch 05. [Example YAML](ci.workflow.example.yml) intentionally outside .github/workflows with placeholder action SHAs. Only activate after owner approves baseline and scripts exist. Use public repo PR runner with no secrets; isolate local Docker/Supabase, fake gateway and mail capture, no actual external email/payment or preview auto-deploy.

## Command contract (implement after approval)
| Command | What it must do |
|---|---|
| python3 scripts/check_planning.py | docs IDs, links, ERD/OpenAPI and SVG XML checks |
| npm ci | exact approved package-lock and Node/npm versions |
| npm run lint | ESLint CLI, no next lint; fail errors/warnings per chosen rules |
| npm run typecheck | tsc --noEmit, strict |
| npm run test:contract | OpenAPI 3.1 validate, generate DTOs, check diff and runtime schema fixtures incl error/actor headers; no drift |
| npm run test:unit | Vitest pure domain, exact money, timezone, state transitions, crypto/rate limits, provider adapters |
| npm run db:start | pinned local Supabase CLI start; local config only |
| npm run db:reset:local | guarded local reset from empty plus fictional seeds; explicitly reject remote/project refs |
| npm run test:db | supabase test db / pgTAP, grants, RLS, constraints and routine tests |
| npm run test:integration | local API + DB/Auth/Storage, independent connections for real lock/concurrency, role/guest/money cases |
| npm run test:e2e | Playwright with local app, capture/fake provider, guest and role journeys; axe scans + manual later |
| npm run build | next build; separate lint/typecheck |
| npm run scan:secrets | pinned reviewed Gitleaks scanner or equivalent; scan staged/diff and history, no raw secret in report |
| npm audit --audit-level=high | dependency advisory check, triage findings; no force fix |
| npm run db:stop | stop disposable local instance, never remote |
Scripts are desired names, not current runnable commands except existing Python checker (not executed this batch). Define them in B06-01/02 and later slices with explicit readiness. No noop scripts or fake green placeholders. If command is missing, mark not_run/blocked; before required checks become active, record stage-specific check names as not applicable, not passed.

## Jobs and triggers
- planning validation: any planning PR, Python docs checker. 
- bootstrap/implementation CI: pull_request and push main after implementation starts; least permissions contents:read, no pull_request_target running untrusted code, no secrets/artifacts from external contributors; pin reviewed action commit SHAs, dependency and CLI versions; cancel superseded runs, bounded timeout. Use npm ci, cache only dependency artifacts not credentials. Restrict default workflow token, no deploy.
- quality: docs, contract, lint, typecheck, unit, build, dependency/secret checks. 
- local-db: pinned CLI and Docker, start/reset, pgTAP + integration/concurrency; local test config generated ephemerally, not logged. Always stop. 
- e2e: same disposable stack, app started by Playwright webServer (local HTTPS/loopback), test fixtures seed deterministic, capture mail and fake provider; browser dependencies pinned; screenshots/traces sanitized, private data never real, short retention. Separate from real provider smoke. 
- owner-approved manual sandbox verification: trusted commit, isolated environment, approved credentials supplied only through protected environment, never fork PR; log redacted evidence. Run exact sandbox merchant checks, not CI fakes. No live-money job or automatic Vercel deploy.
- branch rules proposal: require PR and relevant green checks, no force/delete, review by owner or designated human if available (solo owner may review/merge without impossible self-approval rule; set applicable rules and record exception). GitHub rulesets available for public repos but settings/permissions not modified. Require checks only once names and actual workflows exist; do not lock repo on nonexistent jobs.
 
## Test mapping
| Group | Existing IDs | Coverage / strategy |
|---|---|---|
| DB and transaction | DB-01–07, NFR-02/11 | pgTAP constraints/owner XOR, 2+ independent sessions with barrier, exactly one hold; repeat expiry vs callback/block/cancel, timezone boundaries |
| Identity and authorization | AUTH-01–08, FR-04/09/10/14/15 | actual local auth users row count before/after guest, OTP replay/concurrent verification/resend, grant isolation, direct grants/definer search_path, AAL1/revoked roles, sole admin |
| Payment | PAY-01–08 | fake adapter deterministic, independently validated evidence, ambiguity/collision/risk/mismatch/late/duplicate/refund; actual sandbox separate |
| UI/API gap closure | GAP-01–09 | scope, exact DTO/enum/HTTP status, recent MFA, city, policy, resume, invite transitions and no unsupported KPI |
| Security and privacy | SEC-01–04, T-01–16 | direct grants, CSRF/origin, upload sniff/strip, no raw card/OTP/PII, redacted logs, dependency/secret scan, restore |
| End-to-end UX | E2E-01–03, UX-01–12 | guest named hire without account, optional customer history, worker/admin flows, pending/conflict/retry, 320–1440px/zoom, keyboard and screen reader |
| Performance/recovery | NFR-07/09/10/12 | representative device/network and web vitals, query plans/load, isolated restore then reconcile, durable retry and operational alerts |
Unit tests do not prove SQL concurrency or live provider. CI gates stage-sensitive: B06 quality, DB tests and core integration; B07 add all transactional and E2E checks; B08 complete full suites and manual cases. All relevant checks must be green before demo gate. Treat actual test failures as defects, not reasons to disable tests. No arbitrary coverage percentage as sole gate; every critical invariant and negative path has a test. 
Evidence: command, tool/version, commit SHA, exit code, sanitized summary, pass/fail/blocked/not_run, links to CI run or artifact if actual. Actual usability/accessibility manual evidence required; token contrast only design check.
 
Official references checked: https://docs.github.com/en/actions/reference/security/secure-use ; https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets ; https://supabase.com/docs/guides/database/testing ; https://supabase.com/docs/guides/local-development/cli/testing-and-linting ; https://playwright.dev/docs/ci .
