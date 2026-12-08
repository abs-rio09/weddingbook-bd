# WeddingBook BD

A wedding and event service booking platform for Bangladesh. Hire a photographer, designer, decorator or another individual worker without buying an entire wedding package or creating an account.

**Status:** planning approved; local core implementation (Batch 06) authorized but not started.

## Features (planned)
- Individual worker profiles, standalone services, search and price comparison.
- Optional customer accounts; guest booking and verified booking tracking.
- Worker availability, assigned jobs and individual staff accounts.
- Admin workforce, booking and payment oversight.

## Tech stack
Next.js 16 · TypeScript · Tailwind CSS · Node.js 24 LTS · Supabase (PostgreSQL, Auth and Storage). Approved release families; exact compatible versions will be pinned during implementation.

## Project structure

```text
weddingbook-bd/
├── docs/       # requirements, architecture, design and development
├── scripts/    # planning validation
├── .github/    # issue and pull request templates
├── AGENTS.md   # implementation instructions
├── CHANGELOG.md
└── SECURITY.md
```

Application source, migrations, lockfile and tests will be added by authorized implementation tasks, not empty placeholder folders.

## Development
Read [Batch 06 handoff](docs/dev/BATCH_06_HANDOFF.md). No installation or start command is available yet. [Status and tasks](docs/STATUS.md) · [GitHub tracker](https://github.com/abs-rio09/weddingbook-bd/issues/6).

## Documentation
[Documentation index](docs/README.md) · [Product and scope](docs/PRODUCT.md) · [Requirements](docs/PRD.md) · [Architecture](docs/architecture/README.md) · [Database and API](docs/data/README.md) · [UI wireframes](docs/ui/wireframes/README.md) · [Approved baseline](docs/dev/BASELINE_APPROVAL.md).

## Security
Local demo uses fictional records, fake payments and captured email only. Public repository; no credentials, real personal records, live payments or deployment. See [SECURITY.md](SECURITY.md). No open-source license selected.
