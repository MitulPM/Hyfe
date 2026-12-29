// Disposable rehearsal only. No hosted connector, password, token, or actual
// user row enters this script. The exported builder can generate a private
// guarded SQL transaction from a separately authorized reviewed hash inventory.
import {PGlite} from "@electric-sql/pglite";
import {uuid_ossp} from "@electric-sql/pglite/contrib/uuid_ossp";
import fs from "node:fs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {catalogQuery,compareStructures,legacyLifecycleFixture} from "./structural-parity.mjs";
const migrations=new URL("../../supabase/migrations/",import.meta.url);
export const stageBForwardFiles=["042_stage_b_relationship_gate.sql","043_stage_b_recruitment.sql","044_stage_b_sponsorship.sql","045_stage_b_reviewed_talent_evidence.sql","046_stage_b_sponsor_deliverables.sql","048_operator_review_queue.sql"];
const added=["hyfe_relationship_controls","talent_skills","shortlists","interview_requests","interview_request_transitions","interview_outcomes","sponsorship_packages","sponsorship_interests","sponsorship_interest_transitions","sponsorship_room_messages","spend_ledger_entries","reviewed_talent_evidence","reviewed_talent_evidence_history","sponsorship_deliverables","sponsorship_deliverable_history"].sort();
const publicRpcs=["set_my_privacy","my_talent_skills","save_my_talent_skills","list_recruiter_talent","set_my_shortlist","propose_my_interview","decide_my_interview","list_my_interview_requests","block_my_interview_counterpart","list_public_sponsorship_packages","my_sponsor_opportunities","my_sponsor_opportunity","create_my_sponsorship_package","archive_my_sponsorship_package","express_my_sponsorship_interest","decide_my_sponsorship_interest","send_my_sponsorship_message","block_my_sponsorship_counterpart","my_sponsorship_interests","my_sponsorship_room","record_my_sponsorship_spend","my_organizer_sponsorship","my_sponsorship_report","my_reviewed_talent_evidence","request_my_talent_evidence","list_event_talent_evidence","decide_talent_evidence","create_my_sponsorship_deliverable","transition_my_sponsorship_deliverable","my_sponsorship_deliverables","list_workspace_access_page"].sort();
const privateRpcs=["stage_b_enabled","require_stage_b","assert_new_relationship","lock_block_pair","talent_published_projects","talent_candidate_available","sponsor_role_active","sponsor_room_actor","sponsor_room_can_contact","sponsorship_package_projection","sponsorship_interest_projection","sponsorship_spend_summary","sponsorship_spend_entries","unjudged_talent_sources","reviewed_talent_current","sponsor_deliverable_write"].sort();
const literals=names=>names.map(n=>`'${n}'`).join(",");
const hashPattern=/^[0-9a-f]{64}$/;
const tablesQuery="SELECT c.relname AS name FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' ORDER BY c.relname";
const rowHash=table=>`SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text COLLATE \"C\"),'[]'::jsonb)::text,'UTF8')),'hex') AS hash FROM public.\"${table}\" t`;
const authHashQuery="SELECT encode(sha256(convert_to(coalesce(jsonb_agg(id ORDER BY id),'[]'::jsonb)::text,'UTF8')),'hex') AS hash FROM auth.users";
// Stable exact same-engine metadata hash. Cross-version semantic equivalence is
// checked independently with the existing catalog comparator, not this hash.
const schemaHashQuery=`WITH src AS (${catalogQuery}) SELECT encode(sha256(convert_to(jsonb_build_object(
'constraints',(SELECT jsonb_agg(x ORDER BY x::text COLLATE "C") FROM jsonb_array_elements(src.catalog->'constraints') x),
'indexes',(SELECT jsonb_agg(x ORDER BY x::text COLLATE "C") FROM jsonb_array_elements(src.catalog->'indexes') x),
'policies',(SELECT jsonb_agg(x ORDER BY x::text COLLATE "C") FROM jsonb_array_elements(src.catalog->'policies') x),
'columns',(SELECT jsonb_agg(jsonb_build_array(table_name,column_name,data_type,is_nullable,column_default) ORDER BY table_name,ordinal_position) FROM information_schema.columns WHERE table_schema='public'),
'rls',(SELECT jsonb_agg(jsonb_build_array(c.relname,c.relrowsecurity,c.relforcerowsecurity) ORDER BY c.relname) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r'),
'functions',(SELECT jsonb_agg(jsonb_build_array(n.nspname,p.proname,pg_get_function_identity_arguments(p.oid),pg_get_functiondef(p.oid),has_function_privilege('anon',p.oid,'EXECUTE'),has_function_privilege('authenticated',p.oid,'EXECUTE')) ORDER BY n.nspname,p.proname,pg_get_function_identity_arguments(p.oid)) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('public','hyfe_private') AND p.prokind IN ('f','p'))
)::text,'UTF8')),'hex') AS hash FROM src`;
export const promotionHashQueries={tables:tablesQuery,tableFingerprint:rowHash,authIdentifiers:authHashQuery,schema:schemaHashQuery};
// Used locally only. Private, owner-authorized export must set the exact same
// timezone and retain only table names and these hashes, not raw records.
export async function captureStageBPromotionWitness(db){
 const names=(await db.query(tablesQuery)).rows.map(r=>r.name),tables={};
 for(const name of names){assert.match(name,/^[a-z_]+$/);tables[name]=(await db.query(rowHash(name))).rows[0].hash;}
 return {tables,authHash:(await db.query(authHashQuery)).rows[0].hash,schemaHash:(await db.query(schemaHashQuery)).rows[0].hash};
}
function dataGuard(witness){return `DO $preserve$ DECLARE item record; actual text; BEGIN
 FOR item IN SELECT * FROM (VALUES ${Object.entries(witness.tables).map(([name,hash])=>`('${name}','${hash}')`).join(",")}) AS x(name,expected) LOOP
 EXECUTE format('SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text COLLATE "C"),%L::jsonb)::text,%L)),%L) FROM public.%I t','[]','UTF8','hex',item.name) INTO actual;
 IF actual IS DISTINCT FROM item.expected THEN RAISE EXCEPTION 'Existing table fingerprint changed: %',item.name; END IF;
 END LOOP;
 SELECT q.hash INTO actual FROM (${authHashQuery}) q;
 IF actual IS DISTINCT FROM '${witness.authHash}' THEN RAISE EXCEPTION 'Auth identifier inventory changed'; END IF;
END $preserve$;`;}
function inventoryGuard(names){return `DO $inventory$ BEGIN
 IF (SELECT array_agg(c.relname::text ORDER BY c.relname) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r') IS DISTINCT FROM ARRAY[${literals([...names].sort())}]::text[]
 OR EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND NOT c.relrowsecurity) THEN RAISE EXCEPTION 'Unexpected application table/RLS inventory'; END IF;
END $inventory$;`;}
const newPrivilegeGuard=`DO $privileges$ DECLARE item record; actor text; privilege text; n integer; BEGIN
 IF (SELECT count(*) FROM public.hyfe_relationship_controls)<>1 OR NOT EXISTS(SELECT 1 FROM public.hyfe_relationship_controls WHERE singleton AND NOT recruiting_enabled AND NOT sponsorship_enabled AND version=1) THEN RAISE EXCEPTION 'Stage B release flags are not independently closed'; END IF;
 FOR item IN SELECT c.oid,c.relname FROM pg_class c JOIN pg_namespace ns ON ns.oid=c.relnamespace WHERE ns.nspname='public' AND c.relkind='r' AND c.relname IN (${literals(added)}) LOOP
 IF item.relname<>'hyfe_relationship_controls' THEN
  EXECUTE format('SELECT count(*) FROM public.%I',item.relname) INTO n;
  IF n<>0 THEN RAISE EXCEPTION 'Unexpected new relationship record: %',item.relname; END IF;
 END IF;
 FOREACH actor IN ARRAY ARRAY['anon','authenticated'] LOOP
  FOREACH privilege IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] LOOP
   IF has_table_privilege(actor,item.oid,privilege) THEN RAISE EXCEPTION 'Unexpected full-table client grant: %',item.relname; END IF;
  END LOOP;
  FOR n IN SELECT attnum FROM pg_attribute WHERE attrelid=item.oid AND attnum>0 AND NOT attisdropped LOOP
   IF has_column_privilege(actor,item.oid,n::smallint,'SELECT') IS DISTINCT FROM (item.relname='hyfe_relationship_controls' AND EXISTS(SELECT 1 FROM pg_attribute WHERE attrelid=item.oid AND attnum=n AND attname IN('recruiting_enabled','sponsorship_enabled')))
    OR has_column_privilege(actor,item.oid,n::smallint,'INSERT,UPDATE,REFERENCES') THEN RAISE EXCEPTION 'Unexpected client column grant: %',item.relname; END IF;
  END LOOP;
 END LOOP;
 END LOOP;
 IF (SELECT array_agg(p.proname::text ORDER BY p.proname) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname IN (${literals(publicRpcs)})) IS DISTINCT FROM ARRAY[${literals(publicRpcs)}]::text[]
 OR (SELECT array_agg(p.proname::text ORDER BY p.proname) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='hyfe_private' AND p.proname IN (${literals(privateRpcs)})) IS DISTINCT FROM ARRAY[${literals(privateRpcs)}]::text[] THEN RAISE EXCEPTION 'Reviewed routine inventory mismatch'; END IF;
 FOR item IN SELECT p.oid,p.proname,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE (n.nspname='public' AND p.proname IN (${literals(publicRpcs)})) OR (n.nspname='hyfe_private' AND p.proname IN (${literals(privateRpcs)})) LOOP
 IF has_function_privilege('anon',item.oid,'EXECUTE') IS DISTINCT FROM (item.nspname='public' AND item.proname='list_public_sponsorship_packages') OR has_function_privilege('authenticated',item.oid,'EXECUTE') IS DISTINCT FROM (item.nspname='public') THEN RAISE EXCEPTION 'Unexpected routine client grant: %',item.proname; END IF;
 END LOOP;
END $privileges$;`;
export function buildGuardedStageBPromotion(witness){
 const names=Object.keys(witness.tables??{}).sort();
 if(names.length!==56||names.some(n=>!/^[a-z_]+$/.test(n)||added.includes(n)||!hashPattern.test(witness.tables[n]))||!hashPattern.test(witness.authHash??"")||!hashPattern.test(witness.schemaHash??""))throw Error("Require reviewed exact 041 hash inventory and 56 prior application tables");
 const allFiles=fs.readdirSync(migrations).filter(x=>/^\d{3}.*sql$/.test(x)&&Number(x.slice(0,3))>=42&&Number(x.slice(0,3))<=48).sort();assert.deepEqual(allFiles,stageBForwardFiles,"Forward range changed; review required");
 const bundle=stageBForwardFiles.map(f=>{const sql=fs.readFileSync(new URL(f,migrations),"utf8");assert.equal((sql.match(/^\s*BEGIN;\s*$/gim)??[]).length,1);assert.equal((sql.match(/^\s*COMMIT;\s*$/gim)??[]).length,1);return `-- ${f}\n`+sql.replace(/^\s*(BEGIN|COMMIT);\s*$/gim,"");}).join("\n");
 return `BEGIN;\nSET LOCAL lock_timeout='5s';\nSET LOCAL statement_timeout='120s';\nSET LOCAL TIME ZONE 'UTC';\n-- Acquire the managed Auth table first; abort if the executing role cannot lock it. Never silently substitute a weaker lock.\nLOCK TABLE auth.users IN SHARE MODE;\nLOCK TABLE ${names.map(n=>`public."${n}"`).join(",")} IN SHARE ROW EXCLUSIVE MODE;\n${inventoryGuard(names)}\nDO $schema$ DECLARE actual text; BEGIN SELECT q.hash INTO actual FROM (${schemaHashQuery}) q; IF actual IS DISTINCT FROM '${witness.schemaHash}' THEN RAISE EXCEPTION 'Reviewed schema fingerprint changed'; END IF; END $schema$;\n${dataGuard(witness)}\n${bundle}\n-- Verify post-migration preservation.\n${dataGuard(witness)}\n${inventoryGuard([...names,...added])}\n${newPrivilegeGuard}\nCOMMIT;\n`;
}
async function buildBaseline(legacy){
 const db=new PGlite({extensions:{uuid_ossp}});
 await db.exec("CREATE ROLE authenticated; CREATE ROLE anon; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text); CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; GRANT USAGE ON SCHEMA auth TO authenticated,anon; SET TIME ZONE 'UTC';");
 const files=fs.readdirSync(migrations).filter(f=>/^\d{3}.*sql$/.test(f)&&Number(f.slice(0,3))<=41).sort();assert.equal(files.length,41);
 for(const f of files){if(f.startsWith("016"))await db.exec("GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO authenticated,anon");if(legacy&&f.startsWith("041"))await legacyLifecycleFixture(sql=>db.exec(sql));await db.exec(fs.readFileSync(new URL(f,migrations),"utf8"));}
 // Deliberately model permissive provider defaults for newly created tables.
 // Explicit migration revocation must win, not happen to pass in vanilla PG.
 await db.exec("ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO authenticated,anon;");
 const u=n=>`48000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
 await db.exec(`INSERT INTO auth.users(id,email) VALUES('${u(1)}','owner@example.test'),('${u(2)}','participant@example.test'),('${u(3)}','operator@example.test');
 INSERT INTO public.profiles(id,display_name,identity_kind) VALUES('${u(1)}','Historical owner','student'),('${u(2)}','Historical participant','student'),('${u(3)}','Historical operator','student');
 INSERT INTO public.privacy_settings(user_id,talent_visible,recruiter_contact_consent) VALUES('${u(2)}',false,false) ON CONFLICT(user_id) DO NOTHING;
 INSERT INTO public.adult_attestations(user_id,adult_confirmed,policy_version) VALUES('${u(1)}',true,'adult-18-v1'),('${u(2)}',true,'adult-18-v1'),('${u(3)}',true,'adult-18-v1');
 INSERT INTO public.role_grants(user_id,role) VALUES('${u(3)}','operator');
 INSERT INTO public.workspace_role_requests(user_id,requested_role) VALUES('${u(1)}','organizer');
 SET request.jwt.claim.sub='${u(3)}'; SET ROLE authenticated; SELECT public.review_workspace_access('${u(1)}','organizer','approved','Historical isolated approval'); RESET ROLE; SET request.jwt.claim.sub='';
 INSERT INTO public.events(id,owner_id,slug,title) VALUES('${u(4)}','${u(1)}','historical-witness','Historical event');
 INSERT INTO public.registrations(event_id,user_id,status,cancelled_at) VALUES('${u(4)}','${u(2)}','cancelled','2020-01-01'::timestamptz);
 INSERT INTO public.registrations(event_id,user_id,status) VALUES('${u(4)}','${u(2)}','registered');
 INSERT INTO public.conversations(id,event_id,type) VALUES('${u(5)}','${u(4)}','direct');
 INSERT INTO public.conversation_participants(conversation_id,user_id,left_at) VALUES('${u(5)}','${u(2)}','2020-01-01'::timestamptz);
 INSERT INTO public.conversation_participants(conversation_id,user_id) VALUES('${u(5)}','${u(2)}');`);
 return db;
}
export async function qualifyHostedAdditiveRange(){
 let priorStructure,afterStructure;
 for(const legacy of [false,true]){
  const db=await buildBaseline(legacy);
  try{
   const prior=(await db.query(catalogQuery)).rows[0].catalog,witness=await captureStageBPromotionWitness(db),sql=buildGuardedStageBPromotion(witness);
   assert.equal(Object.keys(witness.tables).length,56);
   if(!legacy){
    const wrong={...witness,schemaHash:"0".repeat(64)};
    await assert.rejects(()=>db.exec(buildGuardedStageBPromotion(wrong)),/Reviewed schema fingerprint changed/);await db.exec("ROLLBACK;");assert.deepEqual(await captureStageBPromotionWitness(db),witness);
    const vandalized=sql.replace("-- Verify post-migration preservation.","UPDATE public.profiles SET display_name='intentional disposable rollback test';\n-- Verify post-migration preservation.");
    await assert.rejects(()=>db.exec(vandalized),/Existing table fingerprint changed/);await db.exec("ROLLBACK;");assert.deepEqual(await captureStageBPromotionWitness(db),witness);
    assert.equal((await db.query(tablesQuery)).rows.length,56);
    console.log("ROLLBACK_PROOF: stale schema abort and post-DDL old-row mutation both rolled back; every old fingerprint, Auth ID hash and schema hash restored.");
   }
   await db.exec(sql);
   const after=await captureStageBPromotionWitness(db);assert.equal(Object.keys(after.tables).length,71);assert.equal(after.authHash,witness.authHash);
   for(const [name,hash] of Object.entries(witness.tables))assert.equal(after.tables[name],hash,`Old table changed: ${name}`);
   const catalog=(await db.query(catalogQuery)).rows[0].catalog;
   if(legacy){assert.deepEqual(compareStructures(priorStructure,prior),[]);assert.deepEqual(compareStructures(afterStructure,catalog),[]);}else{priorStructure=prior;afterStructure=catalog;}
   console.log(`${legacy?'LEGACY':'CLEAN'}_FORWARD_PROOF: exact 6 migrations, 56 existing fingerprints and Auth identifier hash unchanged, 15 new RLS tables with explicit client-grant denial apart from the two flag columns, flags closed.`);
  }finally{await db.close();}
 }
 console.log("HOSTED_ADDITIVE_RANGE: clean and known legacy structural parity before/after; disposable proof only, hosted backup/authority and locked current snapshot still required.");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{await qualifyHostedAdditiveRange();}catch(e){console.error(e.name+": "+e.message.split("\n")[0]);process.exitCode=1;}}
