import "../styles-carbon-event.css";
import {Link,useLoaderData} from "react-router";
import {ArrowUpRight} from "lucide-react";
import {getWorkspaceData} from "../server/queries/workspace";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {createClient} from "../server/db/supabase/server";
import {inviteInboxSchema} from "../domain/team-invitations";
import {chooseFocus,eventPhase,eventMilestones,teamFormationAvailable,eventTrack} from "../domain/event-journey";
import {eventClockBoundaries,useServerClock} from "../components/use-server-clock";
import {PageContainer,PageHeader,Section,Grid,RecordList,RecordLink,DateTime} from "../components/patterns";
import {InlineError,Status} from "../components/ui/feedback";

export type DashboardData=Awaited<ReturnType<typeof getWorkspaceData>>&{pendingInvite?:{id:string;team_name:string;event_title:string}|null;invitationsUnavailable?:boolean};
export const loader=async({request}:{request:Request}):Promise<DashboardData>=>{
 await requireWorkspaceMode(request,"participant");
 const [data,invites]=await Promise.all([getWorkspaceData(request,["events","teams","judges","notifications"]),createClient(request).rpc("my_team_invitation_inbox",{p_view:"incoming",p_page:1,p_team:null})]);
 const parsed=inviteInboxSchema.safeParse(invites.data);
 const pendingInvite=parsed.success&&!invites.error?parsed.data.rows.find(r=>r.status==="pending"&&r.direction==="received")??null:null;
 return {...data,pendingInvite,invitationsUnavailable:!!invites.error||!parsed.success};
};
export function DashboardView({data}:{data:DashboardData}){
 const registered=data.registered.flatMap(r=>r.events?[r.events]:[]),now=useServerClock(data.now,eventClockBoundaries(registered)),current=chooseFocus(registered,now);
 const name=data.name.trim().split(/\s+/)[0]||"there",team=current&&!data.errors.teams?data.teams.find(t=>t.event_id===current.id):undefined,next=current?eventMilestones(current,now).find(m=>m.state==="active"):undefined;
 const remaining=registered.filter(e=>e.id!==current?.id&&eventTrack(e,now)==="active"),history=registered.filter(e=>eventTrack(e,now)==="history");
 const invitation=data.pendingInvite,formTeam=!!current&&!team&&!data.errors.teams&&teamFormationAvailable(current,now);
 const hasRail=!!data.invitationsUnavailable||data.unread===null||!!data.unread||data.errors.judges||!!data.judges.length;
 const lead=invitation?{label:"Review invitation",to:"/invites?invite="+invitation.id}:current?{label:formTeam?"Form your team":"Open workspace",to:formTeam?`/teams/create?event=${current.id}`:`/app/events/${current.id}`}:history.length?{label:"View event history",to:"/app/events"}:{label:"Find a hackathon",to:"/events"};
 const eventList=(list:typeof registered)=><RecordList label="Events" items={list} getKey={e=>e.id} renderItem={e=><div className="carbon-event-row"><RecordLink to={`/app/events/${e.id}`}>{e.title}</RecordLink><span className="carbon-event-meta"><DateTime value={e.starts_at} zone={e.timezone}/></span><Status label={eventPhase(e,now)} kind={e.cancelled_at?"warning":"neutral"}/></div>}/>;
 return <PageContainer className="carbon-event-page carbon-role-home" data-role-home="participant"><PageHeader title={`Welcome, ${name}.`} />
 {data.errors.events&&<InlineError title="Registrations unavailable" description="Refresh to retrieve your events."/>}{(!data.errors.events||invitation)&&<Grid columns={hasRail?"attention":"equal"}>
 <div><Section title="Next action"><div className="carbon-event-lead" data-signal="primary">{invitation?<><Status label="Team invitation" kind="info"/><h2>{invitation.team_name}</h2><p>{invitation.event_title}</p></>:current?<><Status label={eventPhase(current,now)} kind="info"/><h2>{current.title}</h2><p className="carbon-event-meta">{current.city||"Location not set"} · {current.mode.replaceAll("_"," ")}</p>{data.errors.teams&&<InlineError title="Team status unavailable" description="Open your event workspace to retry."/>}{team&&<p>{team.name}</p>}{next&&<p>{next.label} · <DateTime value={next.date} zone={current.timezone}/></p>}</>:history.length?<h2>Your event history</h2>:<><h2>You’re not registered for an event yet</h2><p>Explore published events and join one that fits your schedule.</p></>}<div className="carbon-event-actions"><Link className="ButtonTrigger" to={lead.to}>{lead.label}<ArrowUpRight size={16}/></Link>{current&&<Link to="/events" className="carbon-event-textlink">Discover events <ArrowUpRight size={15}/></Link>}</div></div></Section>
 {current&&<Section title="Your hackathon schedule" className="carbon-role-schedule"><ol className="carbon-milestone-strip" aria-label="Event schedule">{eventMilestones(current,now).map(m=><li key={m.label} data-state={m.state}><strong>{m.label}</strong><span><DateTime value={m.date} zone={current.timezone} withTime={false}/></span><small>{m.state==="done"?"Passed":m.state==="active"?"Next":m.state==="upcoming"?"Upcoming":"Not set"}</small></li>)}</ol></Section>}
 {remaining.length>0&&<Section title="Other current events">{eventList(remaining)}</Section>}{history.length>0&&<Section title="Event history" actions={<Link to="/app/events">View all events</Link>}>{eventList(history.slice(0,3))}</Section>}</div>
 {hasRail&&<aside className="carbon-event-context">{data.invitationsUnavailable&&<InlineError title="Invitations unavailable" action={<Link to="/invites">View invitations</Link>}/>}
 {data.unread===null?<InlineError title="Updates unavailable" action={<Link to="/notifications">View updates</Link>}/>:data.unread>0&&<Section title="Unread updates"><Link to="/notifications">{data.unread} unread updates</Link></Section>}
 {data.errors.judges?<InlineError title="Judging invitations unavailable"/>:data.judges.length>0&&<Section title="Judging"><RecordList label="Judging assignments" items={data.judges} getKey={j=>j.id} renderItem={j=><RecordLink to="/app/judging">{j.events?.title??"Event invitation"} · {j.status}</RecordLink>}/></Section>}</aside>}
 </Grid>}</PageContainer>
}
export default function Dashboard(){return <DashboardView data={useLoaderData<typeof loader>()}/>;}
