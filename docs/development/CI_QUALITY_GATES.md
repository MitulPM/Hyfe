# CI quality and security gates

The development candidate retains the existing checks and adds small, independent
controls rather than repeating an entire build or connecting another hosted
scanner.

| Gate | Coverage and scope |
| --- | --- |
| CI | Frozen pnpm install, type generation/typecheck, lint, unit tests, exact disposable migration/identity checks, schema parity, single production build and Wrangler dry-run. The pnpm store cache is keyed to OS/architecture, Node and pnpm versions, lockfile and workspace policy. No app output, credentials or secrets are cached. |
| Repository security | Lockfile audit for high/critical findings across runtime and development packages, using pnpm 11.25.0; actionlint v1.7.11 with a pinned SHA-256 checksummed binary verifies workflow syntax, expressions and action references (and runner-available shell analysis). Jobs use read-only repository access, no credential persistence, bounded timeouts and no deployment. They run for main pushes, PRs and manual dispatch. |
| Landing/workspace browser | Existing cross-browser workflows, accessible interactions, route journeys and artifacts retained. |
| Stage A isolated | Actual disposable Supabase/PostgREST identity, role and browser workflows. No live database test writes. |
| Live Lighthouse | Existing deployment identity/asset consistency checks and desktop/mobile observations. Lighthouse remains the deployed performance gate. A maintained bundle-budget tool is being qualified separately. |

## Measured build baseline

On development revision `67968a3bffdacaf7c76c91f349f81161ae867a31`, the local
production build contained 104 JavaScript files (310,446 gzip bytes total) and
five CSS files (58,745 gzip bytes total). The largest individual JS resource
was 56,698 gzip bytes and the largest CSS resource was 28,565 gzip bytes.
Proposed initial per-resource limits of 90 KiB JS and 45 KiB CSS are being
qualified against an established bundle-budget package. Aggregate lazy-route
asset bytes are not treated as bytes loaded on one page.
This is not evidence of live interaction performance, LCP or Lighthouse 100.

The isolated local frozen install (warm content-addressable store) took 14.9
seconds, reused all 309 packages and downloaded none. `pnpm audit --audit-level high`
reported no known vulnerabilities. Hosted cache hit rates, queue time and check duration remain to be measured
after deployment of these workflows.

## Reproduce

```sh
pnpm install --frozen-lockfile
pnpm audit --audit-level high
pnpm run build
actionlint -color
```

## Research-backed decisions and follow-ups

- [GitHub secure-use reference](https://docs.github.com/en/actions/reference/security/secure-use):
  least privilege; full commit-SHA action pins; no privileged untrusted fork
  trigger. Newly introduced actions are pinned; the other existing workflows
  should migrate their pins in a separate reviewed pass.
- [GitHub dependency caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching):
  cache dependency data, never credentials, and still run frozen installation.
- [pnpm 11 audit](https://pnpm.io/11.x/cli/audit) and
  [OWASP CI/CD security](https://cheatsheetseries.owasp.org/cheatsheets/CI_CD_Security_Cheat_Sheet.html):
  scan actual resolved components with a fail-closed severity threshold. This
  audit uses the public registry advisory endpoint and does not upload source.
- [Actionlint releases](https://github.com/rhysd/actionlint/releases/tag/v1.7.11):
  reviewed fixed version plus official release checksum.
- [GitHub dependency review](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/manage-your-dependency-security/configure-dependency-review-action):
  review introduced vulnerabilities/licenses in PRs after confirming the
  repository's dependency graph is enabled and choosing a license policy. The
  current whole-lockfile audit does not depend on that repository setting.
- [GitHub CodeQL advanced setup](https://docs.github.com/en/code-security/how-tos/find-and-fix-code-vulnerabilities/configure-code-scanning/configuring-advanced-setup-for-code-scanning):
  public repositories qualify, but verify whether default setup is already
  enabled before introducing advanced configuration. Do not add duplicate
  scanning blindly; source-scanning evidence and secret-scanning settings still
  require verification.
- [Supabase database testing](https://supabase.com/docs/guides/local-development/testing/overview):
  retain exact disposable migrations, RLS policy and data-integrity checks.
  Introduce additional pgTAP assertions only for untested invariants, rather
  than booting a second database to duplicate existing tests.
- [OWASP software supply-chain failures](https://top10.owasp.org/2025/A03_2025-Software_Supply_Chain_Failures/):
  prioritize component inventory and known vulnerabilities before larger
  scanning infrastructure. Findings are not proof of security completeness.

Branch protection, release behavior, hosted database authorization and live
deployment configuration are unchanged. Faults should be fixed rather than
bypassing checks; investigate registry outages and report them distinctly.
