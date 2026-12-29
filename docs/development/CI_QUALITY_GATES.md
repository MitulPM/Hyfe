# CI quality and security gates

The development candidate retains existing qualification and adds battle-tested,
local tools rather than repeating builds or connecting another hosted scanner.

| Gate | Coverage and scope |
| --- | --- |
| CI | Frozen pnpm install, type generation/typecheck, lint, Oxlint correctness rules, unit tests, disposable migration/identity checks, schema parity, one production build, Size Limit file budgets and Wrangler dry-run. Exact OS/architecture/runtime/lockfile dependency-store cache; no credentials or built outputs cached. |
| Repository security | Independent pnpm advisory audit (high/critical threshold, all dependencies), Gitleaks full reachable Git commit history and current tracked tree, actionlint and zizmor workflow integrity/security checks. All run on PRs, main pushes and manual dispatch. No cloud scanner, no token persistence, no hosted database writes. |
| Landing/workspace browser | Existing cross-browser workflow, axe-core, interactions, route journeys and artifacts retained. |
| Stage A isolated | Existing disposable Supabase/PostgREST identity, role and browser workflows. No live database test writes. |
| Live Lighthouse | Existing exact deployment identity, asset consistency, desktop/mobile observations and interaction timing. Not replaced by deterministic Size Limit checks. |
| Dependabot | A single grouped weekly GitHub Actions update PR, with the same review/build gates; no automatic merging. |

All workflow action references are pinned to verified upstream commit SHAs,
and checkout credentials are not persisted. Workflow lint and security
analyzers are version-pinned and their binary SHA-256 values verified against
official release records. Gitleaks uses full-depth checkout, scans all ancestor
commits (including merge diffs) and separately scans the current tracked source
via Git archive. Redaction is always 100%; reports are not uploaded. Historical
findings must be investigated and credentials rotated if real, not erased or
suppressed.

## Local measured baseline

At revision `67968a3bffdacaf7c76c91f349f81161ae867a31`:

- Gitleaks 8.30.1: 123 reachable main commits, all 123 scanned, 8.21 MB in
  2.28 seconds, zero findings. Current source/build scan also found no leaks;
  scans are pattern detection, not proof that credentials never existed.
- Zizmor 1.33.1 initially reported 18 high-severity unpinned action references,
  six medium-severity persisted checkout-credential findings, and seven low
  severity ad-hoc package installation warnings. Pins and credential handling
  corrected all medium/high findings. All low findings remain visible; the
  separate medium/high gate is strict. The pinned npm tool installations are
  retained for runtime compatibility, and should migrate to locked packages
  as appropriate. No finding was suppressed or ignored by custom rules.
- Oxlint 1.100.0, applying existing `.oxlintrc.json` and scanning app/tests:
  208 warnings, zero errors. Warnings include unused items, React Router
  route-module Fast Refresh warnings and genuine candidates for render/effect
  cleanup. Keep existing rules; investigate these before tightening warning
  policy. Errors fail CI, warnings remain visible.
- Frozen install: warm content-addressable store reused all 309 packages with
  zero downloads in 14.9 seconds. Whole-lockfile advisory audit from a fresh
  directory without node_modules completed in 7.24 seconds, no known findings.
- Local production build included 104 JS files (310,446 gzip bytes combined)
  and five CSS files (58,745 gzip bytes combined). Largest JS resource 56,698
  bytes and largest CSS resource 28,565 bytes. Size Limit caps individual
  resources at 90 KiB JS and 45 KiB CSS; content-hashed independently lazy
  loaded route chunks are not treated as one download. Missing build output
  is an error. This is not live interaction performance or Lighthouse 100.

Hosted cache hit rates, queue time, and check durations remain to be measured.
Current-tree and history proof is tied to the actual scanned Git revision; it
does not establish application security, tenant isolation or production readiness.

## Reproduce

```sh
pnpm install --frozen-lockfile
pnpm audit --audit-level high
pnpm exec oxlint app tests
pnpm run build
pnpm exec size-limit
actionlint -color
zizmor --offline .github/workflows
gitleaks git --redact=100 --no-banner --log-opts="--full-history -m HEAD"
```

The last command needs full Git history, not a shallow checkout.

## Additional research and adoption decisions

- **Code quality:** [Oxlint](https://oxc.rs/docs/guide/usage/linter/cli) uses
  the repository's existing config. Knip and duplicate/cycle analysis are
  candidates after verifying framework-generated entry paths and baseline noise;
  do not install redundant lint/format tools or perform sweeping style rewrites
  during feature work. TypeScript and framework type generation already run.
- **Actions security:** [GitHub secure-use reference](https://docs.github.com/en/actions/reference/security/secure-use),
  [actionlint](https://github.com/rhysd/actionlint/releases/tag/v1.7.11),
  [zizmor practice](https://docs.zizmor.sh/usage/); keep tokens least-privilege
  and use full pins. No privileged untrusted PR trigger.
- **Security:** [Gitleaks](https://github.com/gitleaks/gitleaks), [pnpm 11 audit](https://pnpm.io/11.x/cli/audit),
  [OWASP CI/CD security](https://cheatsheetseries.owasp.org/cheatsheets/CI_CD_Security_Cheat_Sheet.html)
  and [OWASP software supply-chain failures](https://top10.owasp.org/2025/A03_2025-Software_Supply_Chain_Failures/).
  OSV-Scanner and Trivy overlap current lockfile coverage; no Dockerfile or
  container infrastructure requiring them. CodeQL public-repo support exists,
  but verify [default versus advanced
  setup](https://docs.github.com/en/code-security/how-tos/find-and-fix-code-vulnerabilities/configure-code-scanning/configuring-advanced-setup-for-code-scanning)
  before adding a duplicate source analyzer with additional permissions.
  [GitHub dependency review](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/manage-your-dependency-security/configure-dependency-review-action)
  needs a verified dependency graph and a review policy; whole-lockfile
  audit provides a real local check without that setting.
- **Dependency maintenance:** [supported Dependabot
  ecosystems](https://docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories)
  document pnpm formats only through v10; Hyfe is v11. Do not let an updater
  silently downgrade or corrupt a lockfile. GitHub Actions update support
  verified and enabled with one grouped weekly PR.
- **Testing/backend:** Vitest, Playwright, axe, isolated migration/identity and
  local real-stack browser tests already established. [Supabase database
  testing](https://supabase.com/docs/guides/local-development/testing/overview)
  supports pgTAP for additional untested RLS invariants, not duplicate stacks
  for existing assertions. OpenAPI contract tools, generated client contract
  testing, mutation/load tests and visual snapshots need meaningful existing
  contracts, deterministic fixtures or an isolated target. Do not run intrusive
  OWASP ZAP/load tests on the live site. No Storybook, Dockerfile or OpenAPI
  spec was found in this baseline.
- **Frontend/performance:** [Size Limit](https://github.com/ai/size-limit)
  with its official file plugin replaces the bespoke script with one minimal
  configuration. Existing browser and Lighthouse coverage is retained;
  additional live scanners do not automatically improve evidence. BundleWatch
  service status/metadata transport is unnecessary.
- **Documentation and AI review:** external hosted review and coverage services,
  new API credentials, paid services or broad Markdown/formatting enforcement
  are not required for this increment. No production or source data is shared
  beyond existing GitHub infrastructure. Revisit focused Markdown/links checks
  when a baseline is qualified; no invented passing check or noisy broad
  rulesets.

Branch protection, release behavior, hosted database authorization and live
deployment configuration are unchanged. Investigate registry/tool failures
separately from actual security or product defects.

### Live deployment convergence

The PR #19 Worker build succeeded but the first production check observed intermittent missing hashed assets during version propagation. A subsequent exact-commit check and independent probe both passed. Cloudflare documents this as [version skew](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/); even 100% rollouts can briefly serve related requests from different versions. The release readiness probe now allows up to 150 seconds for convergence while requiring **three consecutive identical complete manifests**, resets on every missing or incorrectly typed asset, and never runs Lighthouse on a failing manifest. The healthy path still finishes early. This is verification of sampled live requests, not a guarantee of every global edge or an older open tab. Recovery offers a deliberate reload, never an automatic retry of a form submission. Keeping previous content-hashed assets across versions is a future deployment architecture option for long-lived sessions, not falsely claimed here.
