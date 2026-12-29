import {expect,type Page} from "@playwright/test";
import type {createServerClient} from "@supabase/ssr";
import type {SupabaseClient} from "@supabase/supabase-js";
type Actor={page:Page;api:ReturnType<typeof createServerClient>};
/** Call after the original attributed amount assertion and before ending the
 * disposable event. Existing test state and gate are reused. */
export async function qualifySponsorPass3({origin,admin,owner,sponsor,otherOwner,eventId,interestId,run}:{origin:string;admin:SupabaseClient;owner:Actor;sponsor:Actor;otherOwner:Actor;eventId:string;interestId:string;run:string}){
 if(origin!=="http://127.0.0.1:5173"||process.env.VITE_SUPABASE_URL!=="http://127.0.0.1:54321")throw Error("Refusing nonlocal sponsor qualification");
 await sponsor.page.goto(origin+"/sponsor/events/"+eventId);await expect(sponsor.page.getByRole("link",{name:"View your interest · Accepted"})).toBeVisible();expect(await sponsor.page.getByRole("button",{name:"Express interest",exact:true}).count()).toBe(0);
 await sponsor.page.goto(origin+"/sponsor/interests");await sponsor.page.getByRole("link",{name:/Awaiting decision ·/}).click();await expect(sponsor.page.getByText("No interests in this status",{exact:true})).toBeVisible();await sponsor.page.getByRole("link",{name:/Accepted ·/}).click();await expect(sponsor.page.locator('a[href="/sponsor/interests/'+interestId+'"]')).toBeVisible();
 await owner.page.goto(origin+"/organize/events/"+eventId+"/sponsorship?section=interests&view=accepted");await expect(owner.page.locator('a[href="/organize/events/'+eventId+'/sponsorship/'+interestId+'"]')).toBeVisible();
 await owner.page.goto(origin+"/organize/events/"+eventId+"/sponsorship/"+interestId);
 await owner.page.getByText("Record an amount",{exact:true}).first().click();
 const form=owner.page.locator("form").filter({has:owner.page.getByRole("button",{name:"Record amount",exact:true})});
 const description="QA directly attributed planning "+run;
 await form.getByLabel("Entry type",{exact:true}).selectOption("planned");await form.getByLabel("Amount",{exact:true}).fill("2.50");await form.getByLabel("Amount description",{exact:true}).fill(description);await form.getByRole("button",{name:"Record amount",exact:true}).click();
 await expect(owner.page.getByText(new RegExp(description))).toBeVisible();
 const result=await admin.from("spend_ledger_entries").select("event_id,interest_id,amount_minor,kind,currency").eq("interest_id",interestId).eq("description",description).single();
 if(result.error)throw Error(result.error.message);expect(result.data).toMatchObject({event_id:eventId,interest_id:interestId,amount_minor:250,kind:"planned",currency:"INR"});
 await sponsor.page.goto(origin+"/sponsor/reports/"+interestId);await expect(sponsor.page.getByText(description,{exact:true})).toBeVisible();
 expect((await sponsor.api.rpc("my_sponsorship_ledger_page",{p_event:eventId})).error).toBeTruthy();
 expect((await otherOwner.api.rpc("my_sponsorship_interest_queue",{p_event:eventId})).error).toBeTruthy();
 console.log("STAGE_B_SPONSOR_PASS3: duplicate-interest affordance, scoped status queue, direct accepted relationship planning, separate report scope and denied event ledger access.");
}
