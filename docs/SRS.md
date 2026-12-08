# Software Requirements Specification — v0.1 (draft)

## Purpose and context
See `01-VISION.md`, `02-PROBLEM.md`, `04-STAKEHOLDERS.md` and `06-MVP-SCOPE.md`. The system is a mobile-first BDT marketplace for Dhaka/Chattogram. External actors include payment gateway and trusted operator. Candidate architecture is not yet approved.

## Functional requirements
`PRD.md` section 4 is incorporated by reference as the full FR-01–FR-13 specification and acceptance criteria. `05-REQUIREMENTS.md` provides the traceability index. PRD sections 5–7 describe proposed user flows, routes, booking states, exclusivity and money rules. Sections 8–10 are initial design inputs only, not final architecture/API/schema. Resolve conflicts through the decision log rather than treating draft schema as implementation mandate.

## Nonfunctional requirements (proposed)
| ID | Requirement | Acceptance / measurement |
|---|---|---|
| NFR-01 | Authorization and data isolation | RLS and server role checks; tests deny cross-customer/vendor access, role escalation, unapproved public data |
| NFR-02 | Booking integrity | Concurrent same-vendor/date requests produce at most one active hold/reservation; expired hold recovery tested |
| NFR-03 | Payment integrity | Validate amount, currency, transaction and risk server-side; duplicates/reordering/late callback tests never double-credit or overwrite reservation |
| NFR-04 | Privacy and secrets | No credential or PII in public projection, browser secret bundle, demo seed or ordinary logs; storage authorization tests |
| NFR-05 | Accessibility | Keyboard operability, labels, focus, contrast, alt text and reduced-motion checks; WCAG 2.2 AA target, not compliance claim |
| NFR-06 | Responsive usability | Core flows verified at 360 px mobile width and desktop; loading, error and empty states |
| NFR-07 | Performance | Target LCP <=2.5s, CLS <=0.1, INP <=200ms under representative conditions; report test device/network and method; field validation later |
| NFR-08 | Maintainability | Typed domain services, source-controlled migrations and lockfile, documented reproducible setup, lint/typecheck/build and configured tests |
| NFR-09 | Recoverability | Document backup and restore; test restore in nonproduction; preserve payment/audit history and reconcile exceptions |
| NFR-10 | Operational visibility | Redacted error and audit events, actionable payment review queue; test failure paths |
| NFR-11 | Localization | BDT/poisha and Asia/Dhaka date calculations; Bangla-compatible rendering; full locale toggle P1 |
| NFR-12 | Deployment safety | Sandbox by default; separate secrets/environments; owner approval and live launch gate |

## Traceability and verification
FR-01–03 -> discovery E2E; FR-04/08–10/13 -> role and RLS integration; FR-05–07 -> concurrency and payment integration; FR-11–12 -> completion/review tests. NFR-01–12 -> tests and documented checks above. Exact test IDs and commands belong to testing/architecture batches. `DECISIONS.md` records unapproved assumptions. No implementation tests have run in Batch 01.
