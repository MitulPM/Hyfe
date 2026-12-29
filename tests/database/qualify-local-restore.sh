#!/usr/bin/env bash
# Only run after the disposable GitHub Actions local-stack journey. The
# archive stays in runner temp and the recovery database is never served.
set -euo pipefail
[[ "${CI:-}" == true && "${VITE_SUPABASE_URL:-}" == http://127.0.0.1:54321 ]]
[[ -f supabase/config.toml && ! -f supabase/.temp/project-ref ]]
mapfile -t containers < <(docker ps --filter name=supabase_db_ --format '{{.Names}}')
[[ "${#containers[@]}" == 1 && "${containers[0]}" =~ ^supabase_db_[a-zA-Z0-9_-]+$ ]]
container="${containers[0]}"
docker port "$container" 5432/tcp | grep -Eq ':54322$'
target="hyfe_restore_${GITHUB_RUN_ID:?}_${GITHUB_RUN_ATTEMPT:?}"
[[ "$target" =~ ^hyfe_restore_[0-9]+_[0-9]+$ ]]
tmp="$(mktemp -d "${RUNNER_TEMP:?}/hyfe-recovery.XXXXXX")"
chmod 700 "$tmp"
role=""
for candidate in supabase_admin postgres; do
  if [[ "$(docker exec "$container" psql -X -U "$candidate" -d postgres -Atq -c "SELECT rolsuper FROM pg_roles WHERE rolname=current_user" 2>/dev/null || true)" == t ]]; then role="$candidate"; break; fi
done
[[ -n "$role" ]] || { echo "No local restore administrator available"; exit 1; }
sql() { docker exec -i "$container" psql -X -U "$role" -d "$1" -v ON_ERROR_STOP=1 -Atq; }
cleanup() {
  # Unique, validated sibling name only; never drops the source database.
  printf 'DROP DATABASE IF EXISTS "%s" WITH (FORCE);\n' "$target" | sql postgres >/dev/null 2>&1 || true
  docker exec "$container" rm -f "/tmp/${target}.list" >/dev/null 2>&1 || true
  rm -rf "$tmp"
}
trap cleanup EXIT
# Backup real application/auth records plus the private functions and policies.
# No production database URL, auth token, archive or source content is printed.
docker exec "$container" pg_dump -U "$role" -d postgres --format=custom --schema=public --schema=auth --schema=hyfe_private --no-comments > "$tmp/app.dump"
[[ -s "$tmp/app.dump" ]]
source_owner="$(sql postgres <<'SQL'
SELECT pg_get_userbyid(datdba) FROM pg_database WHERE datname=current_database();
SQL
)"
[[ "$source_owner" =~ ^[a-zA-Z0-9_]+$ ]]
printf 'CREATE DATABASE "%s" OWNER "%s" TEMPLATE template0;\n' "$target" "$source_owner" | sql postgres
# Local Supabase already installs these extensions. Reproduce their exact source
# namespace, then restore app objects, original owners and original ACLs.
printf 'CREATE SCHEMA IF NOT EXISTS extensions;\n' | sql "$target"
sql postgres <<'SQL' > "$tmp/extensions.sql"
SELECT format('CREATE EXTENSION IF NOT EXISTS %I WITH SCHEMA %I;',e.extname,n.nspname)
FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace
WHERE e.extname IN ('uuid-ossp','pgcrypto') AND n.nspname IN ('public','extensions')
ORDER BY e.extname;
SQL
sql "$target" < "$tmp/extensions.sql"
# Avoid trying to recreate PostgreSQL's already existing public schema or an
# extension preinstalled above. Keep all application ACL/RLS and row entries.
docker exec -i "$container" pg_restore --list < "$tmp/app.dump" > "$tmp/toc"
awk '/^[0-9]+; [0-9]+ [0-9]+ SCHEMA - public / {next} /^[0-9]+; [0-9]+ [0-9]+ EXTENSION - (uuid-ossp|pgcrypto)$/ {next} {print}' "$tmp/toc" > "$tmp/restore.list"
# pg_restore reads a list on the container; cleanup is local even on failure.
docker cp "$tmp/restore.list" "$container:/tmp/${target}.list"
docker exec -i "$container" pg_restore -U "$role" -d "$target" --exit-on-error --use-list="/tmp/${target}.list" < "$tmp/app.dump"
docker exec "$container" rm -f "/tmp/${target}.list"
# Deterministic exact table fingerprint, independent of insertion order. Only
# counts/digests are compared in private temporary files, never row contents.
fingerprint() {
  sql "$1" <<'SQL'
SELECT format('SELECT %L,count(*),encode(sha256(convert_to(coalesce(string_agg(to_jsonb(t)::text,E''\\n'' ORDER BY to_jsonb(t)::text),''''),''UTF8'')),''hex'') FROM %I.%I t;',
 schemaname||'.'||tablename,schemaname,tablename)
FROM pg_tables WHERE schemaname='public' OR (schemaname='auth' AND tablename='users') ORDER BY schemaname,tablename
\gexec
SQL
}
fingerprint postgres > "$tmp/source"
fingerprint "$target" > "$tmp/restored"
cmp -s "$tmp/source" "$tmp/restored" || { echo "Application table fingerprint mismatch"; exit 1; }
policies() {
 sql "$1" <<'SQL'
SELECT to_jsonb(p)::text FROM pg_policies p WHERE schemaname IN ('public','hyfe_private','auth') ORDER BY schemaname,tablename,policyname;
SQL
}
policies postgres > "$tmp/source-policies"
policies "$target" > "$tmp/restored-policies"
cmp -s "$tmp/source-policies" "$tmp/restored-policies" || { echo "Restored RLS policy fingerprint mismatch"; exit 1; }
# Match content plus ACLs/policies. No owner/service credential is involved in
# the actual authorization witness once the transaction switches role.
sql "$target" <<'SQL'
BEGIN;
DO $$ BEGIN PERFORM set_config('request.jwt.claim.sub',(SELECT id::text FROM public.profiles WHERE display_name LIKE 'QA Alpha %' LIMIT 1),true); END $$;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.judge_assessments) THEN RAISE EXCEPTION 'participant can see private scores after restoration'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.registrations WHERE user_id=auth.uid()) THEN RAISE EXCEPTION 'own registration missing after restoration'; END IF;
END $$;
ROLLBACK;
BEGIN;
SET LOCAL ROLE anon;
DO $$ BEGIN
 IF (SELECT count(id) FROM public.judged_result_publications)<2 THEN RAISE EXCEPTION 'public immutable versions missing after restoration'; END IF;
 IF EXISTS(SELECT 1 FROM public.events WHERE cancelled_at IS NOT NULL OR published_at IS NULL) THEN RAISE EXCEPTION 'private event visible after restoration'; END IF;
END $$;
ROLLBACK;
SQL
echo "STAGE_A_RESTORE: $(wc -l < "$tmp/source") application tables and auth users matched exactly; restored participant and anonymous RLS verified; disposable archive removed"
