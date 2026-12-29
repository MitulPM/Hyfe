import "../styles-carbon-event.css";
import {Link,useLoaderData,useActionData,useLocation} from "react-router";
import {ArrowUpRight,Plus} from "lucide-react";
import {getWorkspaceData} from "../server/queries/workspace";
import {chooseFocus,eventPhase,eventTrack} from "../domain/event-journey";
import {WorkspaceAccess} from "../components/workspace-access";
import {eventClockBoundaries,useServerClock} from "../components/use-server-clock";
import {loadWorkspaceApproval,requestWorkspaceApproval} from "../server/auth/approval";
import {PageContainer,PageHeader,Section,RecordList,RecordLink,DateTime} from "../components/patterns";
import {InlineError,EmptyState,Status} from "../components/ui/feedback";
export async function loader({request}:{request:Request}){const approval=await loadWorkspaceApproval(request,"organizer");const data=approval.allowed?await getWorkspaceData(request,["owned","notifications"]):null;return {approval,data,now:data?.now??Date.now()};}
export const action=({request}:{request:Request})=>requestWorkspaceApproval(request,"organizer");
export default function Organize(){
 const {approval,data,now:serverNow}=useLoaderData<typeof loader>(),action=useActionData() as {error?:string}|undefined,listView=useLocation().pathname==="/organize/events",now=useServerClock(serverNow,eventClockBoundaries(data?.owned??[]));
 const current=chooseFocus(data?.owned??[],now)??data?.owned.find(e=>!e.cancelled_at&&!e.published_at),sections=[{key:"active",label:"Published events"},{key:"draft",label:"Private drafts"},{key:"history",label:"Event history"}] as const;
 return <PageContainer className={listView?"carbon-event-page":"carbon-event-page carbon-role-home"} data-role-home={listView?undefined:"organizer"}><PageHeader title={listView?"My events":"Organizer workspace"} actions={approval.allowed&&<Link className={!listView&&current?"carbon-event-textlink":"ButtonTrigger"} to="/organize/events/new"><Plus size={17}/> Create event</Link>}/>
 {!approval.allowed?<WorkspaceAccess {...approval} mode="organizer" error={action?.error}/>:<>{data?.errors.owned?<InlineError title="Events unavailable" description="Refresh to try again."/>:data?.owned.length?<>
 {!listView&&current&&<Section title="Next action"><div className="carbon-event-lead" data-signal="primary"><Status label={eventPhase(current,now)} kind="info"/><h2>{current.title}</h2><DateTime value={current.starts_at} zone={current.timezone}/><div><Link className="ButtonTrigger" to={`/organize/events/${current.id}`}>{current.published_at?"Open event workspace":"Review draft"} <ArrowUpRight size={16}/></Link></div></div></Section>}
 {!listView&&<section className="carbon-portfolio" aria-label="Recent event portfolio">{sections.map(group=>{const count=data.owned.filter(e=>eventTrack(e,now)===group.key).length;return <div key={group.key}><strong>{count}</strong><span>{group.label}</span></div>})}<p>Recent events{data.owned.length===50?" · up to 50 loaded":""}</p></section>}
 {sections.map(group=>{const events=data.owned.filter(e=>eventTrack(e,now)===group.key);return events.length?<Section title={group.label} key={group.key}><RecordList label={group.label} items={events} getKey={e=>e.id} renderItem={e=><div className="carbon-event-row"><div><RecordLink to={`/organize/events/${e.id}`}>{e.title}</RecordLink><p className="carbon-event-meta">{eventPhase(e,now)}</p></div><DateTime value={e.starts_at} zone={e.timezone}/><div className="carbon-event-actions">{!e.cancelled_at&&!e.published_at?<Link className="carbon-event-textlink" to={`/organize/events/${e.id}/edit`}>Edit draft</Link>:e.published_at&&!e.cancelled_at?<Link className="carbon-event-textlink" to={`/events/${e.slug}`}>Public event <ArrowUpRight size={14}/></Link>:<Status label="History retained" kind="neutral"/>}</div></div>}/></Section>:null})}
 {data.owned.length===50&&<p className="carbon-event-meta">Showing up to 50 recent events.</p>}</>:<EmptyState kind="new" title="No events yet" description="Create a private draft first. Publish only when ready."/>}
 {!listView&&data?.unread!==null&&!!data?.unread&&<Section title="Inbox"><Link to="/notifications?workspace=organizer">{data.unread} unread updates</Link></Section>}
 </>}</PageContainer>
}
