import assert from "node:assert/strict";
/** Disposable fixed timestamp evidence after exact migration 051. */
export async function qualifyEventWorkload(db){
 const id=n=>`51000000-0000-4000-8000-${String(n).padStart(12,"0")}`;
 const q=async(sql,params=[]) => (await db.query(sql,params)).rows;
 const actor=async n=>db.exec(`RESET ROLE; SET request.jwt.claim.sub='${id(n)}'; SET ROLE authenticated;`);
 const admin=()=>db.exec("RESET ROLE; SET request.jwt.claim.sub=''");
 const summary=async event=>(await q("SELECT public.my_event_operations_summary($1) result",[id(event)]))[0].result;
 await admin();
 await db.exec(`INSERT INTO auth.users(id) SELECT ('51000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid FROM generate_series(1,19) n;
 INSERT INTO public.profiles(id,display_name,identity_kind) SELECT id,'Workload fixture '||right(id::text,3),'student' FROM auth.users WHERE id::text LIKE '51000000-%';
 INSERT INTO public.adult_attestations(user_id,adult_confirmed,policy_version) SELECT id,true,'adult-18-v1' FROM public.profiles WHERE id::text LIKE '51000000-%';
 INSERT INTO public.role_grants(user_id,role) VALUES('${id(1)}','organizer'),('${id(2)}','organizer');
 INSERT INTO public.events(id,slug,title,owner_id,mode,timezone,starts_at,ends_at,registration_opens_at,registration_closes_at,submission_deadline,published_at,capacity,team_min,team_max)
 VALUES('${id(100)}','workload-proof','Synthetic workload','${id(1)}','online','UTC',now()-interval '1 hour',now()+interval '2 hours',now()-interval '4 hours',now()-interval '2 hours',now()+interval '1 hour',now()-interval '4 hours',20,1,5),
 ('${id(101)}','workload-empty','Synthetic empty event','${id(1)}','online','UTC',now()-interval '1 hour',now()+interval '2 hours',now()-interval '4 hours',now()-interval '2 hours',now()+interval '1 hour',now()-interval '4 hours',20,1,5),
 ('${id(102)}','workload-other','Synthetic other event','${id(2)}','online','UTC',now()-interval '1 hour',now()+interval '2 hours',now()-interval '4 hours',now()-interval '2 hours',now()+interval '1 hour',now()-interval '4 hours',20,1,5);
 INSERT INTO public.registrations(event_id,user_id,status,registered_at) SELECT '${id(100)}',id,CASE WHEN right(id::text,3)::int=18 THEN 'cancelled' ELSE 'registered' END,now()-interval '3 hours' FROM public.profiles WHERE id::text LIKE '51000000-%' AND right(id::text,3)::int BETWEEN 11 AND 19;
 INSERT INTO public.registrations(event_id,user_id,status,registered_at) VALUES('${id(102)}','${id(11)}','registered',now()-interval '3 hours');
 INSERT INTO public.teams(id,event_id,name,created_by) VALUES
 ('${id(201)}','${id(100)}','No project','${id(12)}'),('${id(202)}','${id(100)}','Draft','${id(14)}'),('${id(203)}','${id(100)}','Submitted','${id(15)}'),('${id(204)}','${id(100)}','Another submission','${id(17)}'),('${id(205)}','${id(100)}','Archived','${id(19)}');
 INSERT INTO public.team_members(event_id,team_id,user_id,joined_at)
 SELECT '${id(100)}',team::uuid,member::uuid,now()-interval '3 hours'+delta*interval '1 second' FROM (VALUES
 ('${id(201)}','${id(12)}',60),('${id(201)}','${id(13)}',120),('${id(202)}','${id(14)}',180),('${id(203)}','${id(15)}',240),('${id(203)}','${id(16)}',300),('${id(204)}','${id(17)}',-60),('${id(205)}','${id(19)}',500)) AS x(team,member,delta);
 INSERT INTO public.submissions(id,event_id,team_id,title,status,created_at,submitted_at) VALUES
 ('${id(301)}','${id(100)}','${id(201)}','Withdrawn prior','withdrawn',now()-interval '2 hours',now()-interval '90 minutes'),
 ('${id(302)}','${id(100)}','${id(202)}','Current draft','draft',now()-interval '1 hour',NULL),
 ('${id(303)}','${id(100)}','${id(203)}','Submitted one','submitted',now()-interval '1 hour',now()-interval '50 minutes'),
 ('${id(304)}','${id(100)}','${id(204)}','Submitted two','submitted',now()-interval '1 hour',now()-interval '40 minutes');
 UPDATE public.teams SET archived_at=now() WHERE id='${id(205)}';`);
 await actor(1);
 const measured=await summary(100);
 assert.equal(measured.registrations_active,8);assert.equal(measured.participants_without_team,2);assert.equal(measured.teams_active,4);assert.equal(measured.projects_withdrawn,1);
 // Fixture setup has tiny interstatement clock differences; rounding to actual
 // whole seconds tests the intended sample arithmetic without false precision.
 assert.deepEqual({...measured.workload,median_join_seconds:Math.round(measured.workload.median_join_seconds)},{
  participants_without_project:2,participants_with_draft:1,participants_with_submission:3,
  teams_without_project:1,teams_with_draft:1,teams_with_submission:2,
  join_samples:5,median_join_seconds:180,submission_samples:2,median_submission_seconds:900
 });
 const empty=await summary(101);assert.deepEqual(empty.workload,{
  participants_without_project:0,participants_with_draft:0,participants_with_submission:0,
  teams_without_project:0,teams_with_draft:0,teams_with_submission:0,
  join_samples:0,median_join_seconds:null,submission_samples:0,median_submission_seconds:null
 });
 await assert.rejects(()=>summary(102),/Event unavailable/);
 await actor(2);await assert.rejects(()=>summary(100),/Event unavailable/);assert.equal((await summary(102)).registrations_active,1);
 await actor(11);await assert.rejects(()=>summary(100),/Event unavailable/);
 await admin();await db.exec("SET ROLE anon");await assert.rejects(()=>summary(100),/permission denied/);
 await admin();await db.exec(`UPDATE public.role_grants SET revoked_at=now() WHERE user_id='${id(1)}' AND role='organizer'`);
 await actor(1);await assert.rejects(()=>summary(100),/Event unavailable/);
 await admin();
 console.log("PASS: exact current participant and active-team workload partitions, retained withdrawn history, invalid/future-excluded timestamp samples, empty medians, unrelated owner/participant/anonymous/revoked denial; no hosted data.");
}
