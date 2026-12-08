# Wireframe specification — responsive concept
Static vector boards are editable design source, not application implementation. Representative screens use invented labels and sample BDT prices, not real worker listings or ratings. Image areas are placeholders; brand, fonts and photos not approved. All 27 route IDs specified in [sitemap](SITEMAP.md), core visual screens in [boards](wireframes/README.md). Supporting routes reuse defined shells and patterns; no claim of high-fidelity finished website.

## Boards
| Board | Coverage | Desktop / mobile |
|---|---|---|
| [Public discovery](wireframes/01-public.svg) | Home, search/list, profile | Both |
| [Guest checkout](wireframes/02-checkout.svg) | Event/contact/OTP/review/pay/result/track | Desktop summary + mobile stages |
| [Customer and worker](wireframes/03-workspaces.svg) | Customer booking history, worker jobs/calendar/profile | Both |
| [Admin operations](wireframes/04-admin.svg) | Admin overview/roster/booking/payment case | Both |

## Screen layout blueprint
| UI IDs | Desktop structure | Mobile and primary action |
|---|---|---|
| 01/02 | Header → hero + date/city/category search → categories → workers → how it works → footer | Stacked hero, compact category cards, Explore services, visible Track booking |
| 03 | Search/title + filter sidebar + 2–3-column cards + compare bar | Filter drawer + single card, compare action labeled |
| 04/05 | Gallery/profile left, offer/date/reserve right; compare attribute grid | Gallery then offers, date and CTA; comparison stacked by attribute |
| 06 | Stepper + event/contact/verification/review form, sticky summary | Sequential stages; inline summary and clear CTA; no signup required |
| 07/08/09 | Centered status/track card, details with action and payment summary | Full-width status, generic OTP tracking; safe retry/cancel/review |
| 10/11/12/27 | Narrow centered auth/invite/MFA/reset form, role derived | One column, optional sign in for customers, no role picker, no staff registration |
| 13 | Readable policy/help document + contents | Text reflow, approved contact/policy only |
| 14/15 | Customer shell + booking list/detail/profile | Booking cards + drawer nav, view booking |
| 16/17 | Worker shell + job list + detail | Job cards/date, complete if eligible |
| 18/19 | Calendar + selected-day panel; approved/pending profile | Calendar and date detail stacked, upload/pending review |
| 20/21/22 | Admin shell + preview queues/roster/catalog forms | Compact drawer, list cards, labeled dialogs |
| 23/24 | Masked booking table/detail + case queue and actions | Record cards, explicit reason/recent MFA reveal, recheck |
| 25/26 | Moderation/audit list, filters and redacted detail | Compact list, review reason dialog; no export |
 
## Required states for every data-driven screen
- Loading: skeleton with reserved layout, aria-busy and short status, not indefinite disabled screen.
- Empty: distinguish no data vs no matching filters; clear filters or relevant next step.
- Error: show safe reason, field validation and retry; no PII or raw provider payload, distinguish unavailable/expired/conflict; private access 404 generic.
- Mutation pending: lock repeated UI action, retain idempotency; no optimistic final payment/booking/approval.
- Success: persistent server-confirmed result and next action. Do not claim payment captured, refund or availability based on redirects, UI guesses or stale cached status.
- Expired/revoked session: reverify/re-auth; no automatic replay privileged write. On guest verification expiry preserve only non-sensitive selection.
- Mobile: nav drawer, dialogs, keyboard access, focus, safe-area, screen-reader status; test actual rendered behavior later.
Wireframe visual assets cover representative core paths and layout intent; [customer](CUSTOMER.md), [worker](WORKER.md), [admin](ADMIN.md) provide full interaction contracts and exceptional states.

