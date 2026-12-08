# Supported stack and dependency pin plan — 2026-12-08
Supported release families verified from public official docs below; exact versions are deliberately not pinned until approved Batch 06 bootstrap. No installs, lockfile, compatibility run or vulnerability scan yet. No claims of exact latest patch. Next.js 16 replaces original 15 candidate subject to owner baseline approval.

| Layer | Candidate | Pin/verification at bootstrap |
|---|---|---|
| Node runtime | 24.x LTS (Vercel documented 24.x support) | Record latest patched 24.x in .node-version and CI; engines 24.x, Vercel only major configurable; record actual deploy runtime |
| npm | version supported with chosen Node 24 | Exact packageManager field, same CI and local, commit package-lock.json, npm ci |
| Next.js | active LTS 16.x | Latest security-patched stable 16.x, matching eslint-config-next; use exact create-next-app CLI version or manual scaffold |
| React/react-dom | compatible stable 19.x | Identical exact patches accepted by Next peer deps; check advisories and build |
| TypeScript | stable release accepted by Next/React/test peers | Exact stable compatible version; minimum Next docs 5.1 not a recommended pin |
| Tailwind | 4.x with @tailwindcss/postcss and postcss | Same compatible stable patch family; browser support check |
| shadcn/ui | React 19/Tailwind 4 compatible CLI and components | Pin CLI invocation, record registry/source revision, review copied code and license, pin peer libs |
| Supabase | supabase-js 2.x candidate, @supabase/ssr compatible release | Check Node/React/SSR compatibility, exact package pins, verify auth claims/cookies and local CLI |
| PostgreSQL | managed Supabase version, local matching | Query server_version after provisioning; confirm restricted roles, pooler, RLS, null-safe uniqueness; never assume version |
| SQL client | pg or postgres (choose pg initially) | Exact supported version, TLS and pooler tests, parameterized routines only |
| Runtime schemas | Zod + OpenAPI 3.1 compatible validator/type generator | Select exact compatible stable versions (no duplicated manual DTOs); strict unknown fields |
| Test | Vitest, @playwright/test, @axe-core/playwright, pgTAP via Supabase CLI | Check peer engines and local container; exact CLI/browsers, lockfile; no dependency if not used |
| Gateway | SSLCommerz hosted sandbox | Verify current merchant API, callback and retry semantics with authorized sandbox |
| Mail | local mail capture with app-specific OTP; hosted provider TBD | SMTP/API adapter, no paid provider selected, verify delivery and budget before external send |
| Hosting/CI | Vercel Node, GitHub Actions | Verify plan/regions/limits for DB pooler and jobs; pin action SHAs, local-only PR tests |

Pin procedure after approval: read advisories on that day (Node security release announced for Dec 9 2026; recheck before pinning), inspect registry metadata and peerDependencies/engines, select supported non-prerelease patch; use npm install --save-exact (including dev deps), lock transitive packages, record registry, Node/npm/CLI versions and any justified exceptions. npm ci fresh clone, npm ls, audit (do not blindly npm audit fix --force), lint/typecheck/unit/build and local DB/SSR smoke; fail if unsupported or high-risk exploitable issue. Review dependency licenses/asset sources; no canary, unpinned @latest, --force or --legacy-peer-deps as workaround. Renovation via separate reviewed dependency PR, not auto-merge. No cost commitment. 
Next 16 docs specify minimum Node 20.9; use supported LTS 24 rather than minimum. ESLint is separate from next build (no next lint). Vercel automatic patch rollout cannot guarantee same minor/patch as CI; log and retest on preview. Verify exact Supabase pooler connections using TLS/connection limits; fallback narrow direct connection if supported, never service-role shortcut. Durable jobs: local runner for demo; hosted runner/cron frequency, costs and auth approval before public demo. Correctness independent of expiry cleanup.

References checked:
- https://nextjs.org/support-policy (16 active LTS; 15 security support through Jan 31 2027)
- https://nextjs.org/docs/app/getting-started/installation
- https://nodejs.org/en/about/previous-releases
- https://nodejs.org/en/blog/vulnerability/december-2026-security-releases (announced release, not claimed installed)
- https://vercel.com/docs/functions/runtimes/node-js/node-js-versions
- https://tailwindcss.com/docs/installation/framework-guides/nextjs
- https://ui.shadcn.com/docs/tailwind-v4
- https://supabase.com/docs/guides/auth/server-side/nextjs
- https://supabase.com/docs/guides/local-development
- https://playwright.dev/docs/ci
- https://supabase.com/docs/guides/database/testing
