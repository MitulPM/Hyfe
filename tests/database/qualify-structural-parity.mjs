import {PGlite} from "@electric-sql/pglite";
import {uuid_ossp} from "@electric-sql/pglite/contrib/uuid_ossp";
import fs from "node:fs";
import assert from "node:assert/strict";
import {catalogQuery,compareStructures,legacyLifecycleFixture} from "./structural-parity.mjs";
const root=new URL("../../supabase/migrations/",import.meta.url);
const files=fs.readdirSync(root).filter(f=>/^\d{3}.*sql$/.test(f)&&Number(f.slice(0,3))<=41).sort();
async function build(legacy){
 const db=new PGlite({extensions:{uuid_ossp}});
 try{
 await db.exec("CREATE ROLE authenticated; CREATE ROLE anon; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text); CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; GRANT USAGE ON SCHEMA auth TO authenticated,anon;");
 for(const f of files){if(f.startsWith("016"))await db.exec("GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO authenticated,anon");if(legacy&&f.startsWith("041"))await legacyLifecycleFixture(sql=>db.exec(sql));await db.exec(fs.readFileSync(new URL(f,root),"utf8"))}
 const id=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
 await db.exec(`INSERT INTO auth.users(id,email) VALUES('${id(1)}','owner@example.test'),('${id(2)}','member@example.test'); INSERT INTO public.profiles(id,display_name,identity_kind) VALUES('${id(1)}','Owner','student'),('${id(2)}','Member','student'); INSERT INTO public.events(id,owner_id,slug,title) VALUES('${id(3)}','${id(1)}','draft','Parity witness'); INSERT INTO public.registrations(event_id,user_id,status,cancelled_at) VALUES('${id(3)}','${id(2)}','cancelled',now()); INSERT INTO public.registrations(event_id,user_id,status) VALUES('${id(3)}','${id(2)}','registered'); INSERT INTO public.conversations(id,event_id,type) VALUES('${id(4)}','${id(3)}','direct'); INSERT INTO public.conversation_participants(conversation_id,user_id,left_at) VALUES('${id(4)}','${id(2)}',now()); INSERT INTO public.conversation_participants(conversation_id,user_id) VALUES('${id(4)}','${id(2)}');`);
 await assert.rejects(()=>db.exec(`INSERT INTO public.registrations(event_id,user_id,status) VALUES('${id(3)}','${id(2)}','registered')`),/unique|duplicate/i);
 await assert.rejects(()=>db.exec(`INSERT INTO public.conversation_participants(conversation_id,user_id) VALUES('${id(4)}','${id(2)}')`),/unique|duplicate/i);
 return (await db.query(catalogQuery)).rows[0].catalog;
 }finally{await db.close()}
}
const [clean,legacy]=await Promise.all([build(false),build(true)]);
assert.deepEqual(compareStructures(clean,legacy),[]);
console.log("STRUCTURAL_PARITY: both clean and observed legacy schemas converge; active-only registration/conversation uniqueness preserves history, and duplicate active writes fail.");
