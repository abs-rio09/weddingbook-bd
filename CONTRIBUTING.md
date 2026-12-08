# Contribution and implementation workflow

This public repository is an owner-managed project; public visibility does not grant implementation or deployment authority. No open-source license has been selected. See [AGENTS.md](AGENTS.md), [review](REVIEW.md), and [approval](docs/dev/BASELINE_APPROVAL.md).

1. Read the current specs and identify an authorized task ID from the [backlog](docs/dev/BACKLOG.md).
2. Inspect current main, verify approved baseline ancestry and record the starting SHA. Use a focused branch: planning/ for design, docs/ or chore/ for housekeeping, impl/ for authorized implementation.
3. Preserve guest account-free booking, individual worker accounts, trusted admin authorization, booking exclusivity and verified payment rules.
4. Use fictional fixtures, local disposable resources and exact supported dependencies. No external services, actual personal data or secrets. Do not weaken tests or use forced dependency fixes.
5. Record exact checks and outcomes, including blocked/not-run checks. Update relevant task/progress/decision records. Use the PR template for authorized publication; never push application changes, merge, deploy or start another implementation batch without authorization.

Batch 06 is authorized for local execution only. The [Batch 06 tracker](https://github.com/abs-rio09/weddingbook-bd/issues/6) mirrors progress; the backlog, handoff and actual verification report remain the detailed source of truth. A GitHub issue, template or checklist is not additional execution permission.
