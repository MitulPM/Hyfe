import "../styles-carbon-event.css";
import {Link,useLoaderData} from "react-router";
import {getWorkspaceData} from "../server/queries/workspace";
import {eventPhase,eventTrack} from "../domain/event-journey";
import {eventClockBoundaries,useServerClock} from "../components/use-server-clock";
import {PageContainer,PageHeader,Section,RecordList,RecordLink,DateTime} from "../components/patterns";
import {InlineError,EmptyState,Status} from "../components/ui/feedback";
export const loader=({request}:{request:Request})=>getWorkspaceData(request,["events"]);
export default function MyEvents(){
 const d=useLoaderData<typeof loader>(),rows=d.registered.flatMap(r=>r.events?[r.events]:[]),now=useServerClock(d.now,eventClockBoundaries(rows)),active=rows.filter(e=>eventTrack(e,now)==="active"),history=rows.filter(e=>eventTrack(e,now)==="history");
 const list=(items:typeof rows,label:string)=><RecordList label={label} items={items} getKey={e=>e.id} renderItem={e=><div className="carbon-event-row"><div><RecordLink to={`/app/events/${e.id}`}>{e.title}</RecordLink><div className="carbon-event-meta">{e.mode.replaceAll("_"," ")} · {e.city||"Location not set"}</div></div><DateTime value={e.starts_at} zone={e.timezone}/><Status label={eventPhase(e,now)} kind={e.cancelled_at?"warning":"neutral"}/></div>}/>;
 return <PageContainer className="carbon-event-page"><PageHeader title="My events" actions={<Link className="ButtonTrigger" to="/events">Explore events</Link>}/>
 {d.errors.events?<InlineError title="We couldn’t load your registrations" description="Refresh the page to try again."/>:!d.registered.length?<EmptyState kind="new" title="No events yet" description="Register for an event and return here to build with your team." action={<Link to="/events">Find a hackathon</Link>}/>:<>
 <Section title="Current events">{active.length?list(active,"Current events"):<EmptyState kind="no-permitted-work" title="No current events" description="Find a new hackathon or revisit your history."/>}</Section>
 {history.length>0&&<Section title="Event history">{list(history,"Event history")}</Section>}
 {d.registered.some(r=>!r.events)&&<p className="carbon-event-meta">Some event details are no longer available.</p>}
 {d.registered.length===50&&<p className="carbon-event-meta">Showing up to 50 recent registrations.</p>}</>}</PageContainer>;
}
