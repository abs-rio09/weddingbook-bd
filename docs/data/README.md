# Batch 03 — Database, API and security design (draft)
Based on Batch 02 commit 593771c7b617f254fb9f709fb950f2decbb28326 and owner-approved direction (standalone worker hire, optional customer account, no admin cap). These are design contracts, not deployed SQL or implemented API. Previous business assumptions remain provisional.

| Task | Deliverable |
|---|---|
| B03-01 | [ERD](../../diagrams/erd.md) |
| B03-02 | [Logical schema](SCHEMA.md) |
| B03-03 | [Constraints, indexes and transactions](INVARIANTS.md) |
| B03-04 | [RLS and authorization](ACCESS.md) |
| B03-05 | [API specification](API.md) |
| B03-06 | [Identity and guest checkout](IDENTITY.md) |
| B03-07 | [Payment design](PAYMENT.md) |
| B03-08 | [Threat model and security](SECURITY.md) |

[Acceptance and traceability](ACCEPTANCE.md), [validation report](VALIDATION.md), [decisions](../../DECISIONS.md). No migration, application, live DB, payment or external email in this batch.

## Current contract update (Batch 05)
Use [v0.4 API amendments](AMENDMENTS-v0.4.md), [API index](API.md) and [OpenAPI draft](openapi.v1.json) for implementation design; 75 proposed operations, original 66 paths and IDs preserved. 27 table names unchanged; schema clarifications in SCHEMA.md. Nine gap dispositions in [UI contract gaps](../ui/CONTRACT_GAPS.md). Historical Batch 03 validation describes v0.3 only; [Batch 05 validation](../dev/VALIDATION.md) covers amendments. No runtime implementation.
