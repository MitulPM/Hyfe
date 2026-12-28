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
