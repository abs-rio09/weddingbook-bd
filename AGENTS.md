# Agent instructions
Read PROJECT_CONTEXT.md, DECISIONS.md, MASTER_PLAN.md, TASKS.md, PROGRESS.md, docs/PRD.md, docs/SRS.md and relevant architecture/diagrams before changes. Current worker-centric design supersedes historical vendor draft; owner requirements take priority; do not silently resolve material contradictions.

Execute 5–10 related tasks in dependency order; parallelize only independent edits. Record assumptions, acceptance evidence, blockers and status. Continue independent tasks when a dependency is blocked. Two bounded repair attempts per recurring failure, then report. Update TASKS, PROGRESS, DECISIONS and CHANGELOG. Use branch/PR; no direct main changes, merges, deployments, external spending or irreversible changes without authorization.

Guest checkout must not create an auth account. Never authorize by a null account ID, reference or email alone. Workers have individual accounts and isolated jobs/calendar. Admin is a trusted role, one account sufficient, no hardcoded numeric cap or public admin registration. Worker/date exclusivity, verified payment and no mandatory bundle are core. No inventory/shipping or team checkout until approved.

Planning only until baseline approval. During implementation run configured lint, typecheck, unit/integration/RLS/E2E/build checks; report exact results and unrun checks. Tests for guest isolation, role escalation, booking races, late/duplicate payments required. Never bypass checks or expose credentials, actual personal data or live payment information. No real payments until separate release gate.
