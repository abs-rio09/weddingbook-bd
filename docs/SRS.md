# SRS v0.2 (draft)
[PRD](PRD.md) FR-01–16 is functional baseline draft. Guest is not an auth account. Worker/admin individually authenticated; all authorization deny-by-default. [Traceability](architecture/TRACEABILITY.md).

| ID | Requirement | Acceptance to implement |
|---|---|---|
| NFR-01 | Authorization | Cross-customer/guest/worker denied; inactive role revoked; no self-elevation |
| NFR-02 | Booking integrity | Concurrent same worker/date at most one active hold/reservation; expiry/block race |
| NFR-03 | Payment integrity | Duplicate/reordered/late/mismatch/risk tests; no double credit or resurrection |
| NFR-04 | Privacy | Public projection excludes PII/secrets; protected storage, redacted logs |
| NFR-05 | Accessibility | Keyboard, contrast, focus, labels, reduced motion; WCAG 2.2 AA target |
| NFR-06 | Responsive | 360px mobile and desktop including guest flow |
| NFR-07 | Performance | Target LCP <=2.5s, CLS <=0.1, INP <=200ms; record device/network, field validation later |
| NFR-08 | Maintainability | Typed modules, migrations, lockfile, reproducible tests |
| NFR-09 | Recovery | Nonproduction restore, preserve audit/financial history, reconcile |
| NFR-10 | Observability | Redacted correlation IDs, audit, actionable exception queue |
| NFR-11 | Localization | BDT integer poisha, Asia/Dhaka event date, Bangla text |
| NFR-12 | Deployment safety | Sandbox default, separate environments, production approval |
| NFR-13 | Guest security | No auth user creation; single-use expiry, bounded attempts/rates, scoped revocable sessions, CSRF, no enumeration |
| NFR-14 | Privileged access | Trusted provisioning, individual accounts, MFA, live role checks, audited grant/revoke, sole-admin recovery |

No runtime tests yet; DB/API specifics Batch 03. Technical parameters provisional.
