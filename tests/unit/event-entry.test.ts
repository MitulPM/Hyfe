import {describe,expect,it,vi,beforeEach} from "vitest";
import {eventEntrySlug,publicEventPath,workspaceLoginPath,workspaceOAuthPath,workspaceOnboardingPath} from "../../app/domain/event-entry";
import {callbackEventIntent,callbackIntent,intentCookie} from "../../app/server/auth/mode-intent";
import {authCallback,googleLogin} from "../../app/server/auth";
import {loader, action} from "../../app/routes/onboarding";
import {createClient} from "../../app/server/db/supabase/server";
import type {ActionFunctionArgs} from "react-router";
vi.mock("../../app/server/db/supabase/server",()=>({createClient:vi.fn(),getVerifiedUser:(_r:Request,c:any)=>c.auth.getUser()}));
const origin="https://hyfe.example";
const slug="campus-build-2027";
const onboarding=workspaceOnboardingPath("participant",slug);
const user={id:"disposable-user"};
const profile={identity_kind:"student",display_name:"Test participant",privacy_settings:{},role_grants:[],adult_attestations:{adult_confirmed:false,policy_version:"adult-18-v1"}};
function setup(overrides:Record<string,unknown>={}){
 const mock={auth:{getUser:vi.fn().mockResolvedValue({data:{user},error:null}),signInWithOAuth:vi.fn().mockResolvedValue({data:{url:"https://provider.example/authorize"},error:null}),exchangeCodeForSession:vi.fn().mockResolvedValue({error:null})},from:vi.fn(()=>({select:()=>({eq:()=>({maybeSingle:vi.fn().mockResolvedValue({data:{...profile,...overrides},error:null})})}),upsert:vi.fn()})),rpc:vi.fn().mockResolvedValue({data:true,error:null})};
 vi.mocked(createClient).mockReturnValue(mock as unknown as ReturnType<typeof createClient>);
 return mock;
}
function cookieRequest(path:string,cookie:string){return new Request(origin+path,{headers:{Cookie:cookie.split(";")[0]}});}
function callback(path="/auth/callback?code=disposable"){return cookieRequest(path,intentCookie(new Request(origin),"participant",slug));}
function args(request:Request):ActionFunctionArgs{return {request,params:{},context:undefined as never};}
beforeEach(()=>vi.clearAllMocks());
describe("event entry intent",()=>{
 it.each(["https://evil.example","//evil.example","../admin","%2Fadmin","a/b","a\\b","a?next=x","a#b","a\r\n","-","create","CREATE","x".repeat(101)])("rejects non-event or reserved input %s",value=>{
  expect(eventEntrySlug(value)).toBeNull();expect(publicEventPath(value)).toBeNull();expect(workspaceLoginPath("participant",value)).toBe("/login/participant");
 });
 it("constructs only participant event return paths",()=>{
  expect(publicEventPath(slug)).toBe("/events/"+slug);expect(workspaceOAuthPath("participant",slug)).toBe("/auth/login?mode=participant&event="+slug);
  expect(workspaceOAuthPath("sponsor",slug)).toBe("/auth/login?mode=sponsor");
 });
 it("preserves legacy cookies, validates event values and expires the short-lived cookie",()=>{
  const old=cookieRequest("/auth/callback","hyfe-workspace-intent=recruiter");
  expect(callbackIntent(old)).toBe("recruiter");expect(callbackEventIntent(old)).toBeNull();
  const cookie=intentCookie(new Request(origin),"participant",slug);
  expect(cookie).toMatch(/Max-Age=600/);expect(cookie).toMatch(/Path=\/auth/);expect(cookie).toMatch(/HttpOnly/);expect(cookie).toMatch(/Secure/);expect(cookie).toMatch(/SameSite=Lax/);
  expect(callbackEventIntent(callback())).toBe(slug);
  expect(callbackEventIntent(cookieRequest("/auth/callback","hyfe-workspace-intent=participant%3A%2F%2Fevil.example"))).toBeNull();
  expect(callbackEventIntent(cookieRequest("/auth/callback","hyfe-workspace-intent=sponsor%3A"+slug))).toBeNull();
  expect(intentCookie(new Request(origin),null)).toMatch(/Max-Age=0/);
 });
 it("keeps OAuth provider and callback unchanged and encodes only validated intent",async()=>{
  const m=setup();const result=await googleLogin(new Request(origin+workspaceOAuthPath("participant",slug)));
  expect(m.auth.signInWithOAuth).toHaveBeenCalledWith({provider:"google",options:{redirectTo:origin+"/auth/callback",scopes:"openid email profile"}});
  expect(result.headers.get("Location")).toBe("https://provider.example/authorize");
  expect(callbackEventIntent(cookieRequest("/auth/callback",result.headers.get("Set-Cookie")!))).toBe(slug);
 });
 it("returns eligible identity through onboarding, clears cookie, preserves callback retry",async()=>{
  setup();const result=await authCallback(callback());
  expect(result.headers.get("Location")).toBe(onboarding);expect(result.headers.get("Set-Cookie")).toMatch(/Max-Age=0/);
  const failed=await authCallback(callback("/auth/callback?error=access_denied"));expect(failed.headers.get("Location")).toBe(workspaceLoginPath("participant",slug,"callback"));
 });
 it("cannot turn an established professional identity into a participant",async()=>{
  const m=setup({identity_kind:"recruiter"});
  expect((await authCallback(callback())).headers.get("Location")).toBe("/app");
  expect(m.from.mock.results[0].value.upsert).not.toHaveBeenCalled();
  expect(await loader(args(new Request(origin+onboarding)))).toMatchObject({event:null});
 });
 it("requires confirmation, preserves first-time event destination, and validates origin",async()=>{
  const m=setup();
  expect(await loader(args(new Request(origin+onboarding)))).toEqual({mode:"participant",name:"Test participant",event:slug});
  function post(value:string,from=origin){return args(new Request(origin+onboarding,{method:"POST",headers:{Origin:from,"Content-Type":"application/x-www-form-urlencoded"},body:"adult="+value}));}
  expect((await action(post("yes","https://evil.example"))).status).toBe(403);
  expect((await action(post("no"))).status).toBe(400);expect(m.rpc).not.toHaveBeenCalled();
  const response=await action(post("yes"));expect(response.headers.get("Location")).toBe("/events/"+slug);expect(m.rpc).toHaveBeenCalledExactlyOnceWith("attest_my_adult_status",{p_confirm:true});
 });
 it("already-attested students go straight to event, but professional accounts do not",async()=>{
  setup({adult_attestations:{adult_confirmed:true,policy_version:"adult-18-v1"}});
  try{await loader(args(new Request(origin+onboarding)));expect.fail("redirect expected");}catch(e){expect((e as Response).headers.get("Location")).toBe("/events/"+slug);}
  setup({identity_kind:"sponsor",adult_attestations:{adult_confirmed:true,policy_version:"adult-18-v1"}});
  try{await loader(args(new Request(origin+onboarding)));expect.fail("redirect expected");}catch(e){expect((e as Response).headers.get("Location")).toBe("/app");}
 });
});

import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {createMemoryRouter,RouterProvider} from "react-router";
import Login from "../../app/routes/login";
import EventDetail from "../../app/routes/events.$slug";
function renderRoute(path:string,component:()=>any,entry:string,loaderData?:unknown){
 const router=createMemoryRouter([{id:"test-route",path,Component:component}],{initialEntries:[entry],hydrationData:loaderData?{loaderData:{"test-route":loaderData}}:undefined});
 return renderToStaticMarkup(createElement(RouterProvider,{router}));
}
describe("actual event entry UI",()=>{
 it("renders a retry preserving the exact event in Google entry, but not the sponsor branch",()=>{
  const html=renderRoute("/login/:mode",Login,workspaceLoginPath("participant",slug,"callback"));
  expect(html).toContain("Sign-in didn’t finish");
  expect(html).toContain('href="/auth/login?mode=participant&amp;event='+slug+'"');
  expect(html).toContain('href="/login/sponsor"');
  expect(html).not.toContain('/login/sponsor?event=');
 });
 const now=Date.now(),event={title:"Synthetic event",id:"event-id",slug,mode:"online",timezone:"UTC",capacity:5,team_min:1,team_max:3,starts_at:new Date(now+60000).toISOString(),ends_at:new Date(now+120000).toISOString(),registration_opens_at:new Date(now-60000).toISOString(),registration_closes_at:new Date(now+30000).toISOString()};
 const data={now,event,registration:null,error:null,regError:null,signedIn:false,isOwner:false,isSponsor:false,participantEligible:false,needsAdultConfirmation:false,workspace:null};
 const eventHtml=(x:Record<string,unknown>)=>renderRoute("/events/:slug",EventDetail,"/events/"+slug,{...data,...x});
 it("renders contextual signup only when event registration is open",()=>{
  expect(eventHtml({})).toContain('href="/login/participant?event='+slug+'"');
  for(const closed of [{registration_closes_at:new Date(now-30000).toISOString()},{capacity:0}]){
   const html=eventHtml({event:{...event,...closed}});expect(html).toContain("Registration is not open");expect(html).not.toContain("Sign in to register");
  }
 });
 it("requires adult confirmation without offering a professional account registration",()=>{
  expect(eventHtml({signedIn:true,needsAdultConfirmation:true})).toContain('href="/onboarding?mode=participant&amp;event='+slug+'"');
  expect(eventHtml({signedIn:true})).not.toContain("Register for event");
 });
});
