# WeddingBook BD — Consolidated owner review (Batch 01–05)
**Status: planning drafts ready for owner approval; application implementation NOT started or authorized.** Date: 2026-12-08. Review branch: planning/batch-05. This file is the single entry point for reviewing the baseline.

## 1. Confirmed owner requirements — no reconfirmation needed
- Hire an individual photographer, designer, decorator or other available worker without buying a full wedding package.
- Customer account optional, no hidden auth account for guests; secure booking-specific verification/tracking.
- Each worker has an individual account and own jobs/calendar/profile. One admin sufficient; no hardcoded admin cap; trusted role only.
- Public repository, no actual private data or credentials; planning first, 5–10 tasks at a time, Codex implementation after approval.
Proposed single-company roster, not multi-vendor marketplace; physical goods/rentals/team bundles not confirmed.

## 2. Planning inventory and previews
| Batch | Drafts | Evidence |
|---|---|---|
| 01 | 8 requirements drafts | [PRD](docs/PRD.md), [SRS](docs/SRS.md), [scope](docs/06-MVP-SCOPE.md) |
| 02 | 9 system design drafts | [Architecture](docs/architecture/README.md), [diagrams](diagrams/README.md), PR #1 |
| 03 | 8 data/API/security drafts | [Data](docs/data/README.md), [27-table ERD](diagrams/erd.md), PR #2 |
| 04 | 8 UI/UX drafts | [UI](docs/ui/README.md), [wireframes](docs/ui/wireframes/README.md), PR #3 |
| 05 | 8 development-readiness drafts | [Development index](docs/dev/README.md), [validation](docs/dev/VALIDATION.md), Batch 05 PR |
Five of eight batches drafted (62.5% of batch count, NOT 62.5% implemented).

| UI board | Review |
|---|---|
| [Public discovery](docs/ui/wireframes/01-public.svg) | Home/search/worker/compare |
| [Guest checkout](docs/ui/wireframes/02-checkout.svg) | Account-free event/contact/OTP/review/payment/result/track |
| [Customer and worker](docs/ui/wireframes/03-workspaces.svg) | Optional history, assigned jobs/calendar/profile |
| [Admin](docs/ui/wireframes/04-admin.svg) | Small-team queues, roster, masked booking/cases |
Proposed palette burgundy #70283D, ivory #F8F4ED, gold #B89559 decorative, charcoal #262320; "Your day. Your people." [Design system](docs/ui/DESIGN_SYSTEM.md), [Bangla/English copy](docs/ui/COPY_RESPONSIVE.md). 28 representative frames, 27 screen groups; not live browser designs.

## 3. What Batch 05 adds
- [Stack plan](docs/dev/STACK_LOCK.md): supported-family checks for Next.js 16 and Node 24 LTS, React/Tailwind, Supabase, tests; exact version pins at bootstrap.
- [Repo conventions](docs/dev/REPOSITORY.md), [environment](docs/dev/ENVIRONMENT.md) and placeholder template; local fake payment and capture email by default.
- [Contract amendments](docs/data/AMENDMENTS-v0.4.md) and [OpenAPI draft](docs/data/openapi.v1.json): 75 operations, original 66 method/path/IDs preserved, nine new including admin detail/calendar/cases, invite/MFA and consent verification. 27 logical tables, no new table; explicit state and durable rate limits.
- [Nine gap dispositions](docs/ui/CONTRACT_GAPS.md): design addressed, external provider and real policy remain open; no runtime implementation claim.
- [24 implementation tasks](docs/dev/BACKLOG.md) (8 each B06–08), [Codex master prompt](docs/dev/CODEX_MASTER_PROMPT.md), [handoff](docs/dev/HANDOFF.md), [CI/test plan](docs/dev/CI_TEST_PLAN.md) and [readiness gates](docs/dev/READINESS.md).

## 4. Owner decisions for baseline (unchecked = not explicitly approved)
- [ ] Approve brand direction and landing copy for local demo (real logo/approved imagery can follow).
- [ ] Confirm P0 single-company worker roster, standalone service, one worker/date, same-city pilot; physical product/rental/team bundle excluded or specify amendment.
- [ ] Confirm proposed demo booking rules: 15-minute hold, 30% advance, 70% outstanding; actual cancellation/refund/settlement/compensation not decided.
- [ ] Confirm email OTP/local capture for local demo; actual mail provider/cost not authorized.
- [ ] Confirm Next.js 16/Node 24/Supabase stack direction and version pin procedure; exact patch, provider compatibility checked at B06.
- [ ] Approve amended API/DB/security design and local fake/capture testing, no live services.
- [ ] Approve reviewed commit SHA as planning baseline and authorize Batch 06 local implementation only; authorize planning PR integration separately or explicitly together.
Real production policy, worker consent, reviewed legal/merchant agreement, support contacts, provider accounts, hosted spend and deployment remain separately gated. Confirmed role/guest/standalone requirements already recorded. Owner can review by saying what to change; no manual file edits necessary.

## 5. What is not done
No installed package/lockfile, application source, database migration, active CI, actual runtime test, Codex execution, external email/payment, hosted project or deployment. Static source/ID/reference checks only; full OpenAPI validator/codegen, SVG rendering, actual accessibility/security and usability tests remain. See [validation](docs/dev/VALIDATION.md) and [decisions](DECISIONS.md). No actual real provider or payment verified. Exact stack patches and runner access must be checked at bootstrap.

## 6. Approval and handoff
Review PR #1 -> #2 -> #3 -> Batch 05 PR in dependency order; preserve branch bases until reviewed and retarget as needed; no direct main change or automatic merge. Record final approved SHA, date and owner approval in decision log/review before implementation. Then authorize B06 and open Codex using [master prompt](docs/dev/CODEX_MASTER_PROMPT.md) and [next batch instructions](NEXT_BATCH_PROMPT.md). ChatGPT connector writes planning; actual Codex access/model/runner not verified; no autonomous dispatch configured.
Suggested approval wording: "Approve the reviewed planning baseline and proposed local-demo defaults, authorize integration of the reviewed planning PRs and Batch 06 local implementation only. No hosted services, live payments or deployment." Modify any proposed choice before approving. This sentence is a suggested prompt, not an existing approval.
