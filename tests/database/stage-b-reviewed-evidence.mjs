import assert from "node:assert/strict";
import fs from "node:fs";
import {pathToFileURL} from "node:url";
import {PGlite} from "@electric-sql/pglite";
import {uuid_ossp} from "@electric-sql/pglite/contrib/uuid_ossp";
export async function qualifyReviewedEvidence(db){
 const id=n=>`00000000-0000-4000-a450-${String(n).padStart(12,"0")}`;
 const owner=id(1),candidate=id(2),recruiter=id(3),outsider=id(4),operator=id(5),event=id(10),key=id(20);
 const admin=()=>db.exec("RESET ROLE; SET request.jwt.claim.sub=''");
 const actor=async u=>{await admin();await db.exec(`SET request.jwt.claim.sub='${u}'; SET ROLE authenticated`)};
 const q=async(sql,p=[]) =>(await db.query(sql,p)).rows;
 const rpc=async(sql,p=[]) =>(await q(sql,p))[0].result;
 const deny=(f,re)=>assert.rejects(f,re);
 await admin();
 try{
  for(const [u,kind,name] of [[owner,"student","Evidence organizer"],[candidate,"student","Evidence participant"],[recruiter,"recruiter","Evidence recruiter"],[outsider,"student","Other organizer"],[operator,"student","Independent operator"]]){
   await admin();await q("INSERT INTO auth.users(id,email) VALUES($1,$2)",[u,`evidence-${u.slice(-5)}@example.test`]);await actor(u);await q("INSERT INTO public.profiles(id,display_name,identity_kind) VALUES($1,$2,$3)",[u,name,kind]);await q("SELECT public.attest_my_adult_status(true)");
  }
  await admin();await q("INSERT INTO public.role_grants(user_id,role) VALUES($1,'operator'),($2,'organizer'),($3,'organizer')",[operator,owner,outsider]);await actor(recruiter);await q("SELECT public.request_my_workspace_role('recruiter')");
  await actor(operator);await q("SELECT public.review_workspace_access($1,'recruiter','approved','Independent review')",[recruiter]);
  await admin();await q(`INSERT INTO public.events(id,owner_id,slug,title,starts_at,ends_at,registration_opens_at,registration_closes_at,submission_deadline,capacity,team_min,team_max,judging_enabled,published_at)
 VALUES($1,$2,'unjudged-evidence-proof','Unjudged evidence proof',now()+interval '1 hour',now()+interval '5 hours',now()-interval '1 hour',now()+interval '30 minutes',now()+interval '4 hours',20,1,4,false,now())`,[event,owner]);
  await actor(candidate);await q("SELECT public.register_my_event($1)",[event]);
  const team=await rpc("SELECT public.create_event_team($1,'Proof team') result",[event]);
  const sub=await rpc("INSERT INTO public.submissions(event_id,team_id,title,description,repo_url) VALUES($1,$2,'PRIVATE INTERNAL TITLE','Private notes','https://example.test/private-artifact') RETURNING id result",[event,team]);
  await q("SELECT public.change_my_submission($1,1,'submit')",[sub]);
  await q("SELECT public.set_my_privacy(true,false)");
  await admin();await q("UPDATE public.events SET registration_opens_at=now()-interval '4 hours',registration_closes_at=now()-interval '3 hours',starts_at=now()-interval '2 hours',submission_deadline=now()-interval '1 hour',ends_at=now()-interval '30 minutes' WHERE id=$1",[event]);
  await actor(owner);const outcome=await rpc("SELECT public.publish_my_event_outcomes($1,1) result",[event]);
  const ask=(label="Community map",k=key,version=2)=>rpc("SELECT public.request_my_talent_evidence($1,$2,$3,$4,$5) result",[sub,version,outcome,k,label]);
  await actor(candidate);await deny(()=>ask(),/not enabled/);
  await admin();await q("UPDATE public.hyfe_relationship_controls SET recruiting_enabled=true");
  await actor(recruiter);const directory=()=>rpc("SELECT public.list_recruiter_talent('', $1,NULL,12,false,NULL) result",[event]);
  assert.equal((await directory()).items.length,0);
  await actor(outsider);await deny(()=>ask(),/evidence unavailable/);await deny(()=>rpc("SELECT public.list_event_talent_evidence($1) result",[event]),/review unavailable/);
  await actor(candidate);const own=await rpc("SELECT public.my_reviewed_talent_evidence() result");assert.equal(own.eligible[0].private_title,"PRIVATE INTERNAL TITLE");
  await deny(()=>ask("visit https://example.test"),/public-safe/);await deny(()=>rpc("SELECT public.request_my_talent_evidence(NULL,2,$1,$2,'Community map') result",[outcome,key]),/public-safe/);await deny(()=>ask("safe",key,1),/unavailable or changed/);
  const evidence=await ask();assert.equal(await ask(),evidence);await deny(()=>ask("Different public label"),/key used for different/);await deny(()=>ask("Different",id(21)),/Withdraw the existing/);
  await actor(recruiter);assert.equal((await directory()).items.length,0);await deny(()=>q("SELECT * FROM public.reviewed_talent_evidence"),/permission denied/);assert.equal((await q("SELECT id FROM public.submissions WHERE id=$1",[sub])).length,0);
  const review=(v=1,op="publish",reason="Organizer reviewed safe label")=>rpc("SELECT public.decide_talent_evidence($1,$2,$3,$4) result",[evidence,v,op,reason]);
  await actor(outsider);await deny(()=>review(),/Independent event owner/);
  await actor(candidate);await deny(()=>review(),/Independent event owner/);
  await actor(owner);const rows=await rpc("SELECT public.list_event_talent_evidence($1) result",[event]);assert.equal(rows.items[0].public_label,"Community map");assert.ok(!JSON.stringify(rows).includes("PRIVATE INTERNAL TITLE"));
  await deny(()=>review(1,null,"No action"),/Evidence unavailable/);await deny(()=>review(1,"publish",""),/review note missing/);assert.deepEqual(await review(),{state:"published",version:2});assert.deepEqual(await review(),{state:"published",version:2});await deny(()=>review(1,"decline"),/changed/);
  await actor(recruiter);let results=await directory();assert.equal(results.items.length,1);assert.equal(results.items[0].projects[0].project_title,"Community map");assert.equal(results.items[0].contact_allowed,false);assert.ok(!JSON.stringify(results).includes("PRIVATE INTERNAL TITLE"));assert.ok(!JSON.stringify(results).includes("private-artifact"));
  await actor(candidate);await q("SELECT public.set_my_privacy(false,false)");await actor(recruiter);assert.equal((await directory()).items.length,0);
  await actor(candidate);await q("SELECT public.set_my_privacy(true,true)");await actor(recruiter);assert.equal((await directory()).items[0].contact_allowed,true);
  await actor(candidate);await q("SELECT public.change_my_submission($1,2,'withdraw')",[sub]);await actor(recruiter);assert.equal((await directory()).items.length,0);
  await admin();await q("UPDATE public.hyfe_relationship_controls SET recruiting_enabled=false");
  await actor(candidate);assert.deepEqual(await review(2,"withdraw",""),{state:"withdrawn",version:3});assert.deepEqual(await review(2,"withdraw",""),{state:"withdrawn",version:3});assert.equal((await rpc("SELECT public.my_reviewed_talent_evidence() result")).records[0].state,"withdrawn");
  await admin();assert.equal((await q("SELECT count(*)::int n FROM public.reviewed_talent_evidence_history WHERE evidence_id=$1",[evidence]))[0].n,3);
  await db.exec("SET ROLE anon");await deny(()=>q("SELECT public.my_reviewed_talent_evidence()"),/permission denied/);
  console.log("PASS: unjudged evidence exact published snapshot + submitted revision, independently reviewed label, no private fields, visibility/contact separation, source/consent withdrawal, gate-off withdrawal and replay.");
 }finally{await admin();await q("UPDATE public.hyfe_relationship_controls SET recruiting_enabled=false");}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const db=new PGlite({extensions:{uuid_ossp}}),dir=new URL("../../supabase/migrations/",import.meta.url);
 try{await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text); CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; GRANT USAGE ON SCHEMA auth TO authenticated,anon;`);
 for(const f of fs.readdirSync(dir).filter(x=>x.endsWith(".sql")&&x<"046").sort()){if(f.startsWith("016"))await db.exec("GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO authenticated,anon");try{await db.exec(fs.readFileSync(new URL(f,dir),"utf8"));}catch(e){throw Error("Migration failed "+f,{cause:e});}}
 await qualifyReviewedEvidence(db);}finally{await db.close();}
}
