# Environment and secret contract
Planning only. Template [env.example.txt](env.example.txt) is documentation, not executable config. No .env or keys created. Owner provisions services after approval; default local/test uses disposable Supabase CLI + local mail capture + deterministic fake gateway. Hosted preview and actual SSLCommerz sandbox require explicit authorization and separate credentials; fake success never displayed as a verified real-provider transaction. Production mode disabled; no live payment.

| Variable / setting | Scope | Contract |
|---|---|---|
| WB_ENV | server | local/test/preview; production deployment not authorized |
| APP_ORIGIN | server | exact trusted HTTPS origin (localhost permitted only isolated dev/test); no Host-derived redirects |
| NEXT_PUBLIC_SUPABASE_URL | public | approved project URL |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | public | publishable key only; never secret/service role |
| WB_DB_READ_URL, WB_DB_MUTATE_URL | server restricted | TLS least privilege role pools, private routine EXECUTE only |
| WB_DB_PAYMENT_URL, WB_DB_DELIVERY_URL | isolated server | restricted payment/delivery routines; no customer/admin impersonation |
| WB_DB_OPERATOR_URL, WB_DB_MIGRATION_URL | operator only | separate provision/migration job, not app environment; never PR runner secrets |
| SUPABASE_AUTH_BROKER_SECRET | isolated operator/auth invitation broker | provider secret for narrow invitation/recovery tasks; not general app DB client |
| WB_GUEST_OTP_HMAC_KEY, WB_CONTACT_LOOKUP_HMAC_KEY, WB_CSRF_KEY | server secret | distinct cryptographic keys; versioned rotation, min 256-bit random, no hardcoded keys |
| WB_DATA_KEYSET | server secret | versioned AEAD keys; authorized decrypt only; backup/rotation plan |
| WB_PAYMENT_MODE | server | fake/local test or sandbox; live rejected |
| WB_FAKE_GATEWAY_KEY | server, local/test only | signs fake gateway validation ids; fake mode refused outside WB_ENV local/test |
| SSLCOMMERZ_STORE_ID, SSLCOMMERZ_STORE_PASSWORD | payment server only | sandbox credentials only; required iff sandbox adapter selected |
| WB_PAYMENT_HOST_ALLOWLIST | server | deployment-reviewed provider origins, fixed by environment; never client configurable |
| WB_MAIL_MODE | server | capture/local or approved sandbox delivery; no public mail in CI |
| WB_MAIL_FROM, WB_MAIL_PROVIDER_URL, WB_MAIL_PROVIDER_SECRET | delivery only | only if approved external sandbox email, verify sender/host/quota; no real recipient in tests |
| WB_JOB_AUTH_SECRET | scheduler/server | authenticate internal job endpoint, separate from user sessions; local runner no public endpoint |
| WB_BOOKING_HOLD_MINUTES, WB_ADVANCE_BPS | server | 15 and 3000 proposed; integer basis points, policy/quote versioned |
| WB_GUEST_OTP_TTL_SECONDS, WB_GUEST_RESEND_SECONDS, WB_GUEST_MAX_ATTEMPTS | server | proposed 600/60/5; verified server response; destination/IP/pre-session quota |
| WB_GUEST_CHECKOUT_TTL_SECONDS, WB_GUEST_BOOKING_TTL_SECONDS, WB_GUEST_STEPUP_SECONDS | server | 1800/3600/600 proposed |
| WB_ADMIN_STEPUP_SECONDS | server | recent TOTP window proposed 300; validate signed claims/session |
| WB_MAX_UPLOAD_BYTES, WB_MAX_BODY_BYTES, WB_MAIL_SEND_BUDGET | server | proposed 5 MiB photo, 64 KiB JSON except bounded upload, explicit cap approved before external email |
| WB_DEFAULT_LOCALE, WB_EVENT_TIMEZONE, WB_CURRENCY | server/UI safe | en, Asia/Dhaka, BDT; full locale switch P1 |
No API secret in NEXT_PUBLIC_* or client props. Separate environments/profiles; environment validation fail closed if invalid, incomplete or live/production selected without later explicit gate. For production preview actual secure cookies; local loopback use HTTPS dev proxy or supported localhost secure-cookie behavior, never ship insecure fallback. Validate server-only import boundaries/bundle and logs. 
Local: Docker compatible runtime; CLI start/status, local DB reset only disposable DB, local mail capture UI bound localhost; never commit generated URLs/keys. Seed fictional 30 workers, account fixture identities with example.invalid, deterministic IDs and no real emails. Fixtures may receive local mail only. External delivery disabled by default.
CI: no repository/production secrets; create disposable local config from runner-provided ephemeral values, no echo; disable outbound provider calls except dependency installs; use fake adapters. No production keys in Vercel preview/fork builds, no automatic deploy or migration; explicit approval and least privilege. 
Before actual sandbox: owner creates/authorizes dedicated Supabase preview and SSLCommerz sandbox, optional verified mail channel; configure in provider secret settings manually or authorized operator, not chat/GitHub. Verify no unexpected charges; hosted scheduler/plan limits and privacy review. Secret rotation/recovery documented in SECURITY.md; redact logs, reject untrusted redirects, retain encrypted evidence only.
