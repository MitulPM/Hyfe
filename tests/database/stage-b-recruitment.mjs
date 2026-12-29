import assert from "node:assert/strict";
import fs from "node:fs";
import {pathToFileURL} from "node:url";
import {PGlite} from "@electric-sql/pglite";
import {uuid_ossp} from "@electric-sql/pglite/contrib/uuid_ossp";

// Synthetic actors, actual migration RPCs. Does not activate hosted controls.
export async function qualifyRecruitment(db){
 const id=n=>`00000000-0000-4000-a430-${String(n).padStart(12,"0")}`;
 const owner=id(1),candidate=id(2),recruiter=id(3),other=id(4),judge=id(5),operator=id(6),unapproved=id(7),event=id(10),key=id(20),second=id(21);
 const admin=()=>db.exec("RESET ROLE; SET request.jwt.claim.sub=''");
 const actor=async user=>{await admin();await db.exec(`SET request.jwt.claim.sub='${user}'; SET ROLE authenticated`)};
 const q=async(sql,params=[]) =>(await db.query(sql,params)).rows;
 const rpc=async(sql,params=[]) =>(await q(sql,params))[0].result;
 const talent=(...params)=>rpc("SELECT public.list_recruiter_talent($1,$2,$3,$4,$5,$6) result",params.length?params:["",null,null,12,false,null]);
 const history=(request=null)=>rpc("SELECT public.list_my_interview_requests(NULL,25,$1) result",[request]);
 const reject=(fn,pattern)=>assert.rejects(fn,pattern);
 await admin();
 try {
  for(const [user,kind,name] of [[owner,"student","Recruitment organizer"],[candidate,"student","Consent candidate"],[recruiter,"recruiter","Approved recruiter"],[other,"recruiter","Other recruiter"],[judge,"student","Independent judge"],[operator,"student","Operator"],[unapproved,"recruiter","Unapproved recruiter"]]){
   await admin();await q("INSERT INTO auth.users(id,email) VALUES($1,$2)",[user,`qualify-${user.slice(-5)}@example.test`]);
   await actor(user);await q("INSERT INTO public.profiles(id,display_name,identity_kind) VALUES($1,$2,$3)",[user,name,kind]);await q("SELECT public.attest_my_adult_status(true)");
  }
  await admin();await q("INSERT INTO public.role_grants(user_id,role) VALUES($1,'operator'),($2,'organizer')",[operator,owner]);
  for(const user of [recruiter,other]){
   await actor(user);await q("SELECT public.request_my_workspace_role('recruiter')");
   await actor(operator);await q("SELECT public.review_workspace_access($1,'recruiter','approved','Synthetic independent review')",[user]);
   await actor(user);await q("INSERT INTO public.recruiter_profiles(user_id,company_name) VALUES($1,'Test employer')",[user]);
  }
  // Exact judged result assembled via ordinary domain RPCs after a disposable
  // event seed; admin only controls event time to simulate elapsed deadlines.
  await admin();await q(`INSERT INTO public.events(id,owner_id,slug,title,starts_at,ends_at,registration_opens_at,registration_closes_at,submission_deadline,capacity,team_min,team_max,judging_enabled,published_at)
     VALUES($1,$2,'recruitment-proof','Recruitment proof',now()+interval '1 hour',now()+interval '5 hours',now()-interval '1 hour',now()+interval '30 minutes',now()+interval '4 hours',20,1,4,true,now())`,[event,owner]);
  await actor(candidate);await q("SELECT public.register_my_event($1)",[event]);
  const team=await rpc("SELECT public.create_event_team($1,'Proof team') result",[event]);
  const sub=await rpc("INSERT INTO public.submissions(event_id,team_id,title,description,repo_url) VALUES($1,$2,'Public proof project','Private detail','https://example.test/private') RETURNING id result",[event,team]);
  await q("SELECT public.change_my_submission($1,1,'submit')",[sub]);
  await admin();await q("UPDATE public.events SET registration_opens_at=now()-interval '4 hours',registration_closes_at=now()-interval '3 hours',starts_at=now()-interval '2 hours',submission_deadline=now()-interval '1 hour',ends_at=now()-interval '30 minutes' WHERE id=$1",[event]);
  await actor(owner);await q("SELECT public.save_my_event_rubric($1,0,$2)",[event,JSON.stringify([{title:"Impact",weight_bps:10000}])]);
  const assignment=await rpc("SELECT public.invite_my_event_judge($1,$2) result",[event,`qualify-${judge.slice(-5)}@example.test`]);
  await actor(judge);await q("SELECT public.decide_event_judge_assignment($1,1,'accepted')",[assignment]);
  await q("SELECT public.submit_my_judge_assessment($1,$2,1,2,$3,'[90]')",[event,sub,id(30)]);
  await actor(owner);await q("SELECT public.publish_my_judged_results($1,0,NULL)",[event]);
  await actor(recruiter);await reject(()=>talent(),/Recruitment unavailable/);
  await admin();await q("UPDATE public.hyfe_relationship_controls SET recruiting_enabled=true");
  await actor(unapproved);await reject(()=>talent(),/Recruitment unavailable/);
  await actor(recruiter);assert.equal((await talent()).items.some(t=>t.id===candidate),false);
  await actor(candidate);await q("SELECT public.set_my_privacy(true,false)");await q("SELECT public.save_my_talent_skills(ARRAY['Rust','Design'])");
  await actor(recruiter);let page=await talent("Rust",event,null,12,false,null);assert.equal(page.items.length,1);
  assert.deepEqual(page.items[0].skills,["Design","Rust"]);assert.equal(page.items[0].contact_allowed,false);
  assert.equal(page.items[0].projects[0].project_title,"Public proof project");assert.ok(!JSON.stringify(page).includes("https://example.test/private"));assert.ok(!("score" in page.items[0].projects[0]));assert.ok(!("email" in page.items[0]));
  await reject(()=>q("SELECT * FROM public.shortlists"),/permission denied/);
  await reject(()=>q("SELECT * FROM public.talent_skills"),/permission denied/);
  const start=new Date(Date.now()+3600000).toISOString(),end=new Date(Date.now()+5400000).toISOString();
  const propose=(k=key,msg="Talk about your project",from=start,to=end)=>rpc("SELECT public.propose_my_interview($1,$2,$3,$4,'UTC',$5) result",[candidate,k,from,to,msg]);
  await reject(()=>propose(),/unavailable for contact/);
  await q("SELECT public.set_my_shortlist($1,true),public.set_my_shortlist($1,true)",[candidate]);
  assert.equal((await talent("",event,null,12,true,null)).items.length,1);
  await actor(candidate);await q("SELECT public.set_my_privacy(true,true)");
  await actor(recruiter);const request=await propose();assert.equal(await propose(),request);
  await reject(()=>propose(key,"Changed context"),/different details/);await reject(()=>propose(second),/active interview request/);
  await reject(()=>q("SELECT public.decide_my_interview($1,1,'accept','')",[request]),/Interview unavailable/);
  await actor(other);assert.equal((await history(request)).items.length,0);await reject(()=>q("SELECT public.decide_my_interview($1,1,'cancel','Outsider')",[request]),/Interview unavailable/);
  await actor(candidate);let item=(await history(request)).items[0];assert.equal(item.status,"proposed");assert.equal(item.can_accept,true);assert.equal(Date.parse(item.proposed_start),Date.parse(start));
  assert.equal((await q("SELECT id FROM public.notifications WHERE resource_id=$1 AND type='interview_requested'",[request])).length,1);
  const accept=()=>rpc("SELECT public.decide_my_interview($1,1,'accept','') result",[request]);
  assert.deepEqual(await accept(),{status:"scheduled",version:2});assert.deepEqual(await accept(),{status:"scheduled",version:2});
  await reject(()=>q("SELECT public.decide_my_interview($1,1,'decline','')",[request]),/Interview changed/);
  await actor(recruiter);item=(await history(request)).items[0];assert.equal(item.status,"scheduled");assert.equal(Date.parse(item.proposed_end),Date.parse(end));assert.equal(item.history.length,2);
  await reject(()=>q("SELECT public.decide_my_interview($1,2,'complete','Before end')",[request]),/Decision unavailable/);
  await actor(candidate);await q("SELECT public.set_my_privacy(false,false)");
  await actor(recruiter);assert.equal((await talent("",event,null,12,true,candidate)).items.length,0);assert.equal((await history(request)).items[0].candidate_id,null);await reject(()=>propose(),/unavailable for contact/);
  await q("SELECT public.decide_my_interview($1,2,'cancel','No longer pursuing')",[request]);
  await actor(candidate);assert.equal((await history(request)).items[0].status,"cancelled");
  await q("SELECT public.set_my_privacy(true,true)");
  await actor(recruiter);const completedStart=new Date(Date.now()+3000).toISOString(),completedEnd=new Date(Date.now()+5000).toISOString();const completed=await propose(second,"Short qualification interval",completedStart,completedEnd);
  await actor(candidate);await q("SELECT public.decide_my_interview($1,1,'accept','')",[completed]);
  // Real elapsed UTC interval; no alteration of the accepted proposal.
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,Date.parse(completedEnd)-Date.now()+100)));
  await actor(recruiter);assert.equal((await history(completed)).items[0].can_complete,true);
  await q("SELECT public.decide_my_interview($1,2,'complete','Private outcome note')",[completed]);
  assert.equal((await history(completed)).items[0].outcome,"Private outcome note");
  await actor(candidate);assert.equal((await history(completed)).items[0].outcome,null);assert.equal((await history(completed)).items[0].history[2].reason,null);
  await actor(recruiter);const declined=await propose(id(22));await actor(candidate);
  await q("SELECT public.decide_my_interview($1,1,'decline','')",[declined]);assert.equal((await history(declined)).items[0].status,"declined");
  await q("SELECT public.block_my_interview_counterpart($1)",[request]);
  await actor(recruiter);assert.equal((await talent("",event,null,12,false,candidate)).items.length,0);await reject(()=>propose(second),/Relationship unavailable/);
  await admin();await q("UPDATE public.hyfe_relationship_controls SET recruiting_enabled=false");
  await actor(recruiter);await reject(()=>talent(),/Recruitment unavailable/);assert.equal((await history(request)).items[0].status,"cancelled");
  await admin();assert.equal((await q("SELECT count(*)::int n FROM public.shortlists WHERE recruiter_id=$1 AND candidate_id=$2",[recruiter,candidate]))[0].n,1);assert.equal((await q("SELECT count(*)::int n FROM public.interview_request_transitions WHERE request_id=$1",[request]))[0].n,3);
  await db.exec("SET ROLE anon");await reject(()=>talent(),/permission denied/);
  console.log("PASS: closed gate, actual judged evidence + consent, approved recruiter, shortlist replay, exact interview interval, accept/cancel replay/actor denial, actual elapsed completion, decline, withdrawal/block and private history.");
 } finally {await admin();await q("UPDATE public.hyfe_relationship_controls SET recruiting_enabled=false");}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const db=new PGlite({extensions:{uuid_ossp}});const dir=new URL("../../supabase/migrations/",import.meta.url);
 try {await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text); CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; GRANT USAGE ON SCHEMA auth TO authenticated,anon;`);
 for(const file of fs.readdirSync(dir).filter(x=>x.endsWith(".sql")&&x<"044").sort()){if(file.startsWith("016"))await db.exec("GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO authenticated,anon");try{await db.exec(fs.readFileSync(new URL(file,dir),"utf8"));}catch(e){throw Error("Migration failed "+file,{cause:e})}}
 await qualifyRecruitment(db);} finally {await db.close();}
}
