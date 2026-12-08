# Design system — proposed direction, v0.4
Brand concept: modern premium wedding, warmth and clarity; no approved logo/photography yet. Public pages use ivory surfaces, burgundy calls to action and restrained gold detail. Staff shells use white/neutral surfaces, readable density, same brand and state tokens. No ornamental dashboard clutter, fake metrics or heavy animation.

## Color tokens
| Token | Hex | Usage |
|---|---|---|
| primary | #70283D | Main CTA, links; white text on primary |
| ivory | #F8F4ED | Public canvas |
| gold | #B89559 | Decorative accent; charcoal text if needed; never gold text on ivory |
| text | #262320 | Primary text |
| muted | #625D58 | Secondary readable text |
| surface | #FFFFFF | Cards/form/dashboard |
| border | #D8CFC5 | Decorative dividers only, not sole control boundary |
| controlBorder | #81766C | Input boundaries and actionable outlines |
| focus | #155C70 | 2–3 px focus ring, offset contrasting background |
| success | #146347 | Verified success label plus icon/text |
| warning | #805000 | Review/pending label plus text |
| danger | #A52E39 | Error/destructive text |
| info | #155C70 | Info/links/neutral state |

Calculated WCAG sRGB contrast for intended opaque token pairs (not a rendered page audit).
| Foreground/background | Ratio | Target | Static result |
|---|---:|---:|---|
| text / ivory | 14.26:1 | 4.5:1 | Pass (static pair) |
| text / surface | 15.63:1 | 4.5:1 | Pass (static pair) |
| surface / primary | 10.19:1 | 4.5:1 | Pass (static pair) |
| primary / ivory | 9.30:1 | 4.5:1 | Pass (static pair) |
| muted / ivory | 5.94:1 | 4.5:1 | Pass (static pair) |
| muted / surface | 6.51:1 | 4.5:1 | Pass (static pair) |
| success / surface | 7.23:1 | 4.5:1 | Pass (static pair) |
| warning / surface | 6.85:1 | 4.5:1 | Pass (static pair) |
| danger / surface | 6.89:1 | 4.5:1 | Pass (static pair) |
| info / surface | 7.51:1 | 4.5:1 | Pass (static pair) |
| focus / ivory | 6.85:1 | 3:1 | Pass (static pair) |
| controlBorder / surface | 4.43:1 | 3:1 | Pass (static pair) |
| controlBorder / ivory | 4.04:1 | 3:1 | Pass (static pair) |
| text / gold | 5.57:1 | 4.5:1 | Pass (static pair) |
Do not use gold on white as normal text, decorative border as only focus/interactive boundary, low-opacity disabled state without clear explanation, or color alone to convey status. Test actual combinations including hover/focus/disabled, image overlays and high contrast/forced-colors.

## Type and spacing
Proposed font families: English headings Cormorant Garamond or Georgia fallback (public hero only); English UI Inter or system sans; Bangla Noto Sans Bengali or system Bengali fallback; all license/source and actual glyph rendering verified before bundling. Self-host only licensed optimized WOFF2; no external fonts in review boards. Staff dashboards all sans. No faux bold, no letter spacing on Bangla text, line heights generous (Bangla 1.6–1.75). Use tabular numbers for prices/date/time, do not break BDT values. 
| Style | Mobile / desktop | Line-height |
|---|---|---|
| Display hero | 36 / 56 px | 1.15–1.25 |
| H1 | 28 / 40 px | 1.25 |
| H2 | 22 / 28 px | 1.35 |
| H3 | 18 / 22 px | 1.4 |
| Body/control | 16 / 16 px | 1.5–1.65 |
| Helper/meta | 14 / 14 px | 1.5 |
| Dashboard table | 14 / 14 px | 1.5 |
Spacing scale 4,8,12,16,24,32,48,64; radii 6,10,16; subtle 1px outline; restrained shadow for elevated dialog only; max content 1200px, 16px mobile gutters and 32px desktop. Buttons default 44–48px high/touch area, no tiny icon-only affordance. 24px WCAG minimum with applicable exceptions; project targets 44px. Keyboard focus visible and not covered by sticky CTA. No hidden horizontal page overflow.

## Reusable component contracts
| Component | Composition and behavior | States |
|---|---|---|
| PublicHeader/Footer | semantic nav, logo/home, services/worker/track, optional sign in; mobile menu focus return; reviewed policies | active, expanded, locale available |
| ServiceTile | category label, icon/placeholder, link to filtered workers | default, unavailable hidden |
| WorkerCard | approved photo/placeholder, name, city, skill, price, reviews/count, compare, view | skeleton, no reviews, unavailable for selected date, error |
| FilterBar/Drawer | labeled city/category/date/budget/sort, apply/reset, result count when known; keyboard drawer | draft, applied, empty |
| CompareTable | 2–3 offers, sticky accessible attribute labels, remove via button, individual CTA | selection invalid, empty, fetch failure |
| OfferCard | title, inclusions/exclusions, duration/capacity, fixed quote estimate, selection | selected/unselected, unavailable |
| AvailabilityCalendar | month, date labels, availability, keyboard or date input alternative, status legend | open, unavailable, past, loading, failed |
| Stepper | text "Step n of 4", current step announced, no reliance on color | current, completed, error |
| Field/FieldError | visible label, required/optional marker, helper, autocomplete, linked error; no placeholder-only labels | default, focus, invalid, disabled explained |
| OTPInput | one text input, paste, inputmode numeric, resend/status | sending, generic failure, cooldown, verified, expired |
| PriceSummary | worker/service/date, total, advance, remaining, policy; server decimal strings formatted exactly | advisory, updated, locked snapshot |
| BookingStatus | independent booking + capture + review labels; permitted actions, text next step | pending/confirmed/expired/cancelled/cancellation_requested/completed + review |
| HoldTimer | server expiry, refresh server state; no auto-payment | running, expired, reconnect |
| DashboardShell | role-specific nav and sign-out; header and main landmark; server guards | loading, expired/revoked, mobile menu |
| DataList/Table | header associations, filters, cursor pagination, card view mobile; no fake total | loading, empty, error, stale |
| ConfirmationDialog | action, subject, impact, reason where required; safe default, focus return | pending, conflict, success/failure |
| Audit/CasePanel | redacted evidence, case status, reason, allowed actions | open, unresolved, resolved; no fake financial result |
| Toast/Alert | polite live feedback; persistent critical status; no PII | success, info, warning, error |
| UploadCard | alt text, type/size validation, progress, quarantine, retry | uploading, processing, pending, approved, rejected |
For each component document accessible name, role, keyboard, focus, loading/empty/error and mobile behavior in implementation stories. Reuse shadcn/ui compatible primitives where suitable; verify rather than assume accessibility. No app components built here.

## Accessibility and performance
Target WCAG 2.2 AA, not certification: 4.5:1 normal text, 3:1 large text and required nontext boundaries; semantic landmarks, one main heading, skip link, meaningful labels, focus order/visibility/non-obscured, 320 CSS px reflow (also test 360, 390, 768, 1440), 200% text zoom, screen-reader names/status messages, alternative to drag, 44px design touch targets; support password manager and OTP paste (avoid cognitive barriers), no CAPTCHA-only block without accessible alternative; dialogs close/return focus, no keyboard trap. Error summary focuses first invalid field; success messages polite, critical failures persistent. Respect prefers-reduced-motion; no auto-playing carousel, video or animations necessary for booking. Accessible date entry fallback and text status, don't rely solely on color. Ensure sticky bottom CTA never covers content/focus; padding and safe-area.
Performance: responsive optimized approved images, aspect ratios, lazy load below fold, prioritize one hero image only if licensed and appropriate, no third-party tracking in checkout; target NFR-07 with real measurements later. 
Official reference checked: https://www.w3.org/TR/WCAG22/ and https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/ .
