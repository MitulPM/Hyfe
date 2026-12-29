# Deploy Hyfe

Hyfe's public beta is hosted on Cloudflare Workers with Supabase as its database and authentication provider.

## Cloudflare build configuration

- Worker: `hyfe`
- Repository: `MitulPM/Hyfe`
- Production branch: `main`
- Root directory: repository root
- Build command: `pnpm run build`
- Deploy command: `pnpm exec wrangler deploy`
- Public address: https://hyfe.mitul-kumar.workers.dev

Set the following **build-time** variables in Worker Settings → Builds. Vite needs them when compiling the application; runtime-only environment variables do not supply these values.

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Project's Supabase URL |
| `VITE_SUPABASE_ANON_KEY` | Project's publishable key |
| `PNPM_VERSION` | `11.25.0` (locally qualified version) |

Use a publishable key only. Never expose a service-role key, database password, OAuth client secret or Cloudflare API token to Vite, client bundles or the repository.

## Supabase authentication

Set the Site URL to the public address above and allow the exact redirect URL `https://hyfe.mitul-kumar.workers.dev/auth/callback` in Authentication → URL Configuration. Keep Google OAuth configured in Supabase. Review Row Level Security before adding real participant data. Do not apply the repository's historical SQL migrations to an existing database without reviewing migration history and schema.

## Verify each deployment

1. Confirm the Cloudflare build succeeded for the intended Git commit.
2. Open the home page and `/events`; the event list should load or show a meaningful empty state.
3. Sign in with an authorized test account, verify the profile, and reload `/app/me`.
4. Verify unauthorized users cannot reach private records and that only approved roles can perform privileged actions.

Build success alone does not establish authenticated workflow acceptance. If a new deployment breaks the public app, use the Worker deployment history to roll back to the last known-good version and investigate before retrying.

Reference: [Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/).

## Workspace database upgrades

For the existing hosted database, review and apply these forward-only SQL files in order using the Supabase SQL editor: `016_nonrecursive_workspace_policies.sql`, then `017_atomic_participant_workflows.sql`. Each runs transactionally. Do not re-run the historical foundation migrations on the live database. These upgrades introduce caller-scoped database functions and restricted writes; they do not grant roles or create participant, event or team records.

Verify the hosted app with separate approved organizer and participant accounts before accepting the workflows. The disposable PGlite regression at `tests/database/participant-workflows.mjs` exercises the two exact forward migration files against a normalized historical test schema. It is not a proof of historical migration replay or live cross-account acceptance.

## Stage A candidate promotion (not yet authorized or executed)

The original master blueprint remains the release contract. The expanded planning
ledger is an implementation and qualification aid, not a replacement product
specification. Keep the hackathon loop authoritative; recruitment and sponsorship
remain approval- and consent-scoped extensions after the organizer/participant pilot.

- Freeze the exact draft PR candidate and record its commit, migration inventory,
  successful isolated Auth/Browser job, unit results, and build artifact.
- Before touching the hosted database, obtain owner authorization and inventory
  its actual migration history and schema. Compare the existing tables, functions,
  constraints, RLS policies and grants against the intended forward changes.
  Do not assume a disposable clean replay is a hosted upgrade rehearsal.
- Capture a private encrypted backup with an owner-controlled restore path;
  rehearse restoration on an isolated database before declaring recovery.
  Do not put connection material, backups or real user information in Git or CI.
- Qualify the exact forward migration set, including existing-data compatibility,
  OAuth redirect/PKCE and four identity entry paths, against a disposable/staging
  environment. Do not create another hosted project without authorization.
- Obtain separate approval before a real operator grant, hosted schema change,
  merge/deploy or actual event pilot. Verify public and authenticated routes,
  mobile interaction, scoped reads, stale/replay denial and no new data leakage.
- If an application rollout is unhealthy, roll back the Worker to the confirmed
  compatible deployment. Database rollback is not synonymous with Worker rollback:
  keep forward data, use approved compatible repair or tested recovery, and
  never downgrade by deleting user records. Pause new writes if integrity is at risk.
- Do not enable Stage B on the basis of synthetic users. Pilot acceptance includes
  legitimate organizer-owned event outcomes, consent boundaries and accountable
  support ownership. Actual event adoption and recruiting demand remain separate
  from local browser checks.
