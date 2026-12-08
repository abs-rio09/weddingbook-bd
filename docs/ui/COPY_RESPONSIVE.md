# Bilingual copy and responsive UX
Proposed English/Bangla content; full translated UI remains P1 (D-08), but core copy supplied to review. Native Bangla proofreading and brand approval before launch. Use BN/EN language tags for mixed content; no manual string concatenation, locale-aware dates and currency while backend Asia/Dhaka/BDT authoritative. API integer poisha decimal strings, avoid floats. No invented ratings, worker names claimed real, guaranteed availability, legal promises, fake discounts or payment method not enabled.

| Surface | English | বাংলা |
|---|---|---|
| Hero headline | Your day. Your people. | আপনার আয়োজন, আপনার পছন্দের মানুষ। |
| Hero description | Find the right people for your special moments. Hire one service or plan your day, your way. | বিশেষ মুহূর্তের জন্য খুঁজে নিন আপনার পছন্দের সেবাদাতা। প্রয়োজন অনুযায়ী একটি সেবাও বুক করতে পারেন। |
| Primary CTA | Explore services | সেবা খুঁজুন |
| Worker search | Find a worker | সেবাদাতা খুঁজুন |
| Track | Track booking | বুকিংয়ের অবস্থা দেখুন |
| Optional sign-in | Sign in (optional for booking) | সাইন ইন (বুকিংয়ের জন্য বাধ্যতামূলক নয়) |
| Category | Photography | ফটোগ্রাফি |
| Category | Decoration | সাজসজ্জা |
| Category | Videography | ভিডিওগ্রাফি |
| Category | Design | ডিজাইন |
| Category | Event support | অনুষ্ঠান সহায়তা |
| Worker card | View profile | প্রোফাইল দেখুন |
| Offer | Book this service | এই সেবাটি বুক করুন |
| Date | Check availability | তারিখের প্রাপ্যতা দেখুন |
| Empty | No matching services. Try another date or filter. | মিলে যায় এমন সেবা পাওয়া যায়নি। অন্য তারিখ বা ফিল্টার চেষ্টা করুন। |
| Checkout | Continue as guest | অ্যাকাউন্ট ছাড়াই এগিয়ে যান |
| Contact | We use your contact details for this booking and verification. | এই বুকিং ও যাচাইয়ের জন্য আপনার যোগাযোগের তথ্য ব্যবহার করা হবে। |
| OTP | Enter the verification code | যাচাইকরণ কোড লিখুন |
| Tracking generic | If the details are eligible, we will send a verification code. | তথ্য যাচাইযোগ্য হলে আমরা একটি যাচাইকরণ কোড পাঠাব। |
| OTP error | The code is invalid or expired. Try again. | কোডটি সঠিক নয় অথবা মেয়াদ শেষ হয়েছে। আবার চেষ্টা করুন। |
| Summary | Review booking | বুকিংয়ের তথ্য যাচাই করুন |
| Terms | I agree to the reviewed booking terms and cancellation policy. | বুকিংয়ের শর্তাবলি ও বাতিলের নীতিতে আমি সম্মত। |
| Amount | Total / Advance / Remaining | মোট মূল্য / অগ্রিম / বাকি |
| Payment | Pay advance | অগ্রিম পরিশোধ করুন |
| Demo | Sandbox demo — no real money | পরীক্ষামূলক পেমেন্ট — আসল টাকা নয় |
| Conflict | This date is no longer available. Choose another date. | এই তারিখটি আর খালি নেই। অন্য তারিখ বেছে নিন। |
| Price changed | The price has changed. Review the new quote. | মূল্য পরিবর্তন হয়েছে। নতুন মূল্য যাচাই করুন। |
| Pending | Checking payment. Please do not pay again yet. | পেমেন্ট যাচাই করা হচ্ছে। এখনই আবার পেমেন্ট করবেন না। |
| Confirmed | Booking confirmed | বুকিং নিশ্চিত হয়েছে |
| Expired | Reservation expired | সংরক্ষণের মেয়াদ শেষ হয়েছে |
| Review case | Payment needs review | পেমেন্ট পর্যালোচনা প্রয়োজন |
| Cancel request | Cancellation requested | বাতিলের অনুরোধ পাঠানো হয়েছে |
| Error | We couldn't complete the request. Check status or try again. | অনুরোধ সম্পন্ন করা যায়নি। অবস্থা দেখুন অথবা আবার চেষ্টা করুন। |
| Worker | My jobs / Calendar / Profile | আমার কাজ / ক্যালেন্ডার / প্রোফাইল |
| Worker action | Mark job complete | কাজ সম্পন্ন হিসেবে চিহ্নিত করুন |
| Admin | Workers / Services / Bookings / Payment cases | সেবাদাতা / সেবা / বুকিং / পেমেন্ট পর্যালোচনা |
| Admin sensitive action | Reveal contact with a reason | কারণ উল্লেখ করে যোগাযোগের তথ্য দেখুন |
| Admin pay | Request payment recheck | পেমেন্ট পুনরায় যাচাইয়ের অনুরোধ |
| Review | Leave a review | মতামত দিন |

Do not offer language toggle until all critical checkout states, errors and policies in selected locale reviewed. Terms and cancellation text are placeholder requirements, not legal content. Use reviewed policy bundle from API-64, not these strings as terms.

## Responsive behavior
| Width | Layout |
|---|---|
| 320–479 px | One column, 16px gutters, stacked filter drawer, single card per row, single-field OTP, form then inline summary; bottom CTA only with sufficient safe-area padding |
| 480–767 px | One/two cards as fit, full width forms, dashboard cards instead of wide tables |
| 768–1023 px | Two-column catalog, collapsible filters, compact dashboard rail, detail form/summary stack or split if readable |
| 1024–1439 px | Sidebar filters, 2–3 result columns, two-column profile/checkout, staff sidebar + content |
| 1440+ px | Center public max width 1200, 3 result columns, dashboard constrained but tables fit; no excessive line length |
Use CSS responsive layout rather than device detection; touch/keyboard equally supported. Keep booking CTA and price visible without obstructing focus; ensure virtual keyboard does not hide fields. No horizontal scroll for standard content; compare/table may offer labeled scroll region plus mobile cards, not hide information. Images responsive aspect ratio, placeholder if unavailable, text alternatives. Test 320 reflow, 360/390 mobile, 768 tablet, 1024 and 1440 desktop, 200% zoom and Bangla text expansion. Mobile dashboard navigation uses labeled drawer, not icon-only tabs. Back navigation retains non-sensitive filters, not private form payload. Do not persist PII in local/session storage.

