# WeddingBook BD

A company-managed wedding and event service booking platform for Bangladesh. Customers can hire an individual photographer, designer, decorator or other worker without buying a full package or creating an account.

**Status: planning approved · Batch 06 local implementation authorized · application not started.**

## Start here

| For | Read |
|---|---|
| Project owner / reviewer | [Consolidated review](REVIEW.md) · [Approval record](docs/dev/BASELINE_APPROVAL.md) |
| Codex / implementation agent | [Agent instructions](AGENTS.md) · [Batch 06 handoff](docs/dev/BATCH_06_HANDOFF.md) · [Next batch prompt](NEXT_BATCH_PROMPT.md) |
| Developer / reviewer | [Documentation index](docs/README.md) · [Engineering conventions](docs/dev/REPOSITORY.md) · [Contributing](CONTRIBUTING.md) |
| Project tracking | [Progress](PROGRESS.md) · [Task register](TASKS.md) · [Batch 06 GitHub tracker](https://github.com/abs-rio09/weddingbook-bd/issues/6) |

## Product scope

- Standalone named-worker hiring; guest checkout without an authentication account.
- Individual worker accounts, availability calendars and assigned jobs.
- Trusted administration; one admin sufficient, no fixed account cap.
- Local demo: Dhaka and Chattogram, same-city services, fictional profiles, illustrative 30% advance and 15-minute reservation hold.
- Separate later gates for actual payments, external email, hosted infrastructure and production release.

## Roadmap

| Batch | Status |
|---|---|
| 01 — Planning and requirements | Approved design |
| 02 — Architecture and system design | Approved design |
| 03 — Database, API and security | Approved design |
| 04 — UI/UX | Approved design |
| 05 — Development automation | Approved design |
| 06 — Core implementation | Authorized local-only; pending execution |
| 07 — Booking, payment and role workspaces | Pending; separate authorization |
| 08 — Testing and release readiness | Pending; separate authorization |

41 planning deliverables; 27 proposed database tables, 75 API operations, 27 UI route groups and 28 representative wireframes. These are design artifacts, not implemented or runtime-verified features.

## Design and documentation

[PRD](docs/PRD.md) · [SRS](docs/SRS.md) · [Architecture](docs/architecture/README.md) · [Diagrams and ERD](diagrams/README.md) · [Database and API](docs/data/README.md) · [UI wireframes](docs/ui/wireframes/README.md) · [Development readiness](docs/dev/README.md)

Proposed stack approved for local demo: Next.js 16, Node.js 24 LTS, TypeScript, Tailwind CSS, Supabase PostgreSQL/Auth/Storage. Exact dependency versions are checked and pinned at bootstrap. No install commands or live demo links are provided yet because application files and lockfile do not exist.

## Repository safety

Public repository. Use fictional records only. No credentials, real personal information, confidential records or live payment payloads. See [security guidance](SECURITY.md) and [repository maintenance](docs/dev/REPOSITORY_MAINTENANCE.md).

Approved design baseline: [4f85f95](https://github.com/abs-rio09/weddingbook-bd/commit/4f85f958f81e869b89f6ffc79c3070a544fc7724). Subsequent documentation-only changes do not alter that design. Start from current main containing the approval record; verify ancestry and record the actual checkout SHA. The earlier vendor-marketplace concept remains in Git history; current worker-centric requirements take precedence. No open-source license has been selected.
