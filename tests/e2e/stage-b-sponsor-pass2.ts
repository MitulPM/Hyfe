import {expect,type Page} from "@playwright/test";
import type {createServerClient} from "@supabase/ssr";
import type {SupabaseClient} from "@supabase/supabase-js";
type Actor={page:Page;api:ReturnType<typeof createServerClient>};
/** Same actual local Auth actors and release gate as the Stage B acceptance
 * journey. Invoke after owner accepts interest, before closing the gate. */
export async function qualifySponsorPass2({origin,admin,owner,sponsor,otherOwner,eventId,slug,interestId,packageTitle,run}:{origin:string;admin:SupabaseClient;owner:Actor;sponsor:Actor;otherOwner:Actor;eventId:string;slug:string;interestId:string;packageTitle:string;run:string}){
 if(origin!=="http://127.0.0.1:5173"||process.env.VITE_SUPABASE_URL!=="http://127.0.0.1:54321")throw Error("Refusing nonlocal sponsor qualification");
 const browser=owner.page.context().browser();if(!browser)throw Error("Anonymous browser context unavailable");
 const guest=await browser.newContext();
 try{const p=await guest.newPage();await p.goto(origin+"/events/"+slug);await expect(p.getByRole("heading",{name:"Sponsorship packages"})).toBeVisible();await expect(p.getByRole("heading",{name:packageTitle,exact:true})).toBeVisible();await expect(p.getByRole("link",{name:"Sign in as a sponsor"})).toBeVisible();expect(await p.getByText("QA sponsor interest "+run,{exact:true}).count()).toBe(0);}
 finally{await guest.close();}
 const room="/organize/events/"+eventId+"/sponsorship/"+interestId,sponsorRoom="/sponsor/interests/"+interestId;
 await owner.page.goto(origin+room);
 const title="QA mentorship session "+run,description="Organizer coordination record only",note="Organizer reported the session complete";
 await owner.page.getByText("Plan a deliverable",{exact:true}).click();
 await owner.page.getByLabel("Deliverable",{exact:true}).fill(title);
 await owner.page.getByLabel("Description",{exact:true}).fill(description);
 await owner.page.getByRole("button",{name:"Record planned deliverable"}).click();
 await expect(owner.page.getByRole("heading",{name:title,exact:true})).toBeVisible();
 const block=owner.page.locator("article").filter({has:owner.page.getByRole("heading",{name:title,exact:true})});
 await expect(block.locator(".carbon-status").getByText("Planned",{exact:true})).toBeVisible();
 await sponsor.page.goto(origin+"/sponsor/reports/"+interestId);
 await expect(sponsor.page.getByRole("heading",{name:title,exact:true})).toBeVisible();
 expect(await sponsor.page.getByRole("button",{name:"Report delivered"}).count()).toBe(0);
 await block.getByText("Update deliverable",{exact:true}).click();
 await block.getByLabel("Organizer update",{exact:true}).fill(note);
 await block.getByRole("button",{name:"Report delivered"}).click();
 await expect(block.locator(".carbon-status").getByText("Reported delivered",{exact:true})).toBeVisible();
 const row=await admin.from("sponsorship_deliverables").select("id,interest_id,status,version").eq("interest_id",interestId).eq("title",title).single();
 if(row.error)throw Error(row.error.message);expect(row.data).toMatchObject({interest_id:interestId,status:"reported_delivered",version:2});
 const history=await admin.from("sponsorship_deliverable_history").select("version,status").eq("deliverable_id",row.data.id).order("version");
 if(history.error)throw Error(history.error.message);expect(history.data).toEqual([{version:1,status:"planned"},{version:2,status:"reported_delivered"}]);
 await sponsor.page.reload();const visible=sponsor.page.locator("article").filter({has:sponsor.page.getByRole("heading",{name:title,exact:true})});
 await expect(visible.locator(".carbon-status").getByText("Reported delivered",{exact:true})).toBeVisible();await visible.getByText("Update history",{exact:true}).click();await expect(visible.getByText(note,{exact:true})).toBeVisible();
 expect((await otherOwner.api.rpc("my_sponsorship_deliverables",{p_interest:interestId})).error).toBeTruthy();
 expect((await sponsor.api.from("sponsorship_deliverables").select("id")).error).toBeTruthy();
 await owner.page.goto(origin+room);await sponsor.page.goto(origin+sponsorRoom);
 console.log("STAGE_B_SPONSOR_PASS2: public anonymous package only, owner-reported plan/versioned completion, sponsor read-only report, scoped denial, real immutable history.");
}
