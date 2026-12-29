import {Link,useLoaderData} from "react-router";
import {CalendarDays} from "lucide-react";
import {getWorkspaceData} from "../server/queries/workspace";
import {Heading,Notice,Row,eventDetail} from "../components/workspace-ui";
import {eventPhase,eventTrack} from "../domain/event-journey";
import {eventClockBoundaries,useServerClock} from "../components/use-server-clock";
export const loader=({request}:{request:Request})=>getWorkspaceData(request,["events"]);
export default function MyEvents(){
 const d=useLoaderData<typeof loader>();
 const rows=d.registered.flatMap(r=>r.events?[r.events]:[]),now=useServerClock(d.now,eventClockBoundaries(rows)),active=rows.filter(e=>eventTrack(e,now)==="active"),history=rows.filter(e=>eventTrack(e,now)==="history");
 const list=(items:typeof rows)=><div className="dash-panel">{items.map(e=><Row key={e.id} title={e.title} detail={eventPhase(e,now)+" · "+eventDetail(e)} to={`/app/events/${e.id}`} icon={CalendarDays}/>)}</div>;
 return <section className="dashboard"><Heading title="My events" description="Your registrations and event workspaces, all in one place." action={<Link className="ButtonTrigger" to="/events">Explore events</Link>}/>
 {d.errors.events?<Notice title="We couldn’t load your registrations" description="Refresh the page to try again."/>:!d.registered.length?<Notice title="No events yet" description="Register for an event and return here to build with your team." href="/events" label="Find a hackathon" icon={CalendarDays}/>:<>
 <section className="overview-section"><header><h2>Current events</h2></header>{active.length?list(active):<Notice title="No current events" description="Find a new hackathon or revisit your history." href="/events" label="Explore events" icon={CalendarDays}/>}</section>
 {history.length>0&&<section className="overview-section mt-6"><header><h2>Event history</h2></header>{list(history)}</section>}
 {d.registered.some(r=>!r.events)&&<p className="settings-caption">Some event details are no longer available.</p>}
 {d.registered.length===50&&<p className="settings-caption">Showing up to 50 recent registrations.</p>}</>}</section>;
}
