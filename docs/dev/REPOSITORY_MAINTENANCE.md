# Repository maintenance and organization — 2026-12-08

## Observed state before housekeeping
Repository abs-rio09/weddingbook-bd is public, default branch main. Connector repository metadata reports admin, maintain, push, triage and pull permissions. Main was at d4fb2fdc541c269bc8a00189a2ec3a2ee14629dd, with 81 files and five merged planning/approval PRs. No open PR or issue at audit start, no releases or topics, no rulesets returned and main reported unprotected. Branch-protection detail read returned 403 (resource not accessible by integration). Workflow collection read was unavailable via the connector; no active workflow files in the audited tree. This is a repository/source audit, not a runtime or security audit.

## Organization
- Root README provides a concise starting point, role/scope description, status and roadmap. [Documentation index](../README.md) groups existing files without moving them.
- [Batch 06 tracker](https://github.com/abs-rio09/weddingbook-bd/issues/6) has eight unchecked task items; B07/08 remain gated in the existing backlog. No duplicate issues per individual task.
- PR and issue templates, contribution rules and security guidance provide consistent review structure. Existing documentation label used on planning PRs. No application code, CI activation, dependency changes or license addition.

## Branch policy
Main contains reviewed design and approved documentation. The five earlier planning branches (planning/batch-02 through batch-05 and planning/baseline-approval) are retained as historical references. No branch deletion, history rewrite or force-push. Use a focused branch and PR for changes; implementation publication and merge still require authorization. Preserve the immutable approved design commit and its ancestry. Codex starts from current main and records actual checkout SHA.

## Recommended repository settings (not applied)
| Setting | Recommendation |
|---|---|
| Main branch ruleset | Require pull request before merging; block force pushes and deletion. Review bypass behavior so the owner is not locked out. |
| Review requirement | Solo-owner workflow: do not require an impossible independent self-approval. Add reviewer requirement if another trusted reviewer joins. |
| Required status checks | Wait for real named workflows and verified successful runs; never require nonexistent jobs. |
| Security | Enable appropriate available secret/dependency scanning and private vulnerability reporting after settings review; do not claim they are active. |
| Description/topics | Suggested description: Company-managed wedding and event service booking platform for Bangladesh. Suggested topics: wedding, event-booking, nextjs, supabase, bangladesh. |
| Branch cleanup | Keep reviewed planning history now; optionally prune merged branches after owner review and confirmation no dependencies use them. |
| Releases | No application release or tag until actual acceptance evidence; no artificial release badge. |

The connected actions do not expose repository administration writes (rulesets/protection, description/topics, branch deletion). Repository metadata permissions do not override connector restrictions. Settings and historical branches were left unchanged. No other repository touched.
