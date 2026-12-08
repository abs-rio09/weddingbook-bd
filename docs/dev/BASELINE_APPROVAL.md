# Planning baseline approval — 2026-12-08

## Owner authorization
The project owner explicitly approved the reviewed planning baseline and local-demo defaults in the ChatGPT project on 2026-12-08:

> Approve the reviewed WeddingBook BD planning baseline and proposed local-demo defaults. Review and integrate the planning pull requests in dependency order, record the approved commit, and prepare the authorized Batch 06 Codex implementation handoff. No paid services, live payments or deployment.

This is approval for the planning design and preparation of the Batch 06 local-only implementation handoff. The owner may launch that authorized batch in Codex; no Codex execution has occurred here. It is not authorization for Batch 07/08, paid or hosted services, real sandbox credentials, external email, live payments, or deployment. Any material amendment requires owner review.

## Immutable baseline and integration
- Reviewed Batch 05 head: `8e3b9fc14470b2b145f882120609abe6f17beef1`.
- Integrated design baseline on main: `4f85f958f81e869b89f6ffc79c3070a544fc7724`.
- Identical Git tree at reviewed head and integrated baseline: `7859cdfe3927e80019cecd0cb370e1d98272fce3`.
- Approval record is a subsequent docs-only change; start Codex from main containing this record, verify the approved baseline is its ancestor, and record the actual starting SHA. Inspect subsequent documentation-only changes, including consolidation, and confirm approved design ancestry before proceeding.

| PR | Scope | Main merge commit |
|---|---|---|
| [#1](https://github.com/abs-rio09/weddingbook-bd/pull/1) | Requirements/system design | `702b7590de8d672984d9dee3b1a788f560c00cd2` |
| [#2](https://github.com/abs-rio09/weddingbook-bd/pull/2) | Database/API/security | `4a23bdd0c9e56e93bd277e646034618ebda72b84` |
| [#3](https://github.com/abs-rio09/weddingbook-bd/pull/3) | UI/UX | `085bad4fe06acf640c4f2d208543c45045d8524f` |
| [#4](https://github.com/abs-rio09/weddingbook-bd/pull/4) | Automation/readiness | `4f85f958f81e869b89f6ffc79c3070a544fc7724` |

All four merged in order using merge commits, retargeting each dependent PR to main after its parent merged. Each merge tree matched the respective reviewed head; no branch deletion or force push. Final reviewed design tree contains 79 files. File-path changes matched PR file lists, no deletions, no app scaffold/active workflows or non-planning paths. Credential fields in the environment template were blank; local fake payment, capture mail and zero external delivery budget preserved. These are structural/source checks, not a comprehensive secret scan, full OpenAPI validator, or implementation test.

## Approved local defaults
Single-company roster; standalone named-worker service/date, optional customer account, 30 fictional profiles, Dhaka/Chattogram same-city pilot, BDT/Asia-Dhaka, one event per worker/date, 15-minute hold, 30% illustrative advance, remaining 70% outstanding; no inventory/rental/team cart. Email OTP with local capture, no hidden guest auth account. Individual staff accounts; trusted admin with MFA, one sufficient and no hard cap. Proposed brand/copy and Next.js 16, Node.js 24 LTS, compatible React/Tailwind/TypeScript/Supabase architecture accepted for local demo; exact versions still to verify. API v0.4, 75 operation design, 27 table design and security invariants accepted as implementation baseline, not proof of runtime behavior.

## Next gate
Read [Batch 06 handoff](BATCH_06_HANDOFF.md) and [readiness](READINESS.md). Verify local runner, registry access, Node/npm, Docker/Supabase, GitHub access, and exact supported dependencies before bootstrap. Tests and application code are still pending. No production policy, payment provider, branding assets, compensation or hosted-cost approval is implied.
