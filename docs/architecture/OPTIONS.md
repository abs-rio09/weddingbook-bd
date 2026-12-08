# Architecture options
| Option | Complexity | Consistency | Fit |
|---|---|---|---|
| Modular monolith + PostgreSQL | Low | Single transactional booking authority | Recommended MVP |
| Separate frontend/backend | Medium | Can retain single DB, extra service boundary | Consider if independent deployment needed |
| Microservices | High | Distributed coordination, messaging and failure recovery | Defer until measured load/team needs |
Choose modular monolith with module interfaces, not unrestricted shared-table writes. External gateway is inherently asynchronous, so durable attempts and reconciliation required regardless of topology. Scale stateless app, index DB, add cache for public catalog only; extract modules when measured bottlenecks justify. No claim of production scalability without tests.