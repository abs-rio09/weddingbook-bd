# Project context v0.5
Owner direction (2026-12-08): customer, individual worker and admin accounts; each worker has their own account; customers can hire an individual photographer or order any available service without a bundled wedding package OR an account. One admin is enough to launch; usually 2–5 admins at most operationally, not a software cap. Guest is an unauthenticated actor, not a fourth account role.

Proposed model: one company-managed roster; photography, design, decoration, event support and other configurable categories (exact catalog TBD). Physical merchandise, rental inventory, shipping and full-team packages are not confirmed for MVP. Worker contracting/compensation and pricing authority open. One worker/date per booking; multiple independent bookings permitted. No forced or silent account creation. Guests verify contact and obtain scoped booking access; registered customers get history. Workers/admins authenticate.

Proposed pilot: Dhaka/Chattogram, BDT/Asia/Dhaka, 30 fictional profiles, 15-minute hold, 30% sandbox advance. Next.js 16 recommended rather than 15, not yet approved. See [decisions](DECISIONS.md). GitHub source of truth; batches of 5–10 tasks, English documentation, Bangla discussion. Codex/CI not configured.

Batch 03 design: [data/API/security contracts](docs/data/README.md). 27 logical app tables, 66 original API operation contracts (75 after Batch 05 amendment), separate verified guest grant without an auth account; admin provisioned individually, no seat cap. Decisions D-23–29 remain proposals. No database or application deployed.

Batch 04: [UI/UX drafts](docs/ui/README.md), four representative SVG wireframe boards, proposed visual tokens, bilingual core copy and route/journey mapping. [Owner review](REVIEW.md). Full localization remains P1; no branding or real assets approved. Batch 05 resolves contract and automation gates.

Batch 05: [development readiness](docs/dev/README.md), [amended API](docs/data/AMENDMENTS-v0.4.md), 75 proposed API operations and 27 app tables, 24 pending implementation tasks, local-only bootstrap and separate sandbox/production gates. [REVIEW.md](REVIEW.md) is owner review entry. Application coding requires explicit baseline approval and authorized batch. No active Codex bridge or CI.
