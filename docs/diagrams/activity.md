# Booking activity (FR-01–08,14,16)
```mermaid
flowchart TD
 A[Browse and choose worker offer] --> B[Select date and enter event details]
 B --> C{Signed in as customer?}
 C -->|No| D[Verify guest contact without account]
 C -->|Yes| E[Review quote and terms]
 D --> E
 E --> F[Atomic hold and booking]
 F --> G{Hold acquired?}
 G -->|No| H[Choose another date]
 H --> B
 G -->|Yes| I[Hosted sandbox checkout]
 I --> J[Server validates provider transaction]
 J --> K{Valid payment and own unexpired hold?}
 K -->|Yes| L[Confirm booking and job]
 K -->|No| M[Pending, failure, expiry or reconciliation]
 L --> N[Verified guest tracking or dashboard]
 M --> N
```
Guest verification and grant expiration failures require fresh proof. Payment failure may retry while hold remains valid; no automatic resurrection after expiry.