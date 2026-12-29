import assert from "node:assert/strict";
import fs from "node:fs";
import {pathToFileURL} from "node:url";
import {PGlite} from "@electric-sql/pglite";
import {uuid_ossp} from "@electric-sql/pglite/contrib/uuid_ossp";
export async function qualifyRecruitmentQueue(db){
 const id=n=>`00000000-0000-4000-a490-${String(n).padStart(12,"0")}`;
 const owner=id(1),candidate=id(2),recruiter=id(3),outsider=id(4),operator=id(5),otherRecruiter=id(6),event=id(10),key=id(20);
 const admin=()=>db.exec("RESET ROLE; SET request.jwt.claim.sub=''");
 const actor=async u=>{await admin();await db.exec(`SET request.jwt.claim.sub='${u}'; SET ROLE authenticated`)};
 const q=async(sql,p=[]) =>(await db.query(sql,p)).rows;
 const rpc=async(sql,p=[]) =>(await q(sql,p))[0].result;
 const deny=(f,re)=>assert.rejects(f,re);
 await admin();
 try{
  for(const [u,kind,name] of [[owner,"student","Evidence organizer"],[candidate,"student","Evidence participant"],[recruiter,"recruiter","Evidence recruiter"],[outsider,"student","Other organizer"],[operator,"student","Independent operator"],[otherRecruiter,"recruiter","Second recruiter"]]){
   await admin();await q("INSERT INTO auth.users(id,email) VALUES($1,$2)",[u,`evidence-${u.slice(-5)}@example.test`]);await actor(u);await q("INSERT INTO public.profiles(id,display_name,identity_kind) VALUES($1,$2,$3)",[u,name,kind]);await q("SELECT public.attest_my_adult_status(true)");
  }
  await admin();await q("INSERT INTO public.role_grants(user_id,role) VALUES($1,'operator'),($2,'organizer'),($3,'organizer')",[operator,owner,outsider]);for(const r of [recruiter,otherRecruiter]){await actor(r);await q("SELECT public.request_my_workspace_role('recruiter')");await actor(operator);await q("SELECT public.review_workspace_access($1,'recruiter','approved','Independent review')",[r]);}
  await admin();await q(`INSERT INTO public.events(id,owner_id,slug,title,starts_at,ends_at,registration_opens_at,registration_closes_at,submission_deadline,capacity,team_min,team_max,judging_enabled,published_at)
 VALUES($1,$2,'queue-evidence-proof','Unjudged evidence proof',now()+interval '1 hour',now()+interval '5 hours',now()-interval '1 hour',now()+interval '30 minutes',now()+interval '4 hours',20,1,4,false,now())`,[event,owner]);
  await actor(candidate);await q("SELECT public.register_my_event($1)",[event]);
  const team=await rpc("SELECT public.create_event_team($1,'Proof team') result",[event]);
  const sub=await rpc("INSERT INTO public.submissions(event_id,team_id,title,description,repo_url) VALUES($1,$2,'PRIVATE INTERNAL TITLE','Private notes','https://example.test/private-artifact') RETURNING id result",[event,team]);
  await q("SELECT public.change_my_submission($1,1,'submit')",[sub]);
  await q("SELECT public.set_my_privacy(true,false)");
  await admin();await q("UPDATE public.events SET registration_opens_at=now()-interval '4 hours',registration_closes_at=now()-interval '3 hours',starts_at=now()-interval '2 hours',submission_deadline=now()-interval '1 hour',ends_at=now()-interval '30 minutes' WHERE id=$1",[event]);
  await actor(owner);const outcome=await rpc("SELECT public.publish_my_event_outcomes($1,1) result",[event]);
  const ask=(label="Community map",k=key,version=2)=>rpc("SELECT public.request_my_talent_evidence($1,$2,$3,$4,$5) result",[sub,version,outcome,k,label]);
  await admin();await q("UPDATE public.hyfe_relationship_controls SET recruiting_enabled=true");
  await actor(candidate);await q("SELECT public.set_my_privacy(true,true)");const evidence=await ask();assert.equal(await ask(),evidence);
  await actor(owner);let notes=await q("SELECT type,resource_type,resource_id FROM public.notifications WHERE type='talent_evidence_requested'");assert.deepEqual(notes,[{type:"talent_evidence_requested",resource_type:"talent_evidence_review",resource_id:event}]);
  let pending=await rpc("SELECT public.list_event_talent_evidence_queue($1,NULL,25,true) result",[event]);assert.equal(pending.items.length,1);
  const review=()=>rpc("SELECT public.decide_talent_evidence($1,1,'publish','Organizer reviewed') result",[evidence]);assert.deepEqual(await review(),{state:"published",version:2});assert.deepEqual(await review(),{state:"published",version:2});
  pending=await rpc("SELECT public.list_event_talent_evidence_queue($1,NULL,25,true) result",[event]);assert.equal(pending.items.length,0);
  await actor(candidate);notes=await q("SELECT type,resource_type,resource_id FROM public.notifications WHERE type='talent_evidence_decided'");assert.deepEqual(notes,[{type:"talent_evidence_decided",resource_type:"talent_evidence",resource_id:evidence}]);
  assert.equal((await rpc("SELECT public.my_reviewed_talent_evidence_focus($1) result",[evidence])).state,"published");
  await actor(outsider);assert.equal(await rpc("SELECT public.my_reviewed_talent_evidence_focus($1) result",[evidence]),null);
  assert.equal((await q("SELECT id FROM public.notifications WHERE type LIKE 'talent_evidence_%'")).length,0);
  const start=new Date(Date.now()+3600000).toISOString(),end=new Date(Date.now()+7200000).toISOString();
  const propose=(key,from=start,to=end)=>rpc("SELECT public.propose_my_interview($1,$2,$3,$4,'UTC','Queue proposal') result",[candidate,key,from,to]);
  await actor(recruiter);const a=await propose(id(30));
  await actor(otherRecruiter);const b=await propose(id(31));
  const queue=(filter="all",cursor=null,limit=25,focus=null)=>rpc("SELECT public.list_my_interview_queue($1,$2,$3,$4,$5) result",[filter,cursor?.start??null,cursor?.id??null,limit,focus]);
  await actor(candidate);let page=await queue("attention",null,1);assert.equal(page.items.length,1);assert.ok(page.next_after);assert.equal(page.counts.attention,2);const first=page.items[0].id;
  page=await queue("attention",page.next_after,1);assert.equal(page.items.length,1);assert.notEqual(page.items[0].id,first);assert.equal(page.next_after,null);
  await q("SELECT public.decide_my_interview($1,1,'accept','')",[a]);
  assert.equal((await queue("upcoming")).items[0].id,a);
  assert.equal((await queue("waiting")).items[0].conflict,true);
  assert.equal((await queue("waiting")).items[0].can_accept,false);
  await deny(()=>q("SELECT public.decide_my_interview($1,1,'accept','')",[b]),/conflicts with another accepted Hyfe interview/);
  await q("SELECT public.decide_my_interview($1,1,'decline','')",[b]);
  assert.equal((await queue("history")).items[0].id,b);
  await actor(otherRecruiter);const c=await propose(id(32),end,new Date(Date.parse(end)+1800000).toISOString());
  await actor(candidate);await q("SELECT public.decide_my_interview($1,1,'accept','')",[c]);assert.deepEqual((await queue("upcoming")).items.map(i=>i.id),[a,c]);
  await actor(outsider);assert.equal((await queue("all",null,25,a)).items.length,0);assert.equal((await queue()).counts.all,0);
  await actor(otherRecruiter);assert.equal((await queue("all",null,25,a)).items.length,0);
  await actor(candidate);await q("SELECT public.decide_my_interview($1,2,'cancel','QA cancelled')",[c]);
  await admin();const expired=id(33);await q("INSERT INTO public.interview_requests(id,recruiter_id,candidate_id,request_key,recruiter_label,proposed_start,proposed_end,timezone,message) VALUES($1,$2,$3,$4,'Expired sample',now()-interval '2 hours',now()-interval '1 hour','UTC','Expired fixture')",[expired,otherRecruiter,candidate,id(34)]);await q("INSERT INTO public.interview_request_transitions(request_id,version,actor_id,to_status,action) VALUES($1,1,$2,'proposed','propose')",[expired,otherRecruiter]);
  await actor(otherRecruiter);page=await queue("attention");assert.equal(page.items[0].id,expired);assert.equal(page.items[0].expired,true);assert.equal(page.counts.waiting,0);
  await actor(candidate);assert.equal((await queue("attention")).items[0].id,expired);
  await admin();await q("UPDATE public.hyfe_relationship_controls SET recruiting_enabled=false");
  await actor(recruiter);page=await queue("upcoming");assert.equal(page.items[0].id,a);assert.equal(page.items[0].candidate_id,null);
  await actor(candidate);assert.equal((await queue("all",null,25,expired)).items[0].can_accept,false);await q("SELECT public.decide_my_interview($1,1,'decline','')",[expired]);
  await admin();await db.exec("SET ROLE anon");await deny(()=>queue(),/permission denied/);
  console.log("PASS: recipient-scoped immutable evidence notifications and exact own focus, pending review, role-scoped queue counts/filter/keyset order, overlapping Hyfe interval denial plus adjacent acceptance, expired cleanup and closed-gate history.");
 }finally{await admin();await q("UPDATE public.hyfe_relationship_controls SET recruiting_enabled=false");}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const db=new PGlite({extensions:{uuid_ossp}}),dir=new URL("../../supabase/migrations/",import.meta.url);
 try{await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text); CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; GRANT USAGE ON SCHEMA auth TO authenticated,anon;`);
 for(const f of fs.readdirSync(dir).filter(x=>x.endsWith(".sql")&&x<"050").sort()){if(f.startsWith("016"))await db.exec("GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO authenticated,anon");try{await db.exec(fs.readFileSync(new URL(f,dir),"utf8"));}catch(e){throw Error("Migration failed "+f,{cause:e});}}
 await qualifyRecruitmentQueue(db);}finally{await db.close();}
}
