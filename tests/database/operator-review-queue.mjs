import assert from "node:assert/strict";
/** Disposable PostgreSQL qualification, after applying 048. Never uses hosted accounts. */
export async function qualifyOperatorQueue(db){
 const id=n=>`48500000-0000-4000-8000-${String(n).padStart(12,"0")}`;
 const q=async(sql,params=[]) => (await db.query(sql,params)).rows;
 const actor=async(n)=>db.exec(`RESET ROLE; SET request.jwt.claim.sub='${id(n)}'; SET ROLE authenticated;`);
 const admin=async()=>db.exec("RESET ROLE; SET request.jwt.claim.sub=''");
 await admin();
 // 120 requests plus operator/outsider, with pending rows older than the original 100 cutoff.
 await db.exec(`INSERT INTO auth.users(id) SELECT ('48500000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid FROM generate_series(1,122) n;
 INSERT INTO public.profiles(id,display_name,identity_kind) SELECT id,'Queue fixture '||right(id::text,3),CASE WHEN right(id::text,3)::int%2=0 THEN 'recruiter' ELSE 'student' END FROM auth.users WHERE id::text LIKE '48500000-%';
 INSERT INTO public.adult_attestations(user_id,adult_confirmed,policy_version) SELECT id,true,'adult-18-v1' FROM public.profiles WHERE id::text LIKE '48500000-%';
 INSERT INTO public.role_grants(user_id,role) VALUES('${id(121)}','operator');
 INSERT INTO public.workspace_role_requests(user_id,requested_role,requested_at,state) SELECT id,CASE WHEN right(id::text,3)::int%2=0 THEN 'recruiter' ELSE 'organizer' END,CASE WHEN right(id::text,3)::int<=3 THEN '2020-01-01T00:00:00Z'::timestamptz ELSE '2025-01-01T00:00:00Z'::timestamptz END,CASE WHEN right(id::text,3)::int<=3 THEN 'pending' ELSE 'denied' END FROM public.profiles WHERE id::text LIKE '48500000-%' AND right(id::text,3)::int<=120;`);
 // Non-operator cannot retrieve privileged projections or manipulate grants.
 await actor(122);await assert.rejects(()=>q("SELECT * FROM public.list_workspace_access_page()"),/Independent authorized operator/);
 await db.exec("RESET ROLE; SET ROLE anon");await assert.rejects(()=>q("SELECT * FROM public.list_workspace_access_page()"),/permission denied/);
 await actor(121);
 const page=async(state="all",role="all",after=null,limit=26)=>q("SELECT * FROM public.list_workspace_access_page($1,$2,$3,$4,$5,$6,$7)",[state,role,after?.queue_rank??null,after?.requested_at??null,after?.user_id??null,after?.requested_role??null,limit]);
 const old=await q("SELECT * FROM public.list_workspace_access_requests()");assert.equal(old.some(r=>r.user_id===id(1)),false);
 const first=await page();assert.equal(first.length,26);assert.deepEqual(first.slice(0,3).map(r=>r.user_id),[id(1),id(2),id(3)]);
 const second=await page("all","all",first.at(-1));assert.equal(second.length,26);assert.ok(second.every(r=>!first.some(s=>s.user_id===r.user_id&&s.requested_role===r.requested_role)));
 const filtered=await page("pending","recruiter");assert.ok(filtered.some(r=>r.user_id===id(2)));assert.ok(filtered.every(r=>r.state==="pending"&&r.requested_role==="recruiter"));
 await assert.rejects(()=>page("bogus"),/Invalid queue filter/);await assert.rejects(()=>page("all","all",null,52),/Invalid queue filter/);await assert.rejects(()=>q("SELECT * FROM public.list_workspace_access_page('all','all',0)"),/Invalid queue cursor/);
 await q("SELECT public.review_workspace_access($1,'organizer','approved','Exact scoped approval')",[id(1)]);
 await q("SELECT public.review_workspace_access($1,'organizer','revoked','Exact scoped revocation')",[id(1)]);
 const result=(await page("revoked","organizer")).find(r=>r.user_id===id(1));assert.equal(result.state,"revoked");assert.equal(result.last_reason,"Exact scoped revocation");assert.equal(result.last_decision,"revoked");assert.ok(result.last_decided_at);assert.equal(result.queue_rank,1);
 assert.ok(!("reviewer_id" in result));assert.ok(!("email" in result));
 await actor(1);await assert.rejects(()=>q("SELECT * FROM public.list_workspace_access_page()"),/Independent authorized operator/);
 await admin();assert.deepEqual((await q("SELECT recruiting_enabled,sponsorship_enabled FROM public.hyfe_relationship_controls"))[0],{recruiting_enabled:false,sponsorship_enabled:false});
 console.log("PASS: operator queue retains older pending rows beyond legacy 100, stable cursor ties, role/state filtering, exact latest audit, independent authorization, unchanged closed release flags.");
}
