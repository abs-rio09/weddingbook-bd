# WeddingBook BD

A wedding and event service booking platform for Bangladesh. Find, compare and hire individual service professionals without buying a full wedding package.

## Features

- Browse workers, services, prices and availability.
- Book as a guest or with a customer account.
- Manage worker profiles, schedules and assigned jobs.
- Manage bookings, workforce and payments through an admin workspace.

**Status:** In development. The app shell runs locally; worker search, booking, accounts and payment are planned and not yet available.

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

Local Supabase setup and environment variables (`.env.example`) arrive with the database work and are not required for the app shell yet.

## Documentation

[Architecture](docs/architecture/README.md) · [Diagrams](docs/diagrams/README.md) · [Documentation](docs/README.md)
