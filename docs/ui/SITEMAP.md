# Information architecture and route map
FR-01–16; NFR-01,04–08,11,13–14. Route names proposed; API IDs refer to amended Batch 05 [API contract](../data/API.md). Public catalog is available to everyone. Workers and admins are individually invited; no public staff registration, admin cap, admin role picker, account requirement for buying or mandatory bundle.

## Public / guest navigation
Desktop: logo (Home), Services, Find workers, Track booking, optional Sign in. Mobile: logo, menu; visible Explore services and Track booking links; sign-in secondary. No auto-open signup modal. Footer: service categories, reviewed terms/privacy/cancellation, contact/help (approved company contacts only; no invented phone). Locale control only when selected locale has complete translated flow; otherwise bilingual landing copy and clear default locale. Header search is optional; date, category, city and budget filters accessible from listing. No cart icon in P0; one named worker/service/date per booking.
```mermaid
flowchart TD
 H[Home] --> S[Services]
 H --> W[Find workers]
 H --> T[Track booking]
 H --> L[Sign in - optional]
 S --> W
 W --> P[Worker profile and offer]
 W --> C[Compare]
 C --> P
 P --> Q[Checkout - guest or customer]
 Q --> V[Verify email if guest]
 V --> R[Review and reserve]
 Q --> R
 R --> G[Hosted sandbox payment]
 G --> X[Booking result]
 X --> T
 T --> B[Scoped booking detail]
 L --> D[Customer dashboard]
 L --> J[Worker dashboard if invited]
 L --> A[Admin dashboard with MFA]
```

## Route inventory
Route groups are conceptual, no scaffolding. C=customer, G=guest booking grant or pre-session as noted, W=active worker, A=active admin AAL2; P=public. Server guards, 404 for unauthorized object, no-store protected views.
| Screen ID | Route | Audience | Primary API IDs / behavior |
|---|---|---|---|
| UI-01 | / | P | 01,02; hero + service cards + standalone CTA |
| UI-02 | /services | P | 01; active categories/cities; link filtered workers |
| UI-03 | /workers | P | 01,02; URL filter state, pagination, no PII |
| UI-04 | /workers/[slug] | P | 03,04,63; approved portfolio, offer, date, reviews |
| UI-05 | /compare | P | 05; 2–3 offer IDs, link to selected profile |
| UI-06 | /checkout/[offerId] | P then C/G | 14,64,11,12,15,19,66; no route gate requiring account |
| UI-07 | /booking/result | P shell, C/G detail | 66,16,17,20; generic fallback after gateway |
| UI-08 | /booking/track | P | 11,12,66; reference + verified contact, generic challenge response |
| UI-09 | /booking/[id] | C/G scoped | 17,18,19,20,23,11,12; cancel/review step-up for G |
| UI-10 | /login | P | 07,71–74; provider MFA; server role landing; allowlisted return |
| UI-11 | /register | P | 06; optional customer signup only |
| UI-12 | /forgot-password and /reset-password | P/recovery | 09,10; provider-managed reset |
| UI-13 | /terms, /privacy, /cancellation-policy, /help | P | 64 reviewed policies; approved help content |
| UI-14 | /dashboard/bookings | C | 16,17; only own bookings, link UI-09 |
| UI-15 | /dashboard/profile | C | 24,25; verified email via provider workflow |
| UI-16 | /worker/dashboard and /worker/jobs | W | 33; assigned jobs only, not financial KPIs |
| UI-17 | /worker/jobs/[id] | W | 34,35; minimal contact after confirmation, eligible completion |
| UI-18 | /worker/calendar | W | 30,31,32; own dates, block/unblock only |
| UI-19 | /worker/profile | W | 26–29; own profile, draft, media approval |
| UI-20 | /admin | A | 36,49,53,57; bounded queue previews, not unsupported aggregate KPIs |
| UI-21 | /admin/workers and /admin/workers/[id] | A | 36–40,46,60–62,67,68,75; invite, approve, suspend, media, calendar |
| UI-22 | /admin/catalog and /admin/offers | A | 41–48; categories/cities/qualification, price/version |
| UI-23 | /admin/bookings and /admin/bookings/[id] | A | 49–52,65; masked contacts, audited reveal |
| UI-24 | /admin/payments | A | 53–56,69; cases and evidence, not force-confirm or fake refund |
| UI-25 | /admin/reviews | A | 57,58; moderation reason |
| UI-26 | /admin/audit | A | 59; redacted filters |
| UI-27 | /auth/confirm and invited-staff acceptance | provider | 70–74; provider SSR exchange per amendments; never user-chosen role |
All authenticated shells support 08 logout; guest booking supports 13 revoke. Provider integration follows [amendments](../data/AMENDMENTS-v0.4.md) and IDENTITY.md; exact pinned SDK behavior to verify.

## Navigation by role
Customer: Bookings, Profile, Browse services, Sign out. Worker: Dashboard/Jobs, Calendar, Profile, Sign out. Admin: Overview, Workers, Catalog/Offers, Bookings, Payments, Reviews, Audit, Sign out. Use server verified identity, active status and AAL2 for admin; hide unauthorized controls but never rely on UI for authorization. No owner data from guest email matching account. If staff wants to buy, sign out and use guest/customer context; no role switcher. If guest and customer sessions coexist, explicit mode selection before write; preserve distinct ownership.
