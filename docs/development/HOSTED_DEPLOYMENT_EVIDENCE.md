# First hosted Stage A promotion — 2026-12-29
**Verified live increment, not acceptance of the hosted E2E pilot.**

- Source tested: `c2e5cfa`; all four CI workflows passed (including [isolated Auth, database recovery and incident controls](https://github.com/MitulPM/Hyfe/actions/runs/52474582697)).
- Main merge: [5ecb9a3](https://github.com/MitulPM/Hyfe/commit/5ecb9a3973045ad1b037ee91550e87b0621552ed), same tree as the tested source. [PR #3](https://github.com/MitulPM/Hyfe/pull/3) merged.
- Hosted migration: `20261229074704_hyfe_stage_a_015_034_c2e5cfa` (one guarded atomic promotion of exact source migrations 015–034). Existing database matched the historical 001–014 catalog plus manual 015 role-policy correction.
- Before promotion: encrypted logical snapshot of all existing application-table rows and schema catalog, functions, constraints and policies. Local decryption checksum verified. Recreated original public schema and exact application rows in a disposable database using Auth-ID placeholders, then applied all 20 forward changes atomically. Existing application rows stayed exact. This was an application recovery witness; it did not export real Auth passwords or tokens. The earlier native isolated PostgreSQL recovery included synthetic Auth data.
- During promotion: locked existing public tables for the transaction and checked pre/post exact record fingerprints, existing table counts and Auth identity IDs. All invariants passed. No privilege granted or adult consent invented. All 53 public tables now have RLS enabled.
- Actual Worker smoke: [support](https://hyfe.mitul-kumar.workers.dev/support) displayed the new support flow, [discovery](https://hyfe.mitul-kumar.workers.dev/events) returned an honest empty state, and [organizer](https://hyfe.mitul-kumar.workers.dev/login/organizer) and [recruiter](https://hyfe.mitul-kumar.workers.dev/login/recruiter) displayed distinct role entries. Verified after Cloudflare rollout.
- Data protection: no hosted test events or accounts created; no Auth data changed. No production credential or backup included in this repository.

## Remaining gates
- Owner must personally complete actual OAuth and truthful eligibility confirmation. Initial operator grant requires explicit owner approval for that account. Do not infer grants or fabricate consent.
- Hosted isolated multi-account proof, named support/incident owner, reviewed privacy/terms, backup scope for future Auth/Storage recovery and actual event pilot remain open.
- Supabase advisor warnings remain: deactivated legacy routines with mutable search paths, intentional authenticated-only definer RPCs, platform `rls_auto_enable` event trigger, leaked-password protection. Reviewed legacy RPCs were not executable by anonymous or ordinary authenticated roles; do not claim zero warnings. See [search-path warning](https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable), [authenticated definer warning](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable), and [password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).
- Recruitment/sponsorship substantive workflows remain gated on Stage A actual pilot. This release is a beta increment, not an announcement of production readiness.

For subsequent promotions, follow [HOSTED_PROMOTION.md](HOSTED_PROMOTION.md), inventory current schema and compare migration history: the above bundled migration represents numbered 015–034, which must not be replayed on the hosted database.

## Stage A safety and recovery promotion (same day)
- PR #4 merged at `9e697b1` (exact tested tree of `60bcf15`). [Combined local-stack proof](https://github.com/MitulPM/Hyfe/actions/runs/52479220068): 25.4s eight-account browser journey, private report, independent explicit restriction/appeal/restore, last-member archive; native restore matched 57 application/Auth-user tables. All four checks green, no real test records.
- Hosted migration 035 applied after encrypted application/catalog snapshot and exact 53-table restored forward replay. Locked pre/post fingerprints and Auth IDs unchanged; readback 56/56 RLS tables, zero restrictions, grants or reports, original consent and identities preserved. All 14 mutable-search-path project routines now have set paths. Platform-managed routines and legitimate authenticated-only RPC warnings are not claimed eliminated.
- Owner explicitly deferred operator access. Do not grant it automatically. Cloudflare production-ready job verified deployment of the exact merge commit; public Support remained healthy; new signed-in moderation contract verified in real isolated browser, not an actual staffed hosted incident.

## Discovery and inbox promotion
- PR #5 merged at `b296dae`, candidate `63441af`. [Combined real local Auth/browser](https://github.com/MitulPM/Hyfe/actions/runs/52480940485) passed in 27.1s: actual recipient notification acknowledgment, mixed-owner denial, immutable replay, pagination and compound search of disposable 22-event catalogue. 125 unit tests and all four CI checks green; recovery matched 57 tables.
- Hosted migration 036 applied only after exact restored 56-table snapshot, guarded pre/post data and Auth ID fingerprints, and authority check. Readback confirms no new data/grants/restrictions, 56 RLS tables, direct client notification timestamp writes denied, authenticated scoped RPC permitted and anonymous invocation denied.
- Actual prior deployment Lighthouse: [post-merge audit](https://github.com/MitulPM/Hyfe/actions/runs/52479788976) six desktop runs 100 across all categories, six mobile runs performance 85–100, accessibility/best practices/SEO 100. The first mobile landing run had 593 ms total blocking time and zero in repeat; do not claim consistent 100 performance.

## Cockpit and search regression
- PR #6 deployed `e3d94c0` after [all combined checks](https://github.com/MitulPM/Hyfe/actions/runs/52481817948): 25.3s real eight-account workflow, three submitted projects, ranks 1/1/3, one revoked judge denied and prior three assessments retained, only eligible sources published, native restored fingerprints matched 57 tables.
- Owner reported duplicate search controls; direct live reproduction showed two forms persisted after results. PR #7 deployed `a5748d9`; [combined gate](https://github.com/MitulPM/Hyfe/actions/runs/52484418255) passed 30.1s, exact query URL and records, delayed signed-in/anonymous navigation, max one form and clear/pagination. Actual public Chrome interaction Online + Upcoming returned one form and one result section with correct filters. No extra database migration.

## Organizer operations promotion
- PR #8 deployed at `55a2eba` after [all final checks](https://github.com/MitulPM/Hyfe/actions/runs/52486502957): 130 unit tests and 39.2s actual eight-account workflow. Owner-only summary and roster paging, exact team/project navigation, unrelated approved organizer and participant denial, single discovery form regression, and 57-table native restore all passed.
- Hosted migration 037 exact guarded replay matched all 56 existing application tables and Auth identity IDs. Production readback: 56 RLS-enabled tables, no events or grants created, original owner consent unchanged. Anonymous projection execution denied; authenticated RPCs retain actual owner checks. No hosted operator permission was granted.

039 adds scoped invitation focus, cancellation receipts and restricted cancelled-event history. This is a schema-only forward migration, with no retrospective fabricated notifications. Preserve both the previous 038 and 039 exact migration inputs and perform guarded pre/post snapshot comparisons before promotion.

040 is a forward-only schema candidate: indexed conversation pagination, scoped summaries, monotonic read-state updates, no data migration. Qualify the exact preceding hosted migrations and retain all old messages and read markers.

PR #9 merged `2973afc`, 038/039 independently restored and promoted. PR #10 merged `f1bf653`, 040 independently restored and promoted; both preserved 56 application table fingerprints and Auth identity inventory, and each verified anonymous denial for new scoped RPCs.
