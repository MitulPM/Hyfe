# Hyfe incremental hosted promotion
The owner requested visible increment-by-increment live deployment. Keep one draft integration branch, push each coherent change and promote when the hosted database and Worker build are mutually compatible. Do not simply merge a frontend that depends on absent database objects.

## Preflight before first database-backed promotion
1. Confirm project reference `vgxzkwrfoclwsybegkma`, public Worker and exact current main commit. Authenticate to the owner's Supabase Dashboard; no production keys in chat/Git.
2. Run [HOSTED_SCHEMA_PREFLIGHT.sql](HOSTED_SCHEMA_PREFLIGHT.sql) in the SQL editor. It is read-only and emits catalog metadata only. If the migration history table exists, inspect its applied versions. Earlier SQL Editor applications may not have populated automated migration history: fingerprint actual functions, grants, RLS and constraints rather than assuming versions.
3. Identify the lowest complete compatible current state and determine a forward-only migration range. Never replay historical bootstrap SQL blindly; migration 018 onward assumes prerequisites. Review each destructive or permission-tightening statement against actual persisted rows. Preserve all historical data.
4. Take a controlled pre-change encrypted logical backup with a corresponding isolated restore verification. Existing CI proves recovery of disposable application, private-function and Auth schema data and policies, not the hosted database. Do not upload the hosted dump or credentials to GitHub, share them in chat, or use a public CI runner for secrets. On a limited free plan do not assume managed downloadable backups exist.
5. After the hosted inventory and backup are reviewed, apply the exact forward range in order; verify relevant schema and restricted roles. Preserve existing projects and people. Rollback means restore/recover the schema/data and Worker compatibly, not stripping columns or silently deleting data.
6. Merge the reviewed candidate only after migrations are present and current main protections pass; Cloudflare's connected Git deployment must use production publishable key only. Confirm actual deployed commit, public landing/discovery, distinct role OAuth, authorized disposable hosted event checks where explicitly allowed, and observe errors.
7. If there is an incident, the audited operator incident control can pause new event publication without cancelling existing events. Verify the existing version remains usable; stop and investigate if identity, privacy or data integrity are affected.

## Holds
- If hosted dashboard access or backup is unavailable, do not promote DB-dependent frontend changes. Continue pushing isolated-verified increments to PR #3.
- Production migration is not implied by a green isolated build. Hosted OAuth, owner support/incident contact, validated privacy/terms, and a real independently agreed pilot remain gates.
- Recruitment and sponsorship requests, payments, private candidate discovery and live pilot activation remain held behind Stage A acceptance.

## Reusable guarded forward rehearsal (unchanged tables/data)
For a single next numbered migration that does not add/drop tables or intentionally backfill application records, use the reviewed encrypted catalog/application snapshot and pass the decrypted JSON through stdin:

```sh
# Run from repository root. The backup and output directory must be private,
# outside the source checkout. Do not write plaintext backup JSON.
gpg --batch --decrypt /private/approved-snapshot.pgp |
  HYFE_FORWARD_MIGRATION=037 HYFE_REHEARSAL_OUTPUT_DIR=/private/rehearsal \
  node tests/database/qualify-hosted-nonchanging-increment.mjs
```

The rehearsal restores only the explicitly reviewed early-workspace scope (profiles, privacy, adult consent and publication controls); if business rows are present, it stops rather than guessing restore order. It compares exact hosted column catalogs, every application table's row fingerprint and Auth IDs, applies the exact guarded transaction in a disposable database, and checks the same RLS inventory. No hosted Auth passwords or tokens are copied. Review migration-specific privileges separately (037 includes anonymous denial/authenticated RPC authority checks). Do not apply the output unless the exact commit has passed combined qualification and the guarded transaction succeeds against the current hosted snapshot.
