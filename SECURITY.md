# Security and responsible reporting

WeddingBook BD is currently an approved planning repository; no supported running application, production payment integration or security-tested release exists.

- Never commit or post credentials, API keys, session/OTP values, real customer or worker details, raw payment payloads or unredacted logs.
- Report suspected vulnerabilities privately to the repository owner. Use GitHub private vulnerability reporting if it is enabled, or an existing private owner-approved contact channel. Do not create a public issue containing sensitive details. No private contact address or vulnerability-reporting setting is asserted here.
- Include affected commit, sanitized reproduction, impact and suggested mitigation; use fictional data and local environments. Do not test against real users or third-party services without authorization.
- If a secret is exposed, revoke or rotate it immediately and assess Git history exposure; removing it from a later commit is not sufficient.

Design controls and planned tests: [threat model](docs/data/SECURITY.md), [access controls](docs/data/ACCESS.md), [environment and secrets](docs/dev/ENVIRONMENT.md), [release gates](docs/dev/READINESS.md). These are not a completed security audit. Production access, paid services, external delivery and live payment remain separately gated.
