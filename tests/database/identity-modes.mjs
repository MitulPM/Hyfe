// Exact fresh migration replay in disposable PGlite PostgreSQL, local auth.uid shim.
// No hosted data, no production changes, no simulated hosted OAuth claims.
import {PGlite} from "@electric-sql/pglite";
import {uuid_ossp} from "@electric-sql/pglite/contrib/uuid_ossp";
import fs from "node:fs";
import assert from "node:assert/strict";
const db=new PGlite({extensions:{uuid_ossp}});
const dir=new URL("../../supabase/migrations/",import.meta.url);
await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY); CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; GRANT USAGE ON SCHEMA auth TO authenticated,anon;`);
for(const file of fs.readdirSync(dir).filter(x=>x.endsWith(".sql")&&x<"019").sort()){
 if(file.startsWith("016"))await db.exec("GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO authenticated,anon");
 try{await db.exec(fs.readFileSync(new URL(file,dir),"utf8"));console.log("Exact migration:",file)}catch(e){console.error(e.message);throw Error("Replay failed: "+file,{cause:e});}
}
const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,"0")}`;
const q=async(sql)=>(await db.query(sql)).rows;
async function actor(n){await db.exec(`RESET ROLE; SET request.jwt.claim.sub='${uid(n)}'; SET ROLE authenticated;`);}
async function admin(){await db.exec("RESET ROLE");}
for(let n=1;n<=5;n++){await admin();await db.exec(`INSERT INTO auth.users VALUES ('${uid(n)}')`);await actor(n);await db.exec(`INSERT INTO public.profiles(id,display_name,identity_kind) VALUES ('${uid(n)}','Synthetic ${n}','${n===3?"recruiter":n===4?"sponsor":"student"}')`);}
await actor(1);
await assert.rejects(()=>db.exec("SELECT public.request_my_workspace_role('organizer')"),/Adult confirmation required/);
await assert.rejects(()=>db.exec("SELECT public.attest_my_adult_status(false)"),/Explicit adult confirmation/);
await assert.rejects(()=>db.exec("UPDATE public.profiles SET identity_kind='recruiter'"),/permission denied/);
await assert.rejects(()=>db.exec(`INSERT INTO public.role_grants(user_id,role) VALUES('${uid(1)}','organizer')`),/row-level security/);
await db.exec("SELECT public.attest_my_adult_status(true); SELECT public.attest_my_adult_status(true)");
assert.equal((await q("SELECT * FROM public.consent_events WHERE purpose='adult_self_attestation'")).length,1);
await assert.rejects(()=>db.exec("SELECT public.request_my_workspace_role('recruiter')"),/cannot request/);
await db.exec("SELECT public.request_my_workspace_role('organizer'); SELECT public.request_my_workspace_role('organizer')");
assert.equal((await q("SELECT * FROM public.workspace_role_requests")).length,1);
await assert.rejects(()=>db.exec(`INSERT INTO public.events(owner_id,slug,title) VALUES('${uid(1)}','deny','Denied')`),/row-level security/);
await actor(2);assert.equal((await q("SELECT * FROM public.workspace_role_requests")).length,0);
await admin();await db.exec(`INSERT INTO public.role_grants(user_id,role) VALUES('${uid(1)}','organizer'),('${uid(3)}','recruiter'),('${uid(4)}','sponsor')`);
await actor(1);await db.exec(`INSERT INTO public.events(id,owner_id,slug,title,published_at) VALUES('${uid(10)}','${uid(1)}','approved','Approved',now())`);
await assert.rejects(()=>db.exec(`INSERT INTO public.registrations(event_id,user_id) VALUES('${uid(10)}','${uid(1)}')`),/row-level security/);
await actor(2);await assert.rejects(()=>db.exec(`INSERT INTO public.registrations(event_id,user_id) VALUES('${uid(10)}','${uid(2)}')`),/row-level security/);
await db.exec("SELECT public.attest_my_adult_status(true)");
await db.exec(`INSERT INTO public.registrations(event_id,user_id) VALUES('${uid(10)}','${uid(2)}')`);
await actor(3);await db.exec("SELECT public.attest_my_adult_status(true)");
await assert.rejects(()=>db.exec(`INSERT INTO public.registrations(event_id,user_id) VALUES('${uid(10)}','${uid(3)}')`),/row-level security/);
await assert.rejects(()=>db.exec(`INSERT INTO public.recruiter_profiles(user_id,company_name,verified) VALUES('${uid(3)}','Forged',true)`),/permission denied/);
await db.exec(`INSERT INTO public.recruiter_profiles(user_id,company_name) VALUES('${uid(3)}','Example company')`);
await assert.rejects(()=>db.exec("UPDATE public.recruiter_profiles SET verified=true"),/permission denied/);
await assert.rejects(()=>db.exec("SELECT * FROM public.job_postings"),/permission denied/);
await actor(4);await db.exec("SELECT public.attest_my_adult_status(true)");
await db.exec(`INSERT INTO public.sponsors(user_id,company_name) VALUES('${uid(4)}','Example sponsor')`);
await assert.rejects(()=>db.exec("UPDATE public.sponsors SET verified=true"),/permission denied/);
await assert.rejects(()=>db.exec("SELECT * FROM public.sponsor_roi"),/permission denied/);
await admin();await db.exec(`UPDATE public.role_grants SET revoked_at=now() WHERE user_id='${uid(1)}' AND role='organizer'`);
await actor(1);await assert.rejects(()=>db.exec(`INSERT INTO public.events(owner_id,slug,title) VALUES('${uid(1)}','revoked','Revoked')`),/row-level security/);
await admin();await db.exec(fs.readFileSync(new URL("019_event_registration_transactions.sql",dir),"utf8"));console.log("Exact migration: 019_event_registration_transactions.sql");
await db.exec(`UPDATE public.role_grants SET revoked_at=NULL WHERE user_id='${uid(1)}' AND role='organizer'`);
await actor(1);
await assert.rejects(()=>db.exec(`INSERT INTO public.events(owner_id,slug,title,published_at) VALUES('${uid(1)}','bad-publish','Bad',now())`),/Set valid event dates/);
await db.exec(`INSERT INTO public.events(id,owner_id,slug,title,starts_at,ends_at,registration_opens_at,registration_closes_at,submission_deadline,capacity,published_at) VALUES('${uid(11)}','${uid(1)}','capacity','Capacity',now()+interval '2 days',now()+interval '3 days',now()-interval '1 day',now()+interval '1 day',now()+interval '3 days',1,now())`);
await actor(2);const first=(await q(`SELECT public.register_my_event('${uid(11)}') id`))[0].id;
assert.equal((await q(`SELECT public.register_my_event('${uid(11)}') id`))[0].id,first);
await actor(5);await db.exec("SELECT public.attest_my_adult_status(true)");
await assert.rejects(()=>db.exec(`SELECT public.register_my_event('${uid(11)}')`),/at capacity/);
await assert.rejects(()=>db.exec(`INSERT INTO public.registrations(event_id,user_id) VALUES('${uid(11)}','${uid(5)}')`),/permission denied/);
await actor(2);await db.exec(`SELECT public.cancel_my_event_registration('${uid(11)}')`);
await actor(5);assert.ok((await q(`SELECT public.register_my_event('${uid(11)}') id`))[0].id);
await actor(3);await assert.rejects(()=>db.exec(`SELECT public.register_my_event('${uid(11)}')`),/Adult participant account required/);
await admin();await db.exec(fs.readFileSync(new URL("020_scoped_submission_transitions.sql",dir),"utf8"));console.log("Exact migration: 020_scoped_submission_transitions.sql");
await actor(5);const team=(await q(`SELECT public.create_event_team('${uid(11)}','Proof team') id`))[0].id;
const sub=(await q(`INSERT INTO public.submissions(event_id,team_id,title,description,repo_url) VALUES('${uid(11)}','${team}','Draft','Early work','https://example.test/project') RETURNING id`))[0].id;
await assert.rejects(()=>db.exec(`UPDATE public.submissions SET status='submitted' WHERE id='${sub}'`),/permission denied/);
await db.exec(`SELECT public.change_my_submission('${sub}',1,'save','Revised','Evidence','https://example.test/project',NULL)`);
await assert.rejects(()=>db.exec(`SELECT public.change_my_submission('${sub}',1,'submit')`),/Submission changed/);
await db.exec(`SELECT public.change_my_submission('${sub}',2,'submit')`);
await actor(2);assert.equal((await q(`SELECT * FROM public.submissions WHERE id='${sub}'`)).length,0);
await assert.rejects(()=>db.exec(`SELECT public.change_my_submission('${sub}',3,'withdraw')`),/Submission unavailable/);
await actor(1);assert.equal((await q(`SELECT * FROM public.submissions WHERE id='${sub}'`)).length,1);
await actor(5);await db.exec(`SELECT public.change_my_submission('${sub}',3,'withdraw')`);
assert.equal((await q(`SELECT * FROM public.submission_revisions WHERE submission_id='${sub}'`)).length,3);
await admin();await db.exec(fs.readFileSync(new URL("021_event_update_delivery.sql",dir),"utf8"));console.log("Exact migration: 021_event_update_delivery.sql");
await actor(1);const update=(await q(`SELECT public.publish_my_event_update('${uid(11)}','${uid(50)}','Welcome','Event update') id`))[0].id;
assert.equal((await q(`SELECT public.publish_my_event_update('${uid(11)}','${uid(50)}','Welcome','Event update') id`))[0].id,update);
await actor(5);assert.equal((await q(`SELECT * FROM public.event_announcements WHERE id='${update}'`)).length,1);
assert.equal((await q(`SELECT * FROM public.notifications WHERE resource_id='${update}'`)).length,1);
await actor(2);assert.equal((await q(`SELECT * FROM public.event_announcements WHERE id='${update}'`)).length,0);
await assert.rejects(()=>db.exec(`SELECT public.publish_my_event_update('${uid(11)}','${uid(51)}','Fake','Fake')`),/Organizer approval required/);
await db.close();console.log("PASS: authorized update, replay-safe delivery and outsider denial.");console.log("PASS: actual submission revision, stale-version denial, outsider isolation, owner visibility, withdrawal.");console.log("PASS: registration window, publication validation, locked occupancy, replay, cancellation and role denies.");console.log("PASS: exact replay; identity immutable; adult consent, approval, tenant separation, revocation, retired permissions.");
