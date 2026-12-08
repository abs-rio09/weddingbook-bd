# Project context

WeddingBook BD is a proposed Bangladeshi wedding and event services marketplace. Pilot geography: Dhaka and Chattogram; BDT; Asia/Dhaka; mobile-first. Roles: guest, customer, vendor and admin. Initial categories: venues, decoration, photography, catering. Customers discover and compare packages, check dates, reserve one package and pay a proposed 30% sandbox advance. Vendors manage packages, availability and bookings; admins approve listings and resolve exceptions. Reviews are tied to completed bookings.

Candidate stack (not yet architecture-approved): Next.js 15, TypeScript, Tailwind, shadcn/ui, Supabase PostgreSQL/Auth/Storage, SSLCommerz sandbox, Vercel. Confirm currently supported versions before implementation. Direct bKash and production settlement are deferred; merchant-enabled bKash via gateway is conditional.

Owner prefers minimal oversight, 5–10 tasks per batch, planning before implementation, and discussion in Bangla with English technical documents. The existing `docs/PRD.md` is a detailed preliminary specification, not an approved baseline. Refer to `DECISIONS.md` for unresolved choices and `docs/SRS.md` for testable draft requirements.

Source of truth: approved decisions and approved specs in repository. No GitHub repository, Codex execution or production services have been connected by this batch.
