# Context and containers
```mermaid
flowchart TD
 G[Guest or customer browser] --> A[Next.js web and API]
 W[Worker browser] --> A
 M[Admin browser] --> A
 A --> S[Supabase Auth]
 A --> D[PostgreSQL RLS and restricted transactions]
 A --> O[Supabase Storage]
 A --> V[Guest contact verification provider]
 A --> P[SSLCommerz sandbox]
 P -->|Untrusted IPN| A
 A -->|Independent validation| P
 A --> L[Redacted audit and operational telemetry]
```
Guest verifier provider TBD. Browser has no service-role credential. Database is authority for locks and reconciliation.