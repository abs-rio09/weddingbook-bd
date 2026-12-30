# Batch 08 verification and release handoff — 2026-12-29

## Scope and disposition

- Issue: [B08-08](https://github.com/abs-rio09/weddingbook-bd/issues/35); draft PR: [#111](https://github.com/abs-rio09/weddingbook-bd/pull/111).
- Actual branch: `copilot/agentb08-08`. Starting SHA: `581803c52a95091bdcd03554824f221e6952800a`; base/main SHA: `dfcff8a5d9687b59962f37cc53b813dfe6a70daf`. The approved design baseline `4f85f958f81e869b89f6ffc79c3070a544fc7724` is an ancestor of main. The starting tree matched main. Verification after the local fixes ran at `d5c21ce161072893c16d31c1214f2bb50696c813`; later changes to this report are documentation-only.
- Local/fake-only checks are green as listed below. The release gate is **BLOCKED**, not passed: the latest GitHub CI run is `action_required` with zero jobs, and B08-07's separately authorized sandbox/hosted-preview evidence is unavailable.
- Owner direction in [AGENTS.md](../../AGENTS.md), dated 2026-12-11, permits local/fake-only B06–B08 work but keeps real sandbox/hosted preview separately gated. No owner approval to release this demo was recorded. Production remains separately unauthorized.
- The successful automated Vercel PR preview status is not CI evidence or B08-07 acceptance.

## Commands and results

Environment: Node `v24.22.1`, npm `11.19.1`, Python `3.12.3`, Docker `28.0.4`; local Supabase CLI `3.6.0` and PostgreSQL `17.12`.

| Command | Result |
|---|---|
| `npm ci` | Pass; 463 packages installed. npm emitted peer-override warnings because ESLint 10.16.0 is newer than the peer range of several Next ESLint plugins. |
| `npm run check:planning` | Pass; planning, traceability, links, backlog, ERD/API/UI IDs, SVG XML and OpenAPI internal references. |
| `npm test` | Pass; 43 files, 358 tests. |
| `npm run lint` | Pass; zero warnings. |
| `npm run typecheck` | Pass; Next route types generated and `tsc --noEmit` passed. |
| `npm run test:db` | Pass at starting SHA `581803c52a95091bdcd03554824f221e6952800a`, before the app-only fixes; fresh guarded local reset, 11 pgTAP files, 290 tests, plus calendar, booking and payment concurrency checks. Container image pulls logged transient registry rate limits and completed on retry. No DB files changed afterward. |
| `npm run build` | Pass after replacing build-time Google Fonts fetches with the system fallbacks required by D-44. |
| `npm run test:e2e` | Pass against the production build/server; 70 passed, 2 skipped, across desktop and 360px mobile projects and English/Bangla. |
| `env -u CI npm run test:e2e -- tests/e2e/full-route-a11y.spec.ts` | Pass; all 4 locale/viewport combinations. |
| `npm audit --audit-level=high` | Pass; zero vulnerabilities reported. |
| Secret scan | Pass; no secrets detected in the changed application/test files. |

The first local E2E attempt exposed a race in the route accessibility test: it checked the CTA locator immediately after navigation, while async route content was still rendering. The visibility assertion now waits for the CTA before testing keyboard reachability. The focused test and full production E2E run pass with that change.

The initial production build failed because `next/font/google` fetched four fonts from `fonts.googleapis.com`. This contradicted D-44's documented system-fallback decision and made builds depend on network access. `layout.tsx` now uses the existing CSS font variables backed by system fonts; no font package or external asset was added.

## B08 acceptance evidence

| Task | Evidence and remaining limitation |
|---|---|
| B08-01 | Fresh local migrations/reset, 290 pgTAP tests and three transaction-concurrency checks passed. |
| B08-02 | Unit and DB suites passed for the implemented auth, guest and fake-payment behavior. No real provider was contacted. |
| B08-03 | Production browser suite passed 70 tests with 2 skips; this does not replace manual screen-reader/zoom review or all planned viewport widths. |
| B08-04 | npm audit and changed-file secret scan passed. Full privacy/security review and owner review remain open. |
| B08-05 | Performance/load measurements and query-plan review not run. |
| B08-06 | Backup/restore, hosted scheduler and operational recovery drills not run. |
| B08-07 | **Blocked** pending separate owner authorization, dedicated sandbox/preview credentials and actual provider/runtime smoke evidence. Fakes and the automated PR preview do not satisfy this task. |
| B08-08 | Defect fixes and local evidence are recorded; **demo release remains blocked** by non-green GitHub CI and B08-07. No production approval. |

Latest GitHub CI run: [52603720169](https://github.com/abs-rio09/weddingbook-bd/actions/runs/52603720169), head `d5c21ce161072893c16d31c1214f2bb50696c813`, conclusion `action_required`; it created zero jobs, so there are no job logs or green required checks. The Vercel status/check succeeded but is not the required CI workflow.

## Known limitations and handoff

- The demo remains fictional and local/fake-only. No real email, funds, payment-provider request, hosted database, sandbox smoke or production behavior was verified.
- B08-04 through B08-06 are not complete; B08-07 requires separate owner approval. B08-08 cannot be marked accepted until the intended CI check is green, dependencies are addressed, and the owner records the demo-release decision.
- Two E2E tests are skipped by their existing device-specific conditions. Accessibility evidence is automated and does not establish WCAG conformance or replace manual assistive-technology review.
- The installed runtime (Node 24.22.1/npm 11.19.1) differs from the exact versions listed in D-44; CI uses Node 24. The peer warnings from `npm ci` did not prevent lint, build, typecheck or tests.
- The canonical task branch name requested in the issue was `agent/B08-08`; this task's existing PR branch is `copilot/agentb08-08`. Work remained on that already-open issue PR to avoid creating a competing branch/PR.

Next steps: obtain owner review of this disposition; get the intended CI run approved/executed and green; complete the remaining local Batch 08 review/operations tasks; request separate authorization before any real sandbox or hosted-preview work. Keep production blocked until its independent full gate is approved and evidenced.
