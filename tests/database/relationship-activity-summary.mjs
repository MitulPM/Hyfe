import assert from "node:assert/strict";
/** Run after exact Stage B recruitment, reviewed evidence, and sponsorship
 * disposable qualifiers, so the privacy export is tested on persisted records. */
export async function qualifyRelationshipSummary(db){
 const id=(prefix,n)=>`00000000-0000-4000-${prefix}-${String(n).padStart(12,"0")}`;
 const sponsorId=n=>`00000000-0000-4000-8000-${String(44000+n).padStart(12,"0")}`;
 const admin=()=>db.exec("RESET ROLE; SET request.jwt.claim.sub=''");
 const read=async actor=>{await admin();await db.exec(`SET request.jwt.claim.sub='${actor}'; SET ROLE authenticated`);return (await db.query("SELECT public.my_relationship_activity_summary() AS result")).rows[0].result;};
 try{
  const candidate=await read(id("a430",2)),recruiter=await read(id("a430",3));
  assert.deepEqual(candidate.skills,["Design","Rust"]);assert.ok(candidate.interview_receipts.some(x=>x.status==="completed"));
  assert.ok(candidate.interview_receipts.every(x=>x.my_role==="candidate"&&x.my_proposal===null));
  assert.equal(candidate.my_interview_outcomes.length,0);assert.ok(!JSON.stringify(candidate).includes("Private outcome note"));
  assert.ok(!JSON.stringify(candidate).includes(id("a430",3)));assert.ok(recruiter.interview_receipts.every(x=>x.my_role==="recruiter"));
  assert.ok(recruiter.my_interview_outcomes.some(x=>x.outcome==="Private outcome note"));assert.ok(!JSON.stringify(recruiter).includes(id("a430",2)));
  const review=await read(id("a450",2));assert.ok(review.reviewed_evidence.some(x=>x.public_label==="Community map"));assert.ok(!JSON.stringify(review).includes("PRIVATE INTERNAL TITLE"));
  const sponsor=await read(sponsorId(3)),owner=await read(sponsorId(1));
  assert.ok(sponsor.sponsorship_receipts.some(x=>x.my_role==="sponsor"&&x.status==="accepted"));assert.equal(sponsor.my_sponsorship_packages.length,0);assert.equal(sponsor.my_reported_spend.length,0);assert.equal(sponsor.my_reported_deliverables.length,0);assert.ok(!JSON.stringify(sponsor).includes(sponsorId(1)));
  assert.ok(owner.my_sponsorship_packages.length>0);assert.ok(owner.my_reported_spend.length>0);assert.ok(owner.my_reported_deliverables.length>0);assert.ok(!JSON.stringify(owner).includes(sponsorId(3)));
  const independentOperator=await read(id("a430",6));for(const [k,v] of Object.entries(independentOperator))if(k!=="per_section_limit")assert.deepEqual(v,[],k);
  await admin();await db.exec("SET ROLE anon");await assert.rejects(()=>db.exec("SELECT public.my_relationship_activity_summary()"),/permission denied/);await admin();
  assert.deepEqual((await db.query("SELECT recruiting_enabled,sponsorship_enabled FROM public.hyfe_relationship_controls")).rows[0],{recruiting_enabled:false,sponsorship_enabled:false});
  console.log("PASS: bounded account relationship summary retains own receipts with closed gate, own authored data only, private recruiter outcome and peer identities absent, operator/anonymous denied cross-account data.");
 }finally{await admin()}
}
