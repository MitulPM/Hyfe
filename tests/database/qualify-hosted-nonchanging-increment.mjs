// Non-data-changing migrations only: use a decrypted encrypted backup on stdin
// and never print hosted data or credentials. Fails closed if business records
// exist (future restore ordering must be deliberately reviewed).
import {PGlite} from "@electric-sql/pglite";
import {uuid_ossp} from "@electric-sql/pglite/contrib/uuid_ossp";
import fs from "node:fs";
import path from "node:path";
import {isDeepStrictEqual} from "node:util";
import {catalogQuery,compareStructures,legacyLifecycleFixture} from "./structural-parity.mjs";
const migrationNumber=process.env.HYFE_FORWARD_MIGRATION,output=process.env.HYFE_REHEARSAL_OUTPUT_DIR;
if(!/^\d{3}$/.test(migrationNumber??"")||!output)throw Error("Require exact migration number and private output directory.");
const snapshot=JSON.parse(fs.readFileSync(0,"utf8")),d=snapshot.public_data;
const tables=Object.keys(d).sort(),nonEmpty=tables.filter(k=>d[k].length>0);
if(!tables.every(t=>/^[a-z_]+$/.test(t))||!isDeepStrictEqual(nonEmpty,["adult_attestations","consent_events","hyfe_platform_controls","privacy_settings","profiles"]))throw Error("Hosted data scope changed; review exact restoration order.");
const db=new PGlite({extensions:{uuid_ossp}}),files=fs.readdirSync("supabase/migrations").filter(f=>/^\d{3}.*sql$/.test(f)).sort();
const forward=files.find(f=>f.startsWith(migrationNumber+"_"));if(!forward)throw Error("Migration not found");
try{
 await db.exec("CREATE ROLE authenticated; CREATE ROLE anon; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text); CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; GRANT USAGE ON SCHEMA auth TO authenticated,anon;");
 for(const f of files.filter(f=>f<forward)){if(f.startsWith("016"))await db.exec("GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO authenticated,anon");await db.exec(fs.readFileSync("supabase/migrations/"+f,"utf8"))}
 // Snapshot column equivalence alone missed two hosted legacy global
 // uniqueness constraints and stale sponsor policies. Reconstruct only this
 // explicitly reviewed pre-041 shape, never arbitrary snapshot DDL.
 const baselineStructure={constraints:snapshot.constraints,indexes:snapshot.indexes,policies:snapshot.policies};
 if(!Object.values(baselineStructure).every(Array.isArray))throw Error("Snapshot must contain constraint, index and policy inventories.");
 const prior=(await db.query(catalogQuery)).rows[0].catalog;
 const initialDiff=compareStructures(prior,baselineStructure);
 if(initialDiff.length){
  if(migrationNumber!=="041")throw Error("Hosted structural parity mismatch before migration: "+initialDiff.map(x=>x.kind).join(", "));
  const registration=baselineStructure.constraints.some(x=>x.name==="registrations_event_id_user_id_key"&&x.definition==="UNIQUE (event_id, user_id)");
  const participant=baselineStructure.constraints.some(x=>x.name==="conversation_participants_conversation_id_user_id_key"&&x.definition==="UNIQUE (conversation_id, user_id)");
  if(!registration||!participant)throw Error("Observed legacy constraint shape changed; do not guess.");
  await legacyLifecycleFixture(sql=>db.exec(sql));
  const restored=(await db.query(catalogQuery)).rows[0].catalog;
  if(compareStructures(restored,baselineStructure).length)throw Error("Legacy fixture does not exactly reproduce hosted constraints, indexes and RLS policies.");
 }
 console.log("Verified structural parity before forward migration: constraints, indexes and RLS policies.");
 for(const id of snapshot.auth_identity_ids)await db.query("INSERT INTO auth.users(id) VALUES($1)",[id]);
 await db.exec("DELETE FROM public.hyfe_platform_controls");
 for(const n of ["profiles","privacy_settings","adult_attestations","consent_events","hyfe_platform_controls"])for(const row of d[n])await db.query(`INSERT INTO public.${n} SELECT * FROM jsonb_populate_record(NULL::public.${n},$1::jsonb)`,[JSON.stringify(row)]);
 const columns=(await db.query("SELECT table_name,column_name,data_type,is_nullable,ordinal_position FROM information_schema.columns WHERE table_schema='public' ORDER BY table_name,ordinal_position")).rows;
 if(!isDeepStrictEqual(columns,snapshot.public_columns.map(({table_name,column_name,data_type,is_nullable,ordinal_position})=>({table_name,column_name,data_type,is_nullable,ordinal_position}))))throw Error("Hosted column catalog does not match the exact prior migrations.");
 const hashes={};
 for(const table of tables){const r=(await db.query(`SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]') rows,encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]')::text,'UTF8')),'hex') hash FROM public.${table} t`)).rows[0];if(!isDeepStrictEqual(r.rows,d[table]))throw Error("Exact restore mismatch: "+table);hashes[table]=r.hash;}
 const authHash=(await db.query("SELECT encode(sha256(convert_to(coalesce(jsonb_agg(id ORDER BY id),'[]')::text,'UTF8')),'hex') hash FROM auth.users")).rows[0].hash;
 const guard=`DO $guard$ DECLARE h text; item record; BEGIN
 FOR item IN SELECT * FROM (VALUES ${tables.map(t=>`('${t}','${hashes[t]}')`).join(",")}) AS x(table_name,expected) LOOP
 EXECUTE format('SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),%L)::text,%L)),%L) FROM public.%I t','[]','UTF8','hex',item.table_name) INTO h;
 IF h IS DISTINCT FROM item.expected THEN RAISE EXCEPTION 'Existing data changed: %',item.table_name; END IF;
 END LOOP;
 SELECT encode(sha256(convert_to(coalesce(jsonb_agg(id ORDER BY id),'[]')::text,'UTF8')),'hex') INTO h FROM auth.users;
 IF h IS DISTINCT FROM '${authHash}' THEN RAISE EXCEPTION 'Auth identity inventory changed'; END IF;
 END; $guard$;`;
 const migration=fs.readFileSync("supabase/migrations/"+forward,"utf8").replace(/^\s*(BEGIN|COMMIT);\s*$/gim,"");
 const pre=`DO $$ BEGIN IF (SELECT count(*) FROM pg_tables WHERE schemaname='public')<>${tables.length} THEN RAISE EXCEPTION 'Migration baseline changed'; END IF; END $$;`;
 const post=`DO $$ BEGIN IF (SELECT count(*) FROM pg_tables WHERE schemaname='public')<>${tables.length} OR (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND c.relrowsecurity)<>${tables.length} THEN RAISE EXCEPTION 'Existing table/RLS inventory changed'; END IF; END $$;`;
 // Exact reader-authority guard for 037, independent of ordinary tests.
 const access=migrationNumber==="037"?`DO $$ BEGIN IF NOT has_function_privilege('authenticated','public.my_event_operations_summary(uuid)','EXECUTE') OR has_function_privilege('anon','public.my_event_operations_summary(uuid)','EXECUTE') OR NOT has_function_privilege('authenticated','public.list_my_event_people_page(uuid,text,text,integer)','EXECUTE') OR has_function_privilege('anon','public.list_my_event_people_page(uuid,text,text,integer)','EXECUTE') THEN RAISE EXCEPTION 'Owner projection privilege invariant failed'; END IF; END $$;`:"";
 const sql="BEGIN;\nLOCK TABLE "+tables.map(t=>"public."+t).join(",")+" IN SHARE ROW EXCLUSIVE MODE;\n"+pre+"\n"+guard+"\n"+migration+"\n"+guard+"\n"+post+"\n"+access+"\nCOMMIT;\n";
 await db.exec(sql);fs.mkdirSync(output,{recursive:true,mode:0o700});
 fs.writeFileSync(path.join(output,"guarded-"+migrationNumber+".sql"),sql,{mode:0o600});
 fs.writeFileSync(path.join(output,"expected-"+migrationNumber+"-structure.json"),JSON.stringify((await db.query(catalogQuery)).rows[0].catalog),{mode:0o600});
 console.log("Verified guarded migration "+migrationNumber+": exact "+tables.length+" restored table catalogs, data fingerprints and Auth identifiers unchanged; same RLS inventory.");
}catch(e){console.error(e.name+": "+e.message.split("\n")[0]);process.exitCode=1}finally{await db.close()}
