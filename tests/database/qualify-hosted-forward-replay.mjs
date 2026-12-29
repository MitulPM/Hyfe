// Disposable rehearsal from a decrypted authorized hosted application backup.
// No connection to hosted DB, real Auth credentials, or plaintext output.
import {PGlite} from "@electric-sql/pglite";
import {uuid_ossp} from "@electric-sql/pglite/contrib/uuid_ossp";
import fs from "node:fs";
import assert from "node:assert/strict";
import {isDeepStrictEqual} from "node:util";
import path from "node:path";
const output=process.env.HYFE_REHEARSAL_OUTPUT_DIR;
if(!output)throw Error("Set HYFE_REHEARSAL_OUTPUT_DIR to a private approved directory");
fs.mkdirSync(output,{recursive:true,mode:0o700});
const raw=fs.readFileSync(0,"utf8"), snapshot=JSON.parse(raw);
const migrations=new URL("../../supabase/migrations/", import.meta.url);
const files=fs.readdirSync(migrations).filter(x=>/^\d{3}_.+\.sql$/.test(x)).sort();
const db=new PGlite({extensions:{uuid_ossp}});
const data=snapshot.public_data, nonEmpty=Object.keys(data).filter(k=>data[k].length>0).sort();
assert.deepEqual(nonEmpty,["privacy_settings","profiles"],"Review backup scope again if existing business data is present");
assert.ok(snapshot.auth_identity_ids.length>0,"No recorded Auth identities in source");
try{
 await db.exec("CREATE ROLE authenticated; CREATE ROLE anon; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text); CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; GRANT USAGE ON SCHEMA auth TO authenticated,anon;");
 for(const f of files.filter(x=>x<"016"))await db.exec(fs.readFileSync(new URL(f,migrations),"utf8"));
 const columnRows=(await db.query("SELECT table_name,column_name,data_type,is_nullable,ordinal_position FROM information_schema.columns WHERE table_schema='public' ORDER BY table_name,ordinal_position")).rows;
 const expected=snapshot.public_columns.map(c=>({table_name:c.table_name,column_name:c.column_name,data_type:c.data_type,is_nullable:c.is_nullable,ordinal_position:c.ordinal_position})).sort((a,b)=>a.table_name.localeCompare(b.table_name)||a.ordinal_position-b.ordinal_position);
 const actual=columnRows.map(c=>({...c,ordinal_position:Number(c.ordinal_position)})).sort((a,b)=>a.table_name.localeCompare(b.table_name)||a.ordinal_position-b.ordinal_position);
 assert.ok(isDeepStrictEqual(actual,expected),"Actual hosted catalog differs; review before promotion");
 for(const id of snapshot.auth_identity_ids)await db.query("INSERT INTO auth.users(id) VALUES($1)",[id]);
 for(const name of ["profiles","privacy_settings"])for(const row of data[name])await db.query(`INSERT INTO public.${name} SELECT * FROM jsonb_populate_record(NULL::public.${name},$1::jsonb)`,[JSON.stringify(row)]);
 async function records(name){return (await db.query(`SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb) rows FROM public."${name}" t`)).rows[0].rows;}
 for(const name of Object.keys(data)){assert.match(name,/^[a-z_]+$/);assert.ok(isDeepStrictEqual(await records(name),data[name]),`Restored exact rows mismatch in ${name}`);}
 const fingerprints={};
 for(const name of ["profiles","privacy_settings"]) fingerprints[name]=(await db.query(`SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]')::text,'UTF8')),'hex') fingerprint FROM public."${name}" t`)).rows[0].fingerprint;
 fingerprints.auth_ids=(await db.query("SELECT encode(sha256(convert_to(coalesce(jsonb_agg(id ORDER BY id),'[]')::text,'UTF8')),'hex') fingerprint FROM auth.users")).rows[0].fingerprint;
 fingerprints.counts=Object.fromEntries(Object.keys(data).map(name=>[name,data[name].length]));
 fs.writeFileSync(path.join(output,"guard-fingerprints.json"),JSON.stringify(fingerprints),{mode:0o600});
 await db.exec("GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO authenticated,anon");
 const forward=files.filter(f=>f>="015"&&f<"035");
 const bundle=forward.map(f=>fs.readFileSync(new URL(f,migrations),"utf8").replace(/^\s*(BEGIN|COMMIT);\s*$/gim,"").trim()).join("\n\n");
 await db.exec("BEGIN;\n"+bundle+"\nCOMMIT;");
 for(const name of nonEmpty)assert.ok(isDeepStrictEqual(await records(name),data[name]),`Existing data modified in ${name}`);
 for(const name of Object.keys(data).filter(k=>!nonEmpty.includes(k)))assert.equal((await db.query(`SELECT count(*)::int n FROM public."${name}"`)).rows[0].n,0,`Invented historical record in ${name}`);
 assert.equal((await db.query("SELECT count(*)::int n FROM auth.users")).rows[0].n,snapshot.auth_identity_ids.length);
 assert.equal((await db.query("SELECT count(*)::int n FROM public.adult_attestations")).rows[0].n,0);
 assert.equal((await db.query("SELECT count(*)::int n FROM public.role_grants")).rows[0].n,0);
 console.log(`HOSTED_FORWARD_REPLAY: ${Object.keys(data).length} matching existing table catalogs and rows; ${forward.length} atomic forward migrations; original profile and privacy row unchanged; no implicit approval or adult attestation`);
 fs.writeFileSync(path.join(output,"forward-015-034.sql"),"BEGIN;\n"+bundle+"\nCOMMIT;\n",{mode:0o600});
}finally{await db.close();}
