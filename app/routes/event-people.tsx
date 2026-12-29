import {Form,Link,useLoaderData,useNavigation,type LoaderFunctionArgs} from "react-router";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {createClient} from "../server/db/supabase/server";
import {Heading,Notice} from "../components/workspace-ui";
import {EventNavigation} from "../components/event-navigation";
import {UsersRound,Search,ArrowLeft,ArrowRight} from "lucide-react";
import {z} from "zod";
import {rosterSchema,parseRoster,rosterHref,eventOperationsSchema,rosterPageSize} from "../domain/event-operations";
import {useEffect,useState} from "react";
export async function loader({request,params}:LoaderFunctionArgs){
 const auth=await requireWorkspaceMode(request,"organizer"),db=createClient(request);
 if(!z.string().uuid().safeParse(params.eventId).success)throw new Response("Event not found",{status:404});
 const {data:event,error}=await db.from("events").select("id,title,judging_enabled").eq("id",params.eventId).eq("owner_id",auth.user!.id).maybeSingle();
 if(error||!event)throw new Response("Event not found",{status:404});
 const filters=parseRoster(new URL(request.url).searchParams);
 const [page,summary]=await Promise.all([db.rpc("list_my_event_people_page",{p_event:event.id,p_query:filters.q,p_status:filters.status,p_page:filters.page}),db.rpc("my_event_operations_summary",{p_event:event.id})]);
 const people=rosterSchema.safeParse(page.data),ops=eventOperationsSchema.safeParse(summary.data);
 return {event,filters,roster:people.success&&!page.error?people.data:null,summary:ops.success&&!summary.error?ops.data:null};
}
export default function EventPeople(){
 const {event,roster,summary,filters}=useLoaderData<typeof loader>(),pending=useNavigation().state!=="idle";
 const [query,setQuery]=useState(filters.q),[status,setStatus]=useState(filters.status);
 useEffect(()=>{setQuery(filters.q);setStatus(filters.status)},[filters.q,filters.status]);
 const filtered=filters.q!==""||filters.status!=="all";const count=roster?.total??null,first=count===0?0:(filters.page-1)*rosterPageSize+1,last=roster?Math.min(count??0,(filters.page-1)*rosterPageSize+roster.rows.length):0;
 return <section className="dashboard"><EventNavigation eventId={event.id} owner judging={event.judging_enabled} active="people"/><Heading title="People" description={event.title}/>
 <div className="event-summary-strip"><div><b>{summary?.registrations_active??"—"}</b><span>Active registrations</span></div><div><b>{summary?.participants_without_team??"—"}</b><span>Without a team</span></div><div><b>{summary?.registrations_cancelled??"—"}</b><span>Cancelled records</span></div></div>
 <Form method="get" className="roster-query"><div><label htmlFor="roster-search">Find participant</label><div className="discovery-input"><Search size={16}/><input id="roster-search" name="q" value={query} onChange={e=>setQuery(e.target.value)} maxLength={100} placeholder="Participant name"/></div></div><div><label htmlFor="roster-status">Status</label><select id="roster-status" name="status" value={status} onChange={e=>setStatus(e.target.value as typeof status)}><option value="all">All registrations</option><option value="registered">Registered</option><option value="without_team">Without a team</option><option value="cancelled">Cancelled</option></select></div><button className="workspace-secondary" disabled={pending}>Apply filters</button>{filtered&&<Link className="workspace-back" to={rosterHref(event.id,{q:"",status:"all",page:1})}>Clear filters</Link>}</Form>
 <section className="overview-section" aria-busy={pending}><header><h2>Registration roster</h2><span className="settings-caption">{count===null?"Count unavailable":roster?.rows.length?first+"–"+last+" of "+count:count>0?"No records on this page":"0 records"}</span></header><p className="settings-caption">Registration records are not attendance.</p>
 {!roster?<Notice title="Roster unavailable" description="Refresh to try again."/>:!roster.rows.length?<Notice icon={UsersRound} title={filtered?"No matching participants":filters.page>1?"No more records":"No registrations yet"} description={filtered?"Try a different name or status.":"Participants appear here when they register."}/>:<div className="overview-list">{roster.rows.map(r=><div key={r.registration_id} className="dash-row roster-row"><span className="dash-row-icon"><UsersRound size={20}/></span><span><strong>{r.display_name}</strong><small>{new Date(r.registered_at).toLocaleDateString()} · {r.status==="cancelled"?"Cancelled":r.team_name??"No team yet"}</small></span>{r.team_id?<Link to={"/teams/"+r.team_id+"?workspace=organizer"} className="workspace-secondary">View team</Link>:<span className="settings-role">{r.status==="cancelled"?"Cancelled":"Registered"}</span>}</div>)}</div>}
 {(filters.page>1||(count!==null&&last<count))&&<nav className="workspace-pager" aria-label="Roster pages">{filters.page>1?<Link className="workspace-secondary" to={rosterHref(event.id,filters,filters.page-1)}><ArrowLeft size={16}/>Previous</Link>:<span/>}<span>Page {filters.page}</span>{count!==null&&last<count&&filters.page<500?<Link className="workspace-secondary" to={rosterHref(event.id,filters,filters.page+1)}>Next<ArrowRight size={16}/></Link>:<span/>}</nav>}</section>
 </section>
}
