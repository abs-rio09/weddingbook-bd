# Batch 07 verification log

Evidence for Batch 07 tasks, recorded per task. Local/fake only; no hosted services.

## B07-01 — Worker/date calendar, block/unblock, transactional expiry, race tests

- Branch: `agent/B07-01`. Starting SHA: `81a324d` (main after #74 and #69).
- Local stack: `supabase start` (DB, Auth, PostgREST, Kong), PostgreSQL 17.12.

### Local results (2026-12-12)
| Command | Result |
|---|---|
| `npm run test:db` | pass, 6 files / 151 tests (30 calendar) + `tests/db/calendar-concurrency.mjs` ok |
| `npm test` | pass, 19 files / 213 tests (6 new calendar unit tests) |
| `npm run lint`, `typecheck`, `build`, `check:planning` | pass; 4 calendar route files |
| End-to-end against local Supabase Auth + DB (`next dev`; local-only DB logins; fixture passwords set only in the local DB for the run) | pass, see below |

End-to-end run: anonymous → 401; worker01 login → 200; own calendar → 200 with kinds and allowed actions; block without Idempotency-Key → 400; foreign Origin → 403 `CSRF_INVALID`; block → 200 `blocked`; repeat → 200 (no second audit row); past date → 422 `INVALID_STATE`; unblock → 204, then `open`; worker on the admin route → 403; customer on the worker calendar → 403; admin at aal1 → 403 `MFA_REQUIRED`; public API-04 still reports seeded blocked dates as unavailable.

pgTAP B07-01 checks: EXECUTE boundaries (app_read / app_mutate / app_operator / anon), own kinds and actions, past dates, 90-day range, admin read; customer, suspended worker, other worker and admin-as-self refused (42501); block, repeat no-op, single audit row, unblock and repeat; past refused; admin reason required; live hold and reserved dates never blocked or unblocked (WB409); stale hold reclaimed with its pending booking expired; sweep expires exactly the stale hold.

Concurrency check (two real connections): while A holds the (worker, date) slot lock, B on the same slot times out on the lock (55P03), C on another worker and on another date proceeds; after A commits, the waiting B sees `blocked` and exactly one change is recorded.

### Not run / not applicable
- Admin calendar end-to-end at aal2 needs a TOTP enrolment for the admin fixture; covered by pgTAP and unit tests.
- Hold creation is B07-02 (checkout); holds here are inserted by the tests.
