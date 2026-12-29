import {assertNativeCarbonForm} from "./native-carbon-fallback";
import {assertOwnerEvidenceReceiptBrowser,assertParticipantEvidenceReceiptBrowser} from "./stage-b-recruitment-queue";
import {expect,type Page,type TestInfo} from "@playwright/test";
import type {createServerClient} from "@supabase/ssr";
import type {SupabaseClient} from "@supabase/supabase-js";
import AxeBuilder from "@axe-core/playwright";
type Actor={id:string;name:string;page:Page;api:ReturnType<typeof createServerClient>};
async function value<T>(r:PromiseLike<{data:T;error:{message:string}|null}>,label:string):Promise<T>{const x=await r;if(x.error)throw Error(label+": "+x.error.message);return x.data;}
async function accessibility(page:Page,label:string){const r=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa","wcag22aa"]).analyze();expect(r.violations.map(x=>({id:x.id,nodes:x.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),label).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),label).toBe(true);}
/** Call against the existing real Auth/Worker unjudged event, after Stage A
 * published its outcome. Uses actual participant/owner/recruiter UIs, never
 * hosted credentials; restores closed gate and original participant privacy. */
export async function qualifyReviewedEvidenceBrowser({origin,admin,owner,candidate,recruiter,otherOwner,eventId,submissionId,run,testInfo}:{origin:string;admin:SupabaseClient;owner:Actor;candidate:Actor;recruiter:Actor;otherOwner:Actor;eventId:string;submissionId:string;run:string;testInfo:TestInfo}){
 if(origin!=="http://127.0.0.1:5173"||process.env.VITE_SUPABASE_URL!=="http://127.0.0.1:54321")throw Error("Refusing nonlocal evidence qualification");
 const prior=await value(admin.from("privacy_settings").select("talent_visible,recruiter_contact_consent").eq("user_id",candidate.id).maybeSingle(),"Original privacy choices");
 const flags=await value(admin.from("hyfe_relationship_controls").select("recruiting_enabled,sponsorship_enabled").single(),"Initial relationship gate");expect(flags).toEqual({recruiting_enabled:false,sponsorship_enabled:false});
 const dir=origin+"/recruit/talent?event="+eventId;
 const label="Reviewed community project "+run;
 const privateTitle=(await value(admin.from("submissions").select("title").eq("id",submissionId).single(),"Private title")).title;
 try{
  await value(admin.from("hyfe_relationship_controls").update({recruiting_enabled:true}).eq("singleton",true),"Disposable gate");
  await value(candidate.api.rpc("set_my_privacy",{p_visible:false,p_contact:false}),"Begin hidden");
  await candidate.page.goto(origin+"/app/interviews");await candidate.page.getByRole("link",{name:"Your project evidence"}).click();await expect(candidate.page.getByRole("heading",{name:"Your project evidence"})).toBeVisible();
  await assertNativeCarbonForm({actor:candidate.page,url:origin+"/app/talent-evidence",summary:"Share project evidence",submit:"Request review",field:"Public-safe project label",scope:'article[data-submission-id="'+submissionId+'"]',expectedHidden:{intent:"request",submission:submissionId}});
  const ready=candidate.page.locator('article[data-submission-id="'+submissionId+'"]');
  await expect(ready.getByRole("heading",{name:privateTitle,exact:true})).toBeVisible();await ready.getByRole("button",{name:"Share project evidence"}).click();
  const share=candidate.page.getByRole("dialog",{name:"Share project evidence"});await expect(share).toBeVisible();
  const form=share.locator("form");await expect(form).toHaveCount(1);await expect(form.locator('input[name="submission"]')).toHaveValue(submissionId);
  await form.getByLabel("Public-safe project label",{exact:true}).fill(label);await form.getByRole("checkbox").check();await form.getByRole("button",{name:"Request review"}).click();await expect(candidate.page.getByText("Evidence sent to your event organizer for review.")).toBeVisible();await expect(share).toHaveCount(0);
  const evidence=await value(admin.from("reviewed_talent_evidence").select("id,state,submission_version,outcome_id").eq("candidate_id",candidate.id).eq("submission_id",submissionId).single(),"Persisted participant request");expect(evidence.state).toBe("pending");
  await assertOwnerEvidenceReceiptBrowser({origin,page:owner.page,eventId,label});
  await recruiter.page.goto(dir);await expect(recruiter.page.getByText("No matching published work")).toBeVisible();
  await otherOwner.page.goto(origin+"/organize/events/"+eventId+"/talent-evidence");await expect(otherOwner.page.getByText("Review unavailable",{exact:true})).toBeVisible();
  await owner.page.goto(origin+"/organize/events/"+eventId+"/outcomes");await owner.page.getByRole("link",{name:/project evidence review/i}).click();const row=owner.page.getByRole("article").filter({has:owner.page.getByRole("heading",{name:label,exact:true})});
  await row.getByText("Review decision",{exact:true}).click();await row.getByLabel("Review note (visible to participant)",{exact:true}).fill("Reviewed public-safe label.");await row.getByRole("checkbox").check();await row.getByRole("button",{name:"Approve evidence"}).click();await expect(owner.page.getByText("Review recorded.",{exact:true})).toBeVisible();await accessibility(owner.page,"Organizer evidence review");
  await assertParticipantEvidenceReceiptBrowser({origin,page:candidate.page,evidenceId:evidence.id,label});
  await recruiter.page.reload();await expect(recruiter.page.getByText("No matching published work")).toBeVisible();
  await candidate.page.goto(origin+"/app/me");await candidate.page.getByRole("checkbox",{name:/Visible to recruiters/}).check();await candidate.page.getByRole("checkbox",{name:/Recruiter contact consent/}).uncheck();await candidate.page.getByRole("button",{name:"Save privacy choices"}).click();await expect.poll(async()=>(await value(admin.from("privacy_settings").select("talent_visible").eq("user_id",candidate.id).single(),"Explicit visibility")).talent_visible).toBe(true);
  await recruiter.page.goto(dir);await expect(recruiter.page.getByRole("link",{name:candidate.name,exact:true})).toBeVisible();await expect(recruiter.page.getByText(/Discovery only/)).toBeVisible();await recruiter.page.getByRole("link",{name:candidate.name,exact:true}).click();await expect(recruiter.page.getByText(label,{exact:true})).toBeVisible();await expect(recruiter.page.getByText(privateTitle,{exact:true})).toHaveCount(0);await accessibility(recruiter.page,"Reviewed recruiter evidence");await recruiter.page.screenshot({path:testInfo.outputPath("reviewed-unjudged-talent.png"),fullPage:false});
  await candidate.page.goto(origin+"/app/talent-evidence");await accessibility(candidate.page,"Participant project evidence");const own=candidate.page.getByRole("article").filter({hasText:label});await own.getByRole("button",{name:"Withdraw evidence"}).click();await expect(candidate.page.getByText("Evidence withdrawn.",{exact:true})).toBeVisible();await recruiter.page.goto(dir);await expect(recruiter.page.getByText("No matching published work")).toBeVisible();
  expect((await value(admin.from("reviewed_talent_evidence_history").select("version,state").eq("evidence_id",evidence.id).order("version"),"Immutable evidence history")).map(x=>x.state)).toEqual(["pending","published","withdrawn"]);
  console.log("STAGE_B_UNJUDGED_EVIDENCE: actual participant opt-in public label, independently scoped owner approval, visibility/contact distinction and withdrawal; private title omitted.");
 }finally{
  await candidate.api.rpc("set_my_privacy",{p_visible:prior?.talent_visible??false,p_contact:prior?.recruiter_contact_consent??false});
  await admin.from("hyfe_relationship_controls").update({recruiting_enabled:false,sponsorship_enabled:false}).eq("singleton",true);
 }
}
