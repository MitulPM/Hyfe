// Disposable PostgreSQL/WASM policy graph regression. No hosted database access.
// The five narrowly scoped substitutions below normalize invalid historical
// DDL for the fixture only; this is not a claim that the original migrations
// replay unchanged. The management migration under test is byte-for-byte.
// Run from repository root:
//   TMP=$(mktemp -d)
//   npm install --prefix "$TMP" --no-audit --no-fund @electric-sql/pglite@0.6.4
//   cp tests/database/workspace-policies.mjs "$TMP/"
//   node "$TMP/workspace-policies.mjs" "$PWD/supabase/migrations"
import {PGlite} from '@electric-sql/pglite';import fs from 'node:fs';import assert from 'node:assert/strict';
const db=new PGlite();const dir=process.argv[2]; if(!dir)throw Error('Pass migration directory');
await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY); CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; GRANT USAGE ON SCHEMA auth TO authenticated,anon;`);
for(const f of fs.readdirSync(dir).sort().filter(x=>x.endsWith('.sql') && x < '016')){let s=fs.readFileSync(dir+'/'+f,'utf8').replace('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";','').replaceAll('uuid_generate_v4()','gen_random_uuid()');if(f==='003_events.sql')s=s.replace(",\n    UNIQUE (event_id, user_id, status) WHERE status = 'registered'\n);","\n);\nCREATE UNIQUE INDEX uq_registrations_active ON public.registrations(event_id,user_id) WHERE status='registered';");if(f==='007_submissions.sql')s=s.replace(",\n    UNIQUE (conversation_id, user_id) WHERE left_at IS NULL\n);","\n);\nCREATE UNIQUE INDEX uq_conversation_participants_active ON public.conversation_participants(conversation_id,user_id) WHERE left_at IS NULL;");if(f==='005_teams.sql')s=s.replace('v_event REGISTRATION_STATUS RECORD','v_event RECORD');if(f==='012_recruiter_rls.sql')s=s.replace(/CREATE POLICY recruiter_profiles_organizer_read ON public\.recruiter_profiles[\s\S]*?;\n/, '');if(f==='014_sponsorship_rls.sql')s=s.replace(/CREATE POLICY sponsor_roi_owner_write ON public\.sponsor_roi[\s\S]*?;\n/,'');try{await db.exec(s)}catch(e){throw Error('Fixture migration failed '+f+': '+e.message);}}
await db.exec(`GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO authenticated,anon; SET request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';`);
const tables=(await db.query("select tablename from pg_tables where schemaname='public' order by tablename")).rows.map(r=>r.tablename);
await db.exec(fs.readFileSync(dir+'/016_nonrecursive_workspace_policies.sql','utf8'));await db.exec('SET ROLE authenticated');for(const t of tables){try{await db.query('SELECT count(*) FROM public.'+t);console.log(t,'OK')}catch(e){throw Error(t+' read failed: '+e.code+' '+e.message)}}
await db.exec('RESET ROLE');
const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
for(let n=1;n<=5;n++)await db.exec(`INSERT INTO auth.users(id) VALUES ('${uid(n)}'); INSERT INTO public.profiles(id,display_name) VALUES ('${uid(n)}','Demo ${n}');`);
await db.exec(`INSERT INTO public.role_grants(user_id,role) VALUES ('${uid(1)}','organizer'); INSERT INTO public.events(id,owner_id,slug,title,published_at) VALUES ('${uid(10)}','${uid(1)}','test','Test',now()),('${uid(11)}','${uid(1)}','draft','Draft',NULL); INSERT INTO public.teams(id,event_id,name,created_by) VALUES ('${uid(20)}','${uid(10)}','Team A','${uid(2)}'); INSERT INTO public.team_members(team_id,event_id,user_id) VALUES ('${uid(20)}','${uid(10)}','${uid(2)}'); INSERT INTO public.conversations(id,event_id,type) VALUES ('${uid(30)}','${uid(10)}','direct'); INSERT INTO public.conversation_participants(conversation_id,user_id) VALUES ('${uid(30)}','${uid(2)}'),('${uid(30)}','${uid(3)}');`);
async function actor(n,role='authenticated'){await db.exec('RESET ROLE'); await db.exec(`SET request.jwt.claim.sub='${uid(n)}'; SET ROLE ${role};`);}
async function count(t){return Number((await db.query(`select count(*) n from public.${t}`)).rows[0].n)}
await actor(2);assert.equal(await count('teams'),1);assert.equal(await count('team_members'),1);assert.equal(await count('conversation_participants'),2);assert.equal(await count('conversations'),1);await assert.rejects(()=>db.exec(`INSERT INTO public.events(owner_id,slug,title) VALUES ('${uid(2)}','no','Not approved')`),/row-level security/);console.log('Member sees own team/conversation; participant event creation denied');
await actor(4);assert.equal(await count('teams'),0);assert.equal(await count('team_members'),0);assert.equal(await count('conversation_participants'),0);assert.equal(await count('conversations'),0);await assert.rejects(()=>db.exec(`INSERT INTO public.conversation_participants(conversation_id,user_id) VALUES ('${uid(30)}','${uid(4)}')`),/row-level security/);console.log('Outsider denied team and conversation access and self-join');
await actor(1);assert.equal(await count('team_members'),1);await db.exec(`INSERT INTO public.events(owner_id,slug,title) VALUES ('${uid(1)}','yes','Approved')`);console.log('Approved organizer retains event creation and roster reads');
await actor(5,'anon');assert.equal(await count('events'),1);assert.equal(await count('teams'),0);console.log('Anonymous sees only published event, not team');
await db.close();
