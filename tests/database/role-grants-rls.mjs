// Disposable PostgreSQL/WASM regression. Never connects to the hosted project.
// From the repository root:
//   TMP=$(mktemp -d)
//   npm install --prefix "$TMP" --no-audit --no-fund @electric-sql/pglite@0.6.4
//   cp tests/database/role-grants-rls.mjs "$TMP/"
//   node "$TMP/role-grants-rls.mjs" "$PWD/supabase/migrations/015_role_grants_nonrecursive.sql"
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const migration = process.argv[2];
if (!migration) throw new Error('Provide the migration file path');
const db = new PGlite();
await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
GRANT USAGE ON SCHEMA auth TO authenticated,anon;
CREATE TABLE public.role_grants (user_id uuid NOT NULL, role text NOT NULL, revoked_at timestamptz, PRIMARY KEY(user_id,role));
GRANT SELECT,INSERT,UPDATE,DELETE ON public.role_grants TO authenticated,anon;
INSERT INTO public.role_grants VALUES ('00000000-0000-0000-0000-000000000001','operator',NULL),('00000000-0000-0000-0000-000000000002','organizer',NULL),('00000000-0000-0000-0000-000000000003','operator',now());
ALTER TABLE public.role_grants ENABLE ROW LEVEL SECURITY;
CREATE POLICY role_grants_operator_all ON public.role_grants FOR ALL TO authenticated USING (EXISTS( SELECT 1 FROM public.role_grants rg WHERE rg.user_id=auth.uid() AND rg.role='operator' AND rg.revoked_at IS NULL));
CREATE POLICY role_grants_self_read ON public.role_grants FOR SELECT TO authenticated USING (auth.uid()=user_id);
`);
async function actor(last,role='authenticated'){await db.exec('RESET ROLE');await db.exec(`SET request.jwt.claim.sub='00000000-0000-0000-0000-00000000000${last}'; SET ROLE ${role}`);}
const count=async()=>Number((await db.query('SELECT count(*) AS n FROM public.role_grants')).rows[0].n);
await actor(2);await assert.rejects(()=>count(),/infinite recursion/);console.log('reproduced recursive policy');
await db.exec('RESET ROLE');await db.exec(fs.readFileSync(migration, 'utf8'));
await actor(2);assert.equal(await count(),1);await assert.rejects(()=>db.exec("INSERT INTO public.role_grants VALUES ('00000000-0000-0000-0000-000000000002','operator',NULL)"),/row-level security/);assert.equal(await count(),1);console.log('ordinary user sees self only and cannot self-grant');
await actor(3);assert.equal(await count(),1);await assert.rejects(()=>db.exec("INSERT INTO public.role_grants VALUES ('00000000-0000-0000-0000-000000000003','recruiter',NULL)"),/row-level security/);console.log('revoked operator denied privilege');
await actor(1);assert.equal(await count(),3);await db.exec("INSERT INTO public.role_grants VALUES ('00000000-0000-0000-0000-000000000002','sponsor',NULL)");assert.equal(await count(),4);console.log('authorized operator may grant');
await actor(2,'anon');assert.equal(await count(),0);await assert.rejects(()=>db.query('select hyfe_private.current_user_is_operator()'),/permission denied/);console.log('anonymous reads and helper denied');
await db.exec('RESET ROLE');await db.exec("UPDATE public.role_grants SET revoked_at=now() WHERE user_id='00000000-0000-0000-0000-000000000001' AND role='operator'");await actor(1);assert.equal(await count(),1);console.log('operator revocation takes effect immediately');
await db.close();
