import "../styles-carbon-event.css";
import {Form,Link,useLoaderData,useNavigation,type LoaderFunctionArgs} from "react-router";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {createClient} from "../server/db/supabase/server";
import {useEffect,useState} from "react";
import {PageContainer,PageHeader,Section,DataTable,RecordLink,Pager,DateTime,WorkStages} from "../components/patterns";
import {InlineError,EmptyState,Status} from "../components/ui/feedback";
import {Field} from "../components/ui/field";
import {Input,Select} from "../components/ui/input";
import {EventNavigation} from "../components/event-navigation";
import {z} from "zod";
import {rosterSchema,parseRoster,rosterHref,eventOperationsSchema,rosterPageSize} from "../domain/event-operations";
export async function loader({request,params}:LoaderFunctionArgs){
 const auth=await requireWorkspaceMode(request,"organizer"),db=createClient(request);
 if(!z.string().uuid().safeParse(params.eventId).success)throw new Response("Event not found",{status:404});
 const {data:event,error}=await db.from("events").select("id,title,judging_enabled,timezone").eq("id",params.eventId).eq("owner_id",auth.user!.id).maybeSingle();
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
 const filtered=filters.q!==""||filters.status!=="registered",count=roster?.total??null,first=count===0?0:(filters.page-1)*rosterPageSize+1,last=roster?Math.min(count??0,(filters.page-1)*rosterPageSize+roster.rows.length):0;
 return <PageContainer className="carbon-event-page"><EventNavigation eventId={event.id} owner judging={event.judging_enabled} active="people"/><PageHeader title="People" description={event.title}/>
 <WorkStages label="Registration views" items={[{label:"Active registrations",value:summary?.registrations_active??null,to:rosterHref(event.id,{q:"",status:"registered",page:1}),current:!filters.q&&filters.status==="registered"},{label:"Without a team",value:summary?.participants_without_team??null,to:rosterHref(event.id,{q:"",status:"without_team",page:1}),current:!filters.q&&filters.status==="without_team"},{label:"Cancelled records",value:summary?.registrations_cancelled??null,to:rosterHref(event.id,{q:"",status:"cancelled",page:1}),current:!filters.q&&filters.status==="cancelled"}]}/>
 <Form method="get" className="hyfe-pattern-toolbar"><div className="carbon-event-filter"><Field label="Find participant" id="roster-search"><Input name="q" value={query} onChange={e=>setQuery(e.target.value)} maxLength={100} placeholder="Participant name"/></Field><Field label="Status" id="roster-status"><Select name="status" value={status} onChange={e=>setStatus(e.target.value as typeof status)}><option value="all">All registrations</option><option value="registered">Registered</option><option value="without_team">Without a team</option><option value="cancelled">Cancelled</option></Select></Field></div><button className="ButtonTrigger" disabled={pending}>Apply filters</button>{filtered&&<Link className="carbon-event-textlink" to={rosterHref(event.id,{q:"",status:"registered",page:1})}>Clear filters</Link>}</Form>
 <div aria-busy={pending} className="mt-6"><Section title="Registration roster" description="Registration records are not attendance." actions={<span className="carbon-event-meta">{count===null?"Count unavailable":roster?.rows.length?first+"–"+last+" of "+count:count>0?"No records on this page":"0 records"}</span>}>
 {!roster?<InlineError title="Roster unavailable" description="Refresh to try again."/>:!roster.rows.length?<EmptyState kind={filtered?"filtered":filters.page>1?"exhausted":"new"} title={filtered?"No matching participants":filters.page>1?"No more records":"No registrations yet"} description={filtered?"Try a different name or status.":"Participants appear here when they register."}/>:<DataTable caption="Event participants" rows={roster.rows} getKey={r=>r.registration_id} pending={pending} columns={[{id:"name",label:"Participant",rowHeader:true,cell:r=>r.display_name},{id:"date",label:"Registered",cell:r=><DateTime value={r.registered_at} zone={event.timezone}/>},{id:"state",label:"Status",cell:r=><Status label={r.status==="cancelled"?"Cancelled":"Registered"} kind={r.status==="cancelled"?"neutral":"success"}/>},{id:"team",label:"Team",cell:r=>r.team_id?<div><p>{r.team_name??"Team"}</p><RecordLink to={"/teams/"+r.team_id+"?workspace=organizer"}>View team</RecordLink></div>:r.status==="cancelled"?"—":"No team yet"}]}/>}
 <Pager label="Roster pages" previous={filters.page>1?rosterHref(event.id,filters,filters.page-1):null} next={count!==null&&last<count&&filters.page<500?rosterHref(event.id,filters,filters.page+1):null} current={`Page ${filters.page}`}/></Section></div></PageContainer>
}
