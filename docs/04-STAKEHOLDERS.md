# Stakeholders v0.2
| Actor | Responsibility | Boundary |
|---|---|---|
| Guest customer | Browse, verify contact, book/pay, track, cancel/request and review | No account; own booking via scoped proof |
| Registered customer | Same services plus own history/profile | No other customer data |
| Worker | Individual account, portfolio edits for review, calendar, own assigned jobs | No other worker's data or payment, approval or role mutation |
| Admin | Roster, approve offers/rates, booking oversight, exceptions, moderation/audit | Trusted provisioned account, no shared login or public admin registration; one enough, no hard cap |
| Gateway | Hosted checkout and validation | Callback untrusted until independently verified |
| Owner/operator | Approve policy and release; control privileged provisioning | Not a fourth public role |
Worker sees necessary event details for authorized confirmed assignments; suspension revokes access and triggers follow-up; no silent replacement. Worker membership does not establish legal employment.
