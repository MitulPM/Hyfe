import "../styles-workspace-base.css";
import "../styles-workspace.css";
import {Form,Link,redirect,useActionData,useLoaderData,useNavigation,type ActionFunctionArgs} from "react-router";
import {getCurrentUser,hasRole} from "../server/auth";
import {createClient} from "../server/db/supabase/server";
import {useReceiptForm} from "../components/use-receipt-form";
import {Heading,Notice} from "../components/workspace-ui";
import {z} from "zod";
import {modeHref} from "../domain/workspace-mode";
import {supportCategories as categories,supportFilters,supportHref,supportCursorFilter,supportPage,supportPageSize,type SupportCursor} from "../domain/support-queue";
import {ArrowDown,ArrowUp,Inbox,ShieldCheck} from "lucide-react";

export const meta=()=>[{title:"Support | Hyfe"},{name:"robots",content:"noindex,nofollow"}];
export const headers=()=>({"Cache-Control":"private, no-store"});
const ticketSchema=z.object({id:z.string().uuid(),category:z.string(),body:z.string(),state:z.string(),created_at:z.string(),reporter_id:z.string().uuid(),support_resolutions:z.object({response:z.string()}).nullable(),moderation_reports:z.object({message_excerpt:z.string()}).nullable()});
type Ticket=z.infer<typeof ticketSchema>;
type Block={user_id:string;display_name:string;created_at:string};

export async function loader({request}:ActionFunctionArgs){
 const selectedCategory=new URL(request.url).searchParams.get("category")==="privacy"?"privacy":"event";
 const auth=await getCurrentUser(request);
 if(!auth.user||!auth.profile)return {selectedCategory,signedIn:false,settingsHref:"/",operator:false,tickets:[] as Ticket[],queue:[] as Ticket[],blocks:[] as Block[],blockError:false,error:false,queueError:false,filters:supportFilters(new URLSearchParams(),false),mineNext:null as SupportCursor|null,queueNext:null as SupportCursor|null,requestKey:crypto.randomUUID()};
 const db=createClient(request),operator=hasRole(auth.profile,"operator"),filters=supportFilters(new URL(request.url).searchParams,operator);
 const base=()=>db.from("support_requests").select("id,category,body,state,created_at,reporter_id,support_resolutions(response),moderation_reports(message_excerpt)");
 const cursorFilter=supportCursorFilter(filters.mine,false),queueFilter=supportCursorFilter(filters.queue,filters.state==="open");
 let mineQuery=base().eq("reporter_id",auth.user.id).order("created_at",{ascending:false}).order("id",{ascending:false}).limit(supportPageSize+1);
 if(cursorFilter)mineQuery=mineQuery.or(cursorFilter);
 let queueQuery=base().neq("reporter_id",auth.user.id).eq("state",filters.state).order("created_at",{ascending:filters.state==="open"}).order("id",{ascending:filters.state==="open"}).limit(supportPageSize+1);
 if(filters.category!=="all")queueQuery=queueQuery.eq("category",filters.category);
 if(queueFilter)queueQuery=queueQuery.or(queueFilter);
 const [mine,blocks,queue]=await Promise.all([mineQuery,db.rpc("list_my_blocked_users"),operator?queueQuery:{data:[],error:null}]);
 const tickets=z.array(ticketSchema).safeParse(mine.data??[]),pending=z.array(ticketSchema).safeParse(queue.data??[]);
 const ownPage=supportPage(tickets.success?tickets.data:[]),queuePage=supportPage(pending.success?pending.data:[]);
 return {selectedCategory,signedIn:true,settingsHref:modeHref("/app/settings",auth.profile.identity_kind==="recruiter"?"recruiter":auth.profile.identity_kind==="sponsor"?"sponsor":"participant"),operator,blocks:(blocks.data??[]) as Block[],blockError:!!blocks.error,tickets:ownPage.items,queue:queuePage.items,error:!!(mine.error||!tickets.success),queueError:!!(queue.error||!pending.success),filters,mineNext:ownPage.next,queueNext:queuePage.next,requestKey:crypto.randomUUID()};
}
export async function action({request}:ActionFunctionArgs){
 const auth=await getCurrentUser(request);if(!auth.user||!auth.profile)throw redirect("/login");
 const form=Object.fromEntries((await request.formData()).entries()),db=createClient(request);
 if(form.intent==="unblock"){
 const target=z.string().uuid().safeParse(form.target);if(!target.success)return Response.json({error:"Member unavailable"},{status:400});
 const {error}=await db.rpc("unblock_my_user",{p_target:target.data});if(error)return Response.json({error:error.message},{status:400});
 }else if(form.intent==="resolve"){
  if(!hasRole(auth.profile,"operator"))throw new Response("Not found",{status:404});
  const v=z.object({request_id:z.string().uuid(),response:z.string().trim().min(1).max(1000)}).safeParse(form);
  if(!v.success)return Response.json({error:"Provide a response."},{status:400});
  const {error}=await db.rpc("resolve_support_request",{p_request:v.data.request_id,p_response:v.data.response});
  if(error)return Response.json({error:error.message},{status:400});
 }else{
  const v=z.object({request_key:z.string().uuid(),category:z.enum(["event","safety","access","privacy","other"]),body:z.string().trim().min(1).max(2000)}).safeParse(form);
  if(!v.success)return Response.json({error:"Choose a category and describe the issue."},{status:400});
  const {error}=await db.rpc("submit_my_support_request",{p_key:v.data.request_key,p_category:v.data.category,p_body:v.data.body});
  if(error)return Response.json({error:error.message},{status:400});
 }
 const filters=supportFilters(new URL(request.url).searchParams,hasRole(auth.profile,"operator"));
 return redirect(form.intent==="resolve"?supportHref(filters,{queue:null},"operator-queue"):form.intent==="unblock"?supportHref(filters):supportHref(filters,{mine:null},"requests"));
}
export default function Support(){
 const d=useLoaderData<typeof loader>(),a=useActionData() as {error?:string}|undefined,busy=useNavigation().state!=="idle";const supportForm=useReceiptForm(d.requestKey,a?.error);
 const filters=d.filters??supportFilters(new URLSearchParams(),d.operator);
 return <div className="hyfe-product-theme min-h-screen px-4 pb-12"><section className="dashboard" style={{maxWidth:768}}>
 <Link to={d.settingsHref} className="workspace-back">← {d.signedIn?"Settings":"Hyfe"}</Link>
 <Heading title="Support" description="Tell us what went wrong. Requests are private to you and authorized support operators."/>
 {a?.error&&<p role="alert" className="settings-error">{a.error}</p>}
 {!d.signedIn?<Notice title="Sign in to send a request" description="You can check your request and any response here." href="/login" label="Sign in"/>:<>
 <section className="dash-panel mb-6"><h2>New request</h2><Form method="post" {...supportForm} className="settings-form">
 <input type="hidden" name="request_key" value={d.requestKey}/><label htmlFor="category">What is this about?</label><select name="category" id="category" defaultValue={d.selectedCategory} required>{Object.entries(categories).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
 <label htmlFor="body">Describe the issue</label><textarea name="body" id="body" rows={4} required maxLength={2000} placeholder="Include relevant event details; avoid passwords or sensitive documents."/><button className="ButtonTrigger" disabled={busy}>Send request</button></Form></section>
 <section className="dash-panel mb-6"><h2>Blocked accounts</h2><p className="settings-caption">These accounts cannot start new interactions with you. Unblocking restores the ability to interact, not any previous permissions.</p>{d.blockError?<p role="alert">Unable to load blocks.</p>:!d.blocks.length?<p className="settings-caption">No blocked accounts.</p>:d.blocks.map(b=><div key={b.user_id} className="border-t border-border py-3 flex flex-wrap items-center justify-between gap-2"><b>{b.display_name}</b><Form method="post"><input type="hidden" name="intent" value="unblock"/><input type="hidden" name="target" value={b.user_id}/><button className="workspace-secondary" disabled={busy}>Unblock {b.display_name}</button></Form></div>)}</section>
 <h2 id="requests" className="text-lg font-semibold mb-3 scroll-mt-4">Your requests</h2>{d.error?<Notice title="Requests unavailable" description="Refresh to retry."/>:!d.tickets.length?<Notice title={filters.mine?"No older requests":"No requests yet"} description={filters.mine?"Return to your newest requests.":"Your submitted requests and responses will appear here."}/>:d.tickets.map(t=><section className="dash-panel mb-3" key={t.id}><p className="feature-caption">{t.state} · {categories[t.category as keyof typeof categories]}</p><p className="whitespace-pre-wrap break-words">{t.body}</p>{t.moderation_reports&&<p className="settings-caption">Reported message: {t.moderation_reports.message_excerpt}</p>}{t.support_resolutions&&<p className="mt-3 border-t border-border pt-3 whitespace-pre-wrap">{t.support_resolutions.response}</p>}</section>)}
 {(filters.mine||d.mineNext)&&<nav className="workspace-pager" aria-label="Your request history">{filters.mine?<Link className="workspace-secondary" to={supportHref(filters,{mine:null},"requests")}><ArrowUp size={16}/> Newest requests</Link>:<span/>}{d.mineNext?<Link className="workspace-secondary" to={supportHref(filters,{mine:d.mineNext},"requests")}>Older requests <ArrowDown size={16}/></Link>:<span/>}</nav>}
 {d.operator&&<section id="operator-queue" className="mt-8 scroll-mt-4"><div className="flex items-start justify-between flex-wrap gap-2 mb-3"><div><p className="feature-caption inline-flex gap-2 items-center"><ShieldCheck size={14}/> Operator only</p><h2 className="text-xl font-semibold">Operator queue</h2><p className="settings-caption">Triage open requests oldest first. Review resolved decisions without changing them.</p></div><Link className="workspace-secondary" to="/app/settings/approvals">Access reviews</Link></div>
 <nav className="inbox-tabs" aria-label="Support queue status">{(["open","resolved"] as const).map(state=><Link key={state} aria-current={filters.state===state?"page":undefined} to={supportHref(filters,{state,queue:null},"operator-queue")}>{state==="open"?"Open":"Resolved"}</Link>)}</nav>
 <nav className="flex flex-wrap gap-2 mb-4" aria-label="Support queue category">{(["all",...Object.keys(categories)] as Array<keyof typeof categories|"all">).map(category=><Link key={category} className={filters.category===category?"workspace-secondary support-filter-active":"workspace-secondary"} aria-current={filters.category===category?"page":undefined} to={supportHref(filters,{category,queue:null},"operator-queue")}>{category==="all"?"All categories":categories[category]}</Link>)}</nav>
 {d.queueError?<Notice title="Operator queue unavailable" description="Refresh to retry. No request has been resolved."/>:!d.queue.length?<Notice title={filters.queue?"No further requests":filters.state==="open"?"No open requests":"No resolved requests"} description={filters.queue?"Return to the beginning of this queue.":"There are no matching requests."} icon={Inbox}/>:d.queue.map(t=><section className="dash-panel mb-3" key={t.id}><p className="feature-caption">{categories[t.category as keyof typeof categories]} · <time dateTime={t.created_at}>{new Date(t.created_at).toLocaleString()}</time></p><p className="whitespace-pre-wrap break-words">{t.body}</p>{t.moderation_reports&&<><blockquote className="border-l-2 border-border pl-3 mt-3 whitespace-pre-wrap break-words">{t.moderation_reports.message_excerpt}</blockquote>{t.state==="open"&&<Link className="workspace-secondary mt-3 inline-flex" to={"/app/settings/approvals?report="+t.id}>Review reported account</Link>}</>}{t.state==="resolved"?<p className="mt-3 border-t border-border pt-3 whitespace-pre-wrap break-words">{t.support_resolutions?.response??"Resolution response unavailable."}</p>:<Form method="post" className="settings-form"><input type="hidden" name="intent" value="resolve"/><input type="hidden" name="request_id" value={t.id}/><label htmlFor={"response-"+t.id}>Response to requester</label><textarea required maxLength={1000} id={"response-"+t.id} name="response"/><button className="workspace-secondary" disabled={busy}>Resolve request</button></Form>}</section>)}
 {(filters.queue||d.queueNext)&&<nav className="workspace-pager" aria-label="Operator queue pages">{filters.queue?<Link className="workspace-secondary" to={supportHref(filters,{queue:null},"operator-queue")}><ArrowUp size={16}/> First requests</Link>:<span/>}{d.queueNext?<Link className="workspace-secondary" to={supportHref(filters,{queue:d.queueNext},"operator-queue")}>More requests <ArrowDown size={16}/></Link>:<span/>}</nav>}</section>}
 </>}
 </section></div>
}
