import {test,expect,type Browser,type BrowserContext,type Page} from "@playwright/test";
import {createClient} from "@supabase/supabase-js";
import {createServerClient} from "@supabase/ssr";
import {randomUUID} from "node:crypto";

const target=process.env.VITE_SUPABASE_URL!;
const origin="http://127.0.0.1:5173";
const anon=process.env.VITE_SUPABASE_ANON_KEY!;
const service=process.env.HYFE_LOCAL_SERVICE_ROLE_KEY!;
if(target!=="http://127.0.0.1:54321"||!anon||!service)throw new Error("Refuse non-local Supabase or missing isolated test keys");
const admin=createClient(target,service,{auth:{persistSession:false,autoRefreshToken:false}});
type Actor={id:string;name:string;context:BrowserContext;page:Page;api:ReturnType<typeof createServerClient>};
async function actor(browser:Browser,name:string,mode="participant",mobile=false):Promise<Actor>{
 const email=`${randomUUID()}@hyfe-qa.example.test`,password=randomUUID()+randomUUID();
 const {data,error}=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{full_name:name}});
 if(error||!data.user)throw Error("Synthetic account creation failed: "+(error?.message??"missing user"));
 const context=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:900}});
 const jar=new Map<string,string>();
 // A genuine local Auth session, encoded using the same SDK as the Worker.
 // No app route or test flag bypasses OAuth/authorization. This intentionally
 // does not qualify Google's external OAuth/PKCE provider callback.
 const api=createServerClient(target,anon,{cookies:{getAll:()=>Array.from(jar,([name,value])=>({name,value})),setAll(cookies){for(const {name,value} of cookies){if(value)jar.set(name,value);else jar.delete(name)}}}});
 const login=await api.auth.signInWithPassword({email,password});
 if(login.error||!login.data.user||jar.size===0)throw Error("Local Auth did not establish an SSR session");
 await context.addCookies(Array.from(jar,([name,value])=>({name,value,url:origin,httpOnly:true,sameSite:"Lax" as const,secure:false})));
 const page=await context.newPage();
 await page.goto(`${origin}/onboarding?mode=${mode}`);
 await expect(page.getByRole("heading",{name:"One quick check."})).toBeVisible();
 await page.getByRole("checkbox",{name:/I confirm/i}).check();
 await page.getByRole("button",{name:/Continue to .* workspace/}).click();
 await expect(page).not.toHaveURL(/\/onboarding/);
 return {id:data.user.id,name,context,page,api};
}
async function value<T>(result:PromiseLike<{data:T;error:{message:string}|null}>,label:string):Promise<T>{
 const r=await result;if(r.error)throw Error(label+": "+r.error.message);return r.data;
}
const utcField=(ms:number)=>new Date(ms).toISOString().slice(0,16);
async function draft(owner:Actor,title:string,capacity:number){
 const page=owner.page,now=Date.now();
 await page.goto(origin+"/organize/events/new");
 await expect(page.getByRole("heading",{name:"Create event"})).toBeVisible();
 await page.locator('[name="title"]').fill(title);
 await page.locator('[name="summary"]').fill("Isolated QA event — no real event or participant.");
 await page.locator('textarea[name="description"]').fill("Build a prototype from a real two-account workflow.");
 await page.locator('[name="city"]').fill("Synthetic Campus");
 await page.locator('[name="starts_at"]').fill(utcField(now+3600000));
 await page.locator('[name="ends_at"]').fill(utcField(now+7200000));
 await page.locator('[name="registration_opens_at"]').fill(utcField(now-3600000));
 await page.locator('[name="registration_closes_at"]').fill(utcField(now+1800000));
 await page.locator('[name="submission_deadline"]').fill(utcField(now+6900000));
 await page.locator('[name="capacity"]').fill(String(capacity));
 await page.locator('[name="team_min"]').fill("1");
 await page.locator('[name="team_max"]').fill("4");
 await page.getByRole("button",{name:"Create draft"}).click();
 await expect(page).toHaveURL(/\/organize\/events\/[0-9a-f-]{36}$/);
 const id=new URL(page.url()).pathname.split("/").at(-1)!;
 const e=await value(admin.from("events").select("id,slug,published_at,owner_id").eq("id",id).single(),"Read synthetic draft");
 expect(e.owner_id).toBe(owner.id);expect(e.published_at).toBeNull();
 return {id,slug:e.slug};
}
async function publish(owner:Actor,id:string){
 await owner.page.getByRole("button",{name:"Publish event"}).click();
 await expect.poll(async()=>!!(await value(admin.from("events").select("published_at").eq("id",id).single(),"Publish readback")).published_at).toBe(true);
}
async function register(who:Actor,slug:string){
 await who.page.goto(origin+"/events/"+slug);
 const started=Date.now();
 await who.page.getByRole("button",{name:"Register for event",exact:true}).click();
 await expect(who.page.getByText("Registration confirmed",{exact:true})).toBeVisible();
 return Date.now()-started;
}
test("Stage A: actual Auth, independent role review, event, team, project, update, outcome, and last-seat race",async({browser})=>{
 const contexts:BrowserContext[]=[];
 const make=async(name:string,mode="participant",mobile=false)=>{const a=await actor(browser,name,mode,mobile);contexts.push(a.context);return a};
 const run=randomUUID().slice(0,8);
 try{
  const [operator,owner,a,b,outsider]=await Promise.all([make("QA Operator "+run),make("QA Organizer "+run,"organizer"),make("QA Alpha "+run),make("QA Beta "+run,"participant",true),make("QA Outsider "+run)]);
  // Only the synthetic initial operator is bootstrapped by local admin.
  await value(admin.from("role_grants").insert({user_id:operator.id,role:"operator"}),"Local initial operator");
  await owner.page.goto(origin+"/organize");
  await expect(owner.page.getByText("Access requires approval",{exact:true})).toBeVisible();
  await owner.page.getByRole("button",{name:"Request access"}).click();
  await expect(owner.page.getByText("Approval pending",{exact:true})).toBeVisible();
  await operator.page.goto(origin+"/app/settings/approvals");
  const card=operator.page.locator("section.dash-panel").filter({hasText:owner.name});
  await expect(card).toBeVisible();
  await card.getByLabel("Decision reason").fill("Synthetic isolated fixture approval");
  await card.getByRole("button",{name:"Approve access"}).click();
  await expect(card.getByText(/approved · organizer/)).toBeVisible();
  await owner.page.goto(origin+"/organize");
  await expect(owner.page.getByRole("link",{name:/Create event/}).first()).toBeVisible();
  console.log("STAGE_A_AUTH: five distinct real local Auth accounts; adult attestation; independent operator approval");
  const title="QA Hackathon "+run;
  const event=await draft(owner,title,10);
  await outsider.page.goto(origin+"/events/"+event.slug);
  await expect(outsider.page.getByRole("heading",{name:title,exact:true})).toHaveCount(0);
  await publish(owner,event.id);
  const tamper=await owner.api.from("events").update({title:"Unauthorized raw change"}).eq("id",event.id);
  expect(tamper.error?.message).toMatch(/permission denied/i);
  const destructive=await owner.api.from("events").delete().eq("id",event.id);
  expect(destructive.error?.message).toMatch(/permission denied/i);
  const stale=await owner.api.rpc("change_my_event",{p_event:event.id,p_version:1,p_action:"cancel",p_draft:null});
  expect(stale.error?.code).toBe("40001");
  await a.page.goto(origin+"/events");
  await expect(a.page.getByRole("link",{name:new RegExp(title)})).toBeVisible();
  const timings=await Promise.all([register(a,event.slug),register(b,event.slug)]);
  const regs=await value(admin.from("registrations").select("user_id,status").eq("event_id",event.id).eq("status","registered"),"Registration readback");
  expect(regs.map(r=>r.user_id).sort()).toEqual([a.id,b.id].sort());
  console.log("STAGE_A_REGISTER: two persisted registrations; click-to-confirm desktop/mobile ms",JSON.stringify(timings));
  await a.page.goto(origin+"/app/events/"+event.id);
  await a.page.getByRole("link",{name:/Start a team/}).click();
  await a.page.locator('[name="event_id"]').selectOption(event.id);
  await a.page.locator('[name="name"]').fill("Proof team "+run);
  await a.page.getByRole("button",{name:"Create team"}).click();
  await expect(a.page).toHaveURL(/\/teams\/[0-9a-f-]{36}$/);
  const teamId=new URL(a.page.url()).pathname.split("/").at(-1)!;
  await a.page.locator('[name="invitee_id"]').selectOption({label:b.name});
  await a.page.getByRole("button",{name:"Invite",exact:true}).click();
  await expect.poll(async()=>(await value(admin.from("team_invites").select("id").eq("team_id",teamId).eq("invitee_id",b.id).eq("status","pending"),"Invite readback")).length).toBe(1);
  await b.page.goto(origin+"/invites");
  await expect(b.page.getByText("Proof team "+run,{exact:true})).toBeVisible();
  const inviteStart=Date.now();
  await b.page.getByRole("button",{name:"Accept",exact:true}).click();
  await expect(b.page).toHaveURL(new RegExp("/teams/"+teamId+"$"));
  await expect.poll(async()=>(await value(admin.from("team_members").select("user_id").eq("team_id",teamId).is("left_at",null),"Membership readback")).length).toBe(2);
  console.log("STAGE_A_TEAM: accepted real invite, two active members; mobile click-to-route ms",Date.now()-inviteStart);
  await a.page.goto(origin+"/teams/"+teamId);
  await a.page.getByRole("button",{name:"Team conversation"}).click();
  await expect(a.page).toHaveURL(/\/conversations\/[0-9a-f-]{36}$/);
  const threadPath=new URL(a.page.url()).pathname;
  await a.page.getByRole("textbox",{name:"Message"}).fill("Ready to build "+run);
  await a.page.getByRole("button",{name:"Send",exact:true}).click();
  await expect(a.page.getByText("Ready to build "+run,{exact:true})).toBeVisible();
  await b.page.goto(origin+threadPath);
  await expect(b.page.getByText("Ready to build "+run,{exact:true})).toBeVisible();
  await b.page.getByRole("button",{name:"Mark read"}).click();
  await outsider.page.goto(origin+threadPath);
  await expect(outsider.page.getByText("Ready to build "+run,{exact:true})).toHaveCount(0);
  console.log("STAGE_A_MESSAGES: real team conversation persisted and outsider denied");
  await b.page.goto(origin+"/support");
  await b.page.getByLabel("What is this about?").selectOption("safety");
  await b.page.getByLabel("Describe the issue").fill("Synthetic safety request "+run);
  await b.page.getByRole("button",{name:"Send request"}).click();
  await expect(b.page.getByText("Synthetic safety request "+run,{exact:true})).toBeVisible();
  await outsider.page.goto(origin+"/support");
  await expect(outsider.page.getByText("Synthetic safety request "+run,{exact:true})).toHaveCount(0);
  await operator.page.goto(origin+"/support");
  await operator.page.getByLabel("Response to requester").fill("Synthetic operator response "+run);
  await operator.page.getByRole("button",{name:"Resolve request"}).click();
  await expect.poll(async()=>{
    const row=await value(admin.from("support_requests").select("id,state").eq("reporter_id",b.id).eq("body","Synthetic safety request "+run).single(),"Support resolution readback");
    return row.state;
  },{message:"Wait for committed operator action before participant reload"}).toBe("resolved");
  await expect(operator.page.getByText("Synthetic safety request "+run,{exact:true})).toHaveCount(0);
  await b.page.reload();
  await expect(b.page.getByText("Synthetic operator response "+run,{exact:true})).toBeVisible();
  console.log("STAGE_A_SUPPORT: private request and independent operator response; outsider denied");
  await outsider.page.goto(origin+"/teams/"+teamId);
  await expect(outsider.page.getByRole("heading",{name:"Proof team "+run,exact:true})).toHaveCount(0);
  await a.page.goto(origin+"/submissions/create?event="+event.id+"&team="+teamId);
  await a.page.locator('[name="team_id"]').selectOption(teamId);
  await a.page.locator('[name="title"]').fill("Proof project "+run);
  await a.page.locator('textarea[name="description"]').fill("Synthetic proof of durable project submission.");
  await a.page.locator('[name="repo_url"]').fill("https://example.test/repository");
  await a.page.getByRole("button",{name:"Create draft"}).click();
  await expect(a.page).toHaveURL(/\/submissions\/[0-9a-f-]{36}$/);
  const subId=new URL(a.page.url()).pathname.split("/").at(-1)!;
  await a.page.getByRole("button",{name:"Submit saved project"}).click();
  await expect.poll(async()=>(await value(admin.from("submissions").select("status").eq("id",subId).single(),"Submission readback")).status).toBe("submitted");
  await owner.page.goto(origin+"/organize/events/"+event.id+"/updates");
  await owner.page.getByLabel("Title").fill("QA update "+run);
  await owner.page.getByLabel("Update").fill("This is an isolated notification test.");
  await owner.page.getByRole("button",{name:"Publish update"}).click();
  await expect.poll(async()=>(await value(admin.from("event_announcements").select("id").eq("event_id",event.id).eq("title","QA update "+run),"Announcement readback")).length).toBe(1);
  await b.page.goto(origin+"/app/events/"+event.id+"/updates");
  await expect(b.page.getByText("QA update "+run,{exact:true})).toBeVisible();
  await outsider.page.goto(origin+"/app/events/"+event.id+"/updates");
  await expect(outsider.page.getByText("QA update "+run,{exact:true})).toHaveCount(0);
  console.log("STAGE_A_PROJECT_UPDATE: committed project, scoped owner update seen by registered participant, denied outsider");
  // Move the synthetic clock/schedule to a valid ended state using isolated
  // fixture-only admin credentials. No participant or event owner's normal
  // operation is being simulated as accepted here.
  const now=Date.now();
  await value(admin.from("events").update({registration_opens_at:new Date(now-7200000).toISOString(),registration_closes_at:new Date(now-5400000).toISOString(),starts_at:new Date(now-3600000).toISOString(),submission_deadline:new Date(now-120000).toISOString(),ends_at:new Date(now-60000).toISOString()}).eq("id",event.id),"Synthetic elapsed event schedule");
  await owner.page.goto(origin+"/organize/events/"+event.id+"/outcomes");
  await owner.page.getByRole("button",{name:"Publish outcomes"}).click();
  await expect.poll(async()=>(await value(admin.from("event_outcome_snapshots").select("registrations,teams,submitted_projects").eq("event_id",event.id),"Outcome snapshot")).length).toBe(1);
  const outcome=await value(admin.from("event_outcome_snapshots").select("registrations,teams,submitted_projects").eq("event_id",event.id).single(),"Immutable outcome");
  expect(outcome).toEqual({registrations:2,teams:1,submitted_projects:1});
  await b.page.goto(origin+"/app/events/"+event.id+"/outcomes");
  await expect(b.page.getByText(/Recorded registrations are not attendance/)).toBeVisible();
  console.log("STAGE_A_OUTCOME: synthetic elapsed schedule; 2 registrations, 1 team, 1 submitted project; not attendance");
  const race=await draft(owner,"QA Capacity one "+run,1);await publish(owner,race.id);
  const competed=await Promise.all([a.api.rpc("register_my_event",{p_event_id:race.id}),b.api.rpc("register_my_event",{p_event_id:race.id})]);
  expect(competed.filter(r=>r.error===null).length).toBe(1);
  expect(competed.find(r=>r.error)?.error?.message).toMatch(/capacity/i);
  expect((await value(admin.from("registrations").select("id").eq("event_id",race.id).eq("status","registered"),"Capacity race persisted count")).length).toBe(1);
  console.log("STAGE_A_CAPACITY: actual concurrent PostgREST signed-in clients; exactly one durable registration");
 }finally{await Promise.all(contexts.map(x=>x.close()));}
});
