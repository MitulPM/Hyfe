// Real disposable PostgreSQL (PGlite); fixture users, no hosted changes.
import {PGlite} from "@electric-sql/pglite";
import {uuid_ossp} from "@electric-sql/pglite/contrib/uuid_ossp";
import fs from "node:fs";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
export async function qualifySponsorship(db){
 const uid=n=>`00000000-0000-4000-8000-${String(44000+n).padStart(12,"0")}`;
 const q=async(sql)=>(await db.query(sql)).rows;
 const val=async(sql)=>(await q(sql))[0].v;
 const admin=()=>db.exec("RESET ROLE; SET request.jwt.claim.sub=''");
 const actor=async(n)=>db.exec(`RESET ROLE; SET request.jwt.claim.sub='${uid(n)}'; SET ROLE authenticated;`);
 const deny=(sql,p)=>assert.rejects(()=>db.exec(sql),p);
 await admin();
 for(const [n,kind] of [[1,"student"],[2,"student"],[3,"sponsor"],[4,"sponsor"],[5,"student"]]){
  await admin();await db.exec(`INSERT INTO auth.users(id) VALUES ('${uid(n)}')`);
  await actor(n);await db.exec(`INSERT INTO public.profiles(id,display_name,identity_kind) VALUES ('${uid(n)}','Sponsorship fixture ${n}','${kind}'); SELECT public.attest_my_adult_status(true)`);
 }
 await admin();await db.exec(`INSERT INTO public.role_grants(user_id,role) VALUES ('${uid(1)}','organizer'),('${uid(2)}','organizer'),('${uid(3)}','sponsor'),('${uid(4)}','sponsor')`);
 // Seed known published event by administrator in this disposable fixture; ordinary actions below use actual role RPCs.
 await db.exec(`INSERT INTO public.events(id,owner_id,slug,title,starts_at,ends_at,registration_opens_at,registration_closes_at,submission_deadline,capacity,published_at) VALUES
 ('${uid(10)}','${uid(1)}','sponsor-fixture-1','Sponsor fixture event',now()+interval '2 days',now()+interval '3 days',now()-interval '1 day',now()+interval '1 day',now()+interval '3 days',100,now()),
 ('${uid(11)}','${uid(2)}','sponsor-fixture-2','Other fixture event',now()+interval '2 days',now()+interval '3 days',now()-interval '1 day',now()+interval '1 day',now()+interval '3 days',100,now())`);
 await actor(1);
 const create=(event,key,name='Gold')=>`SELECT public.create_my_sponsorship_package('${uid(event)}','${uid(key)}','${name}','Talk and workshop',10000,'INR') v`;
 await deny(create(10,20),/not enabled/);
 await actor(3);assert.deepEqual(await val(`SELECT public.list_public_sponsorship_packages('${uid(10)}') v`),[]);
 await admin();await db.exec("UPDATE public.hyfe_relationship_controls SET sponsorship_enabled=true");
 await actor(1);const pk=await val(create(10,20));assert.equal(await val(create(10,20)),pk);
 await deny(create(10,20,'Changed terms'),/Request key already used/);
 await deny(create(11,21),/Event unavailable/);
 await admin();await db.exec("SET ROLE anon");
 const publicVisible=await val(`SELECT public.list_public_sponsorship_packages('${uid(10)}') v`);
 assert.equal(publicVisible.length,1);assert.equal(publicVisible[0].id,pk);
 assert.ok(!('created_by' in publicVisible[0]));assert.ok(!('request_key' in publicVisible[0]));
 assert.deepEqual(await val(`SELECT public.list_public_sponsorship_packages('${uid(11)}') v`),[]);
 await deny("SELECT * FROM public.sponsorship_packages",/permission denied/);

 await actor(3);assert.equal((await val("SELECT public.my_sponsor_opportunities('fixture') v")).length,1);
 await deny("SELECT * FROM public.sponsorship_packages",/permission denied/);
 const express=(key,note='Interested')=>`SELECT public.express_my_sponsorship_interest('${pk}',1,'${uid(key)}','${note}') v`;
 const i=await val(express(22));assert.equal(await val(express(22)),i);
 await deny(express(22,'Edited'),/key already used/);
 await deny(express(23),/Active interest already exists/);
 await actor(4);const other=await val(express(24));await deny(`SELECT public.my_sponsorship_room('${i}')`,/Room unavailable/);
 await actor(2);await deny(`SELECT public.my_sponsorship_report('${i}')`,/Report unavailable/);
 assert.deepEqual(await val("SELECT public.my_sponsorship_interests() v"),[]);
 await actor(3);
 const ownExisting=await val(`SELECT public.my_sponsor_package_interests('${uid(10)}') v`);
 assert.deepEqual(ownExisting[pk],{interest_id:i,status:'pending'});
 assert.equal((await val("SELECT public.my_sponsorship_interest_queue(NULL,'review') v")).counts.review_count,1);
 await actor(2);await deny(`SELECT public.my_sponsorship_interest_queue('${uid(10)}')`,/Event unavailable/);
 await deny(`SELECT public.my_sponsorship_ledger_page('${uid(10)}')`,/Ledger unavailable/);
 await actor(1);let room=await val(`SELECT public.my_sponsorship_room('${i}') v`);assert.equal(room.direction,'organizer');assert.equal(room.messages[0].body,'Interested');assert.equal(room.history.length,1);
 const decision=(id,v,key,status)=>`SELECT public.decide_my_sponsorship_interest('${id}',${v},'${uid(key)}','${status}','Owner reviewed') v`;
 assert.equal(await val(decision(i,1,25,'in_discussion')),2);
 await deny(decision(i,1,26,'accepted'),/changed/);
 assert.equal(await val(decision(i,2,26,'accepted')),3);assert.equal(await val(decision(i,2,26,'accepted')),3);
 assert.equal(await val(decision(other,1,27,'accepted')),2);
 let report=await val(`SELECT public.my_sponsorship_report('${i}') v`);assert.deepEqual(report.totals,[]);assert.equal(report.published_outcome,null);
 const spend=(interest,key,kind,amount,currency='INR')=>`SELECT public.record_my_sponsorship_spend('${uid(10)}',${interest?"'"+interest+"'":"NULL"},'${uid(key)}','${kind}',${amount},'${currency}','Organizer record') v`;
 const entry=await val(spend(i,28,'planned',1000));assert.equal(await val(spend(i,28,'planned',1000)),entry);
 await val(spend(i,29,'spent',250));await val(spend(other,30,'spent',700));await val(spend(null,31,'spent',1800));
 await deny(spend(i,32,'spent',250,'USD'),/matching currency/);
 await actor(3);await deny(spend(i,33,'spent',250),/Organizer approval required/);
 report=await val(`SELECT public.my_sponsorship_report('${i}') v`);assert.equal(report.entries.length,2);assert.equal(report.totals[0].planned_minor,1000);assert.equal(report.totals[0].spent_minor,250);
 await deny(`SELECT public.my_sponsorship_report('${other}')`,/Report unavailable/);
 await deny(`SELECT public.create_my_sponsorship_deliverable('${i}','${uid(40)}','Demo slot','Coordinate a five-minute demo',NULL)`,/Organizer approval required/);
 await actor(1);
 const deliver=(interest,key,title='Demo slot')=>`SELECT public.create_my_sponsorship_deliverable('${interest}','${uid(key)}','${title}','Coordinate a five-minute demo',NULL) v`;
 const deliverable=await val(deliver(i,40));assert.equal(await val(deliver(i,40)),deliverable);await deny(deliver(i,40,'Changed'),/Request key already used/);
 await val(deliver(other,41));
 const finish=(interest,version,key,status='reported_delivered')=>`SELECT public.transition_my_sponsorship_deliverable('${interest}','${deliverable}',${version},'${uid(key)}','${status}','Organizer reported completion') v`;
 await deny(finish(other,1,42),/Deliverable unavailable/);
 assert.equal(await val(finish(i,1,42)),2);assert.equal(await val(finish(i,1,42)),2);await deny(finish(i,1,43),/changed/);
 await actor(3);const deliverables=await val(`SELECT public.my_sponsorship_deliverables('${i}') v`);
 assert.equal(deliverables.can_manage,false);assert.equal(deliverables.items.length,1);assert.equal(deliverables.items[0].status,'reported_delivered');assert.equal(deliverables.items[0].history.length,2);
 await deny(`SELECT public.my_sponsorship_deliverables('${other}')`,/Relationship unavailable/);
 await deny("SELECT * FROM public.sponsorship_deliverables",/permission denied/);

 const send=(key)=>`SELECT public.send_my_sponsorship_message('${i}','${uid(key)}','Private note') v`;
 const m=await val(send(34));assert.equal(await val(send(34)),m);
 await actor(4);await deny(send(35),/Room unavailable/);
 await actor(3);await val(`SELECT public.block_my_sponsorship_counterpart('${i}') v`);
 await actor(1);await deny(send(36),/Relationship unavailable/);await deny(spend(i,38,'spent',1),/Relationship unavailable/);
 room=await val(`SELECT public.my_sponsorship_room('${i}') v`);assert.equal(room.can_contact,false);assert.equal(room.messages.length,2);await deny(deliver(i,44),/Relationship unavailable/);
 await admin();
 await db.exec(`UPDATE public.events SET starts_at=now()-interval '3 days',ends_at=now()-interval '1 day',registration_opens_at=now()-interval '5 days',registration_closes_at=now()-interval '4 days',submission_deadline=now()-interval '1 day' WHERE id='${uid(10)}'`);
 await actor(1);await val(`SELECT public.publish_my_event_outcomes('${uid(10)}',1) v`);
 await actor(3);report=await val(`SELECT public.my_sponsorship_report('${i}') v`);assert.deepEqual([report.published_outcome.registrations,report.published_outcome.teams,report.published_outcome.submitted_projects],[0,0,0]);assert.equal(report.published_outcome.kind,'unjudged');
 await admin();await db.exec("UPDATE public.hyfe_relationship_controls SET sponsorship_enabled=false");
 await actor(3);assert.deepEqual(await val(`SELECT public.list_public_sponsorship_packages('${uid(10)}') v`),[]);
 assert.equal((await val("SELECT public.my_sponsorship_interests() v")).length,1);
 await deny(send(37),/not enabled/);
 await actor(1);assert.equal((await val(`SELECT public.my_organizer_sponsorship('${uid(10)}') v`)).totals[0].spent_minor,2750);
 await admin();
 // Deliberate high-volume disposable records exercise pagination/tie-breakers;
 // these are fixture rows, not evidence of real customer activity.
 await db.exec(`INSERT INTO public.spend_ledger_entries(event_id,interest_id,recorded_by,request_key,kind,amount_minor,currency,description,created_at)
 SELECT '${uid(10)}','${i}','${uid(1)}',gen_random_uuid(),'spent',1,'INR','Paging fixture',TIMESTAMPTZ '2020-01-01' FROM generate_series(1,27)`);
 await db.exec(`WITH packages AS (
 INSERT INTO public.sponsorship_packages(event_id,name,description,indicative_amount_minor,currency,created_by,request_key)
 SELECT '${uid(10)}','Paging package '||n,'Synthetic pagination',100,'INR','${uid(1)}',gen_random_uuid() FROM generate_series(1,27) n RETURNING *
 ) INSERT INTO public.sponsorship_interests(event_id,package_id,package_version,package_snapshot,sponsor_id,owner_id,request_key,initial_note,updated_at)
 SELECT event_id,id,version,hyfe_private.sponsorship_package_projection(packages),'${uid(3)}','${uid(1)}',gen_random_uuid(),'Paging fixture',TIMESTAMPTZ '2020-01-01' FROM packages`);
 await actor(3);
 const firstQ=await val("SELECT public.my_sponsorship_interest_queue(NULL,'review') v");assert.deepEqual(firstQ.counts,{all_count:28,review_count:27,accepted_count:1,closed_count:0});assert.equal(firstQ.items.length,26);
 const qLast=firstQ.items[24],secondQ=await val(`SELECT public.my_sponsorship_interest_queue(NULL,'review','${qLast.updated_at}','${qLast.id}') v`);assert.equal(secondQ.items.length,2);
 assert.equal(new Set([...firstQ.items.slice(0,25),...secondQ.items].map(x=>x.id)).size,27);
 const ledger=await val(`SELECT public.my_sponsorship_ledger_page('${uid(10)}','${i}') v`);assert.equal(ledger.length,26);assert.ok(ledger.every(x=>x.interest_id===i));
 const lLast=ledger[24],older=await val(`SELECT public.my_sponsorship_ledger_page('${uid(10)}','${i}','${lLast.created_at}','${lLast.id}') v`);assert.equal(older.length,4);
 assert.equal(new Set([...ledger.slice(0,25),...older].map(x=>x.id)).size,29);
 await deny(`SELECT public.my_sponsorship_ledger_page('${uid(10)}')`,/Ledger unavailable/);
 await deny(`SELECT public.my_sponsorship_ledger_page('${uid(11)}','${i}')`,/Ledger unavailable/);
 await deny(`SELECT public.my_sponsorship_ledger_page('${uid(10)}','${other}')`,/Ledger unavailable/);
 await actor(4);assert.equal((await val("SELECT public.my_sponsorship_interest_queue() v")).counts.all_count,1);
 await actor(1);assert.equal((await val(`SELECT public.my_sponsorship_interest_queue('${uid(10)}','accepted') v`)).items.length,2);
 await admin();
 console.log("Stage B sponsorship verified: gate, scoped immutable proposal, idempotency, stale decision, private message/block, own relationship reporting, no spend on acceptance; scoped deliverable history and blocked mutation; exact filtered queue and ledger pagination (timestamp ties), gate-closed history");
}
async function standalone(){
 const db=new PGlite({extensions:{uuid_ossp}});
 const dir=new URL("../../supabase/migrations/",import.meta.url);
 await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text); CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; GRANT USAGE ON SCHEMA auth TO authenticated,anon;`);
 for(const file of fs.readdirSync(dir).filter(x=>x.endsWith(".sql")).sort()){
  if(file.startsWith("016"))await db.exec("GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO authenticated,anon");
  try{await db.exec(fs.readFileSync(new URL(file,dir),"utf8"));}catch(e){throw Error("Replay failed: "+file,{cause:e});}
 }
 try{await qualifySponsorship(db);}finally{await db.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await standalone();
