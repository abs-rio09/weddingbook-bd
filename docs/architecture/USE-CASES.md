# Use cases
Editable [PlantUML](../../diagrams/use-case.puml). Guest is an actor, not an account type.
| Actor | Use cases | Preconditions and failures |
|---|---|---|
| Guest/customer | Search, compare, standalone hire | Published worker/offer; date advisory; conflict returns alternative |
| Guest | Verify contact, checkout, track/cancel/review | Proof consumed once; scoped grant; expired or wrong proof denied |
| Customer | Optional registration, history | Verified authenticated identity; own bookings only |
| Worker | Profile/calendar/jobs, complete | Active assigned identity; only approved edits public; completion after event |
| Admin | Roster/offers, cancellations, reconciliation, reviews | Live role + MFA; reason/audit; no public provisioning |
| Trusted operator | Provision/revoke admin | Privileged process, audited, recovery for sole admin |
| Gateway | Hosted session/notification | Independent provider validation; no direct DB access |
FR-01–16 covered; detailed API and auth contracts deferred to Batch 03.