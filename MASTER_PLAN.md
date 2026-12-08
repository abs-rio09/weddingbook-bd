# Master plan

Planning first; batch sizes 5–10. Estimates and task counts are planning targets, not commitments. The owner approves milestones rather than individual routine tasks.

| Batch | Work | Exit gate |
|---|---|---|
| 01 | Vision, problem, market/business, stakeholders, functional requirements, nonfunctional requirements, MVP scope, SRS/PRD | Drafts complete, consistent, review decisions recorded |
| 02 | Use case, activity, sequence, class, state diagrams; architecture options, HLD, LLD, stack decision | UML and architecture reviewed; risky decisions recorded |
| 03 | ERD, logical schema, constraints/indexes, RLS, API contracts, auth, payment, security | Data and API designs reviewed; concurrency and payment scenarios specified |
| 04 | Sitemap, journeys, design system, wireframes, page layouts, components, responsive behavior, bilingual landing copy | Accessible responsive design baseline |
| 05 | Repo conventions, agent instructions refinement, environment, task backlog, Codex prompts, CI, test setup, release checklist | Owner approves implementation baseline; reproducible setup |
| 06 | Scaffold, database, auth, landing, directory, filters, vendor details, comparison | Core discovery passes checks |
| 07 | Calendar, booking, sandbox payment, customer/vendor/admin dashboards, reviews, notifications (P1 only if stable) | End-to-end sandbox booking and role isolation pass |
| 08 | Unit, integration, E2E, security, performance, bug fixes, preview deployment, monitoring plan | Demo gate passes; production gate remains separate |

Batches 02–04 can draft independent sections in parallel; database and API contracts depend on agreed domain boundaries. Implementation must not precede the planning baseline. Split a batch if the change is too large to review safely. No live payment until merchant, legal, settlement, operational and security gates pass.
