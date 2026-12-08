# Reference notes
Reviewed public documentation on 2026-12-08 to inform proposed controls; exact installed versions and integration behavior remain to validate.
- PostgreSQL explicit locks: https://www.postgresql.org/docs/current/explicit-locking.html — consistent lock order, short transactions, retry deadlocks safely.
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security — grants plus RLS, secret key bypass, definer safety.
- Supabase API security: https://supabase.com/docs/guides/api/securing-your-api — nonexposed schemas, function grants and optional Data API disablement.
- SSLCommerz: https://developer.sslcommerz.com/doc/v4/index.html — hosted payment, independent transaction validation, amount/currency/risk fields; confirm sandbox status mapping.
- OWASP forgot password guidance: https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html — applied by analogy to one-time guest verification, enumeration and expiry.
- OWASP CSRF: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — session-bound proof and origin checks.
