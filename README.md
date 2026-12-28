# WeddingBook BD

A wedding and event service booking platform for Bangladesh. Find, compare and hire individual service professionals without buying a full wedding package.

## Features

- Browse workers, services, prices and availability.
- Book as a guest or with a customer account.
- Manage worker profiles, schedules and assigned jobs.
- Manage bookings, workforce and payments through an admin workspace.

**Status:** In development. Worker search, booking, accounts and payment are planned and not yet available.

| Milestone | State |
|---|---|
| App shell (Next.js, TypeScript, Tailwind) | Done |
| Local database schema, roles and row-level security | Done |
| Demo worker catalogue (30 fictional workers) and public catalogue API | Done |
| Account sign-in, worker invites and staff MFA (server API) | Done |
| Guest email verification, CSRF and rate limits (server API) | Done |
| Search, worker profiles and compare | Done |
| Worker calendar: block, unblock and hold expiry (server API) | Done |
| Booking quote and checkout reservation (server API) | Done |
| Payments: fake gateway, sandbox adapter and reconciliation (server API) | Done |
| Booking history and booking detail (server API) | Done |
| Booking cancellation with guest step-up (server API) | Done |
| Customer profile (server API) | Done |
| Live guest checkout, payment result and tracking pages | Done |
| Customer sign-in, bookings and profile pages | Done |
| Customer checkout, booking detail and cancellation pages | Done |
| Royal design system and animated 3D home page | In review |

Detailed task status: [docs/STATUS.md](docs/STATUS.md).

## Tech stack

Next.js 16 · TypeScript · Tailwind CSS · Node.js 24 LTS · Supabase

## Getting started

Requires Node.js 24 (see `.node-version`) and npm 11.

```bash
git clone https://github.com/abs-rio09/weddingbook-bd.git
cd weddingbook-bd
npm ci
npm run dev        # http://localhost:3000
```

Quality checks:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Local database (needs Docker; uses the pinned Supabase CLI, local only):

```bash
npm run db:start        # start local Postgres
npm run db:reset:local  # rebuild from supabase/migrations
npm run test:db         # start, reset (with demo seed) and run pgTAP tests
npm run db:stop
```

`db:reset:local` loads `supabase/seed.sql`: 30 fictional demo workers, no real people. The catalogue API (`/api/v1/services`, `/api/v1/workers`, …) reads through `WB_DB_READ_URL` and answers 503 when it is not set; the rest of the app needs no environment variables. See `.env.example`.

## Documentation

[Architecture](docs/architecture/README.md) · [Diagrams](docs/diagrams/README.md) · [Documentation](docs/README.md)
