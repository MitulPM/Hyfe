import "../styles-carbon-event.css";
import {Link,useLoaderData} from "react-router";
import {ArrowUpRight} from "lucide-react";
import {participantFocus,type ProjectFocus} from "../domain/workspace-focus";
import {getWorkspaceData} from "../server/queries/workspace";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {createClient} from "../server/db/supabase/server";
import {inviteInboxSchema} from "../domain/team-invitations";
import {chooseFocus,eventPhase,eventMilestones,eventTrack} from "../domain/event-journey";
import {eventClockBoundaries,useServerClock} from "../components/use-server-clock";
import {PageContainer,PageHeader,Section,RecordList,RecordLink,DateTime,TaskFocus,TaskList} from "../components/patterns";
import {InlineError,Status} from "../components/ui/feedback";

export type DashboardData=Awaited<ReturnType<typeof getWorkspaceData>>&{pendingInvite?:{id:string;team_name:string;event_title:string}|null;invitationsUnavailable?:boolean;projects?:ProjectFocus[];projectsUnavailable?:boolean;updates?:{id:string;event_id:string;title:string;created_at:string}[];updatesUnavailable?:boolean};
export const loader=async({request}:{request:Request}):Promise<DashboardData>=>{
 await requireWorkspaceMode(request,"participant");
 const [data,invites]=await Promise.all([getWorkspaceData(request,["events","teams","judges","notifications"]),createClient(request).rpc("my_team_invitation_inbox",{p_view:"incoming",p_page:1,p_team:null})]);
 const parsed=inviteInboxSchema.safeParse(invites.data);
 const pendingInvite=parsed.success&&!invites.error?parsed.data.rows.find(r=>r.status==="pending"&&r.direction==="received")??null:null;
 const eventIds=data.registered.filter(r=>r.events).map(r=>r.event_id),teamIds=data.teams.map(t=>t.id),db=createClient(request);
 const [projects,updates]=await Promise.all([teamIds.length&&!data.errors.teams?db.from("submissions").select("id,title,status,team_id,event_id").in("team_id",teamIds).in("status",["draft","submitted"]).limit(50):{data:[],error:null},eventIds.length&&!data.errors.events?db.from("event_announcements").select("id,event_id,title,created_at").in("event_id",eventIds).order("created_at",{ascending:false}).limit(3):{data:[],error:null}]);
 return {...data,pendingInvite,invitationsUnavailable:!!invites.error||!parsed.success,projects:projects.data??[],projectsUnavailable:!!projects.error,updates:updates.data??[],updatesUnavailable:!!updates.error};
};
export function DashboardView({data}:{data:DashboardData}){
 const registered=data.registered.flatMap(r=>r.events?[r.events]:[]),now=useServerClock(data.now,eventClockBoundaries(registered)),current=chooseFocus(registered,now);
 const name=data.name.trim().split(/\s+/)[0]||"there",team=current&&!data.errors.teams?data.teams.find(t=>t.event_id===current.id):undefined,next=current?eventMilestones(current,now).find(m=>(m.state==="active"||m.state==="upcoming")&&["Event starts","Projects due","Event ends"].includes(m.label)):undefined;
 const remaining=registered.filter(e=>e.id!==current?.id&&eventTrack(e,now)==="active"),history=registered.filter(e=>eventTrack(e,now)==="history");
 const invitation=data.pendingInvite;
 const project=current&&team?data.projects?.find(p=>p.event_id===current.id&&p.team_id===team.id):undefined;
 const lead=invitation?{label:"Review invitation",to:"/invites?invite="+invitation.id}:current?participantFocus({event:current,team,project,projectError:!!data.projectsUnavailable,teamError:!!data.errors.teams,now}):history.length?{label:"View event history",to:"/app/events"}:{label:"Find a hackathon",to:"/events"};
 const updateItems=(data.updates??[]).flatMap(u=>{const e=registered.find(e=>e.id===u.event_id);return e?[{id:u.id,title:u.title,detail:e.title,meta:<DateTime value={u.created_at} zone={e.timezone}/>,to:`/app/events/${u.event_id}/updates?update=${u.id}`}]:[]});
 const eventList=(list:typeof registered)=><RecordList label="Events" items={list} getKey={e=>e.id} renderItem={e=><div className="carbon-event-row"><RecordLink to={`/app/events/${e.id}`}>{e.title}</RecordLink><span className="carbon-event-meta"><DateTime value={e.starts_at} zone={e.timezone}/></span><Status label={eventPhase(e,now)} kind={e.cancelled_at?"warning":"neutral"}/></div>}/>;
 return <PageContainer className="carbon-event-page carbon-role-home task-workspace" data-role-home="participant"><PageHeader title={`Welcome, ${name}.`} description="Your hackathons and what comes next." actions={<Link className="carbon-event-textlink" to="/events">Discover events <ArrowUpRight size={15}/></Link>}/>
 {data.errors.events&&<InlineError title="Registrations unavailable" description="Refresh to retrieve your events."/>}{(!data.errors.events||invitation)&&<>
 <TaskFocus title={invitation?invitation.team_name:current?current.title:history.length?"Your event history":"You’re not registered for an event yet"} context={invitation?<Status label="Team invitation" kind="info"/>:current?<><Status label={eventPhase(current,now)} kind="info"/><span>{current.city||"Location not set"} · {current.mode.replaceAll("_"," ")}</span></>:undefined} action={lead}>
 {invitation?<p>{invitation.event_title}</p>:current?<>{data.errors.teams?<InlineError title="Team status unavailable"/>:team?<p><strong>{team.name}</strong>{project?` · ${project.title} (${project.status})`:data.projectsUnavailable?" · Project status unavailable":""}</p>:<p>No team yet.</p>}{next&&<p>{next.label} · <DateTime value={next.date} zone={current.timezone}/></p>}</>:<p>{history.length?"Review your past events or find another to join.":"Explore published events by schedule, format and eligibility."}</p>}
 </TaskFocus>
 <div className="task-work-grid"><div>{current&&<Section title="Your hackathon schedule" className="carbon-role-schedule"><ol className="carbon-milestone-strip" aria-label="Event schedule">{eventMilestones(current,now).map(m=><li key={m.label} data-state={m.state}><strong>{m.label}</strong><span><DateTime value={m.date} zone={current.timezone} withTime={false}/></span><small>{m.state==="done"?"Passed":m.state==="active"?"Next":m.state==="upcoming"?"Upcoming":"Not set"}</small></li>)}</ol></Section>}
 {current&&<TaskList title="Your work" items={[...(team?[{id:"team",title:team.name,detail:"Team workspace",to:`/teams/${team.id}`}]:[]),...(project?[{id:"project",title:project.title,detail:project.status==="submitted"?"Submitted · receipt available":"Draft",to:`/submissions/${project.id}`}]:[]),{id:"event",title:"Open workspace",detail:"Schedule, updates and outcomes",to:`/app/events/${current.id}`}]} empty="No active work."/>}
 {remaining.length>0&&<Section title="Other current events">{eventList(remaining)}</Section>}{history.length>0&&<Section title="Event history" actions={<Link to="/app/events">View all events</Link>}>{eventList(history.slice(0,3))}</Section>}</div>
 <aside aria-label="Your attention queue">{data.invitationsUnavailable&&<InlineError title="Invitations unavailable" action={<Link to="/invites">View invitations</Link>}/>}
 {data.updatesUnavailable?<InlineError title="Event updates unavailable" action={<Link to="/notifications">View notifications</Link>}/>:<TaskList title="Latest event updates" items={updateItems} action={<Link to="/notifications">{data.unread===null?"Inbox":data.unread>0?`${data.unread} unread · Inbox`:"Inbox"}</Link>} empty="No recent updates from your events."/>}
 {data.unread===null&&<InlineError title="Unread count unavailable" action={<Link to="/notifications">View inbox</Link>}/>}
 {data.errors.judges?<InlineError title="Judging invitations unavailable"/>:data.judges.length>0&&<TaskList title="Judging" items={data.judges.map(j=>({id:j.id,title:j.events?.title??"Event invitation",detail:j.status,to:"/app/judging"}))}/>}</aside></div></>}</PageContainer>
}
export default function Dashboard(){return <DashboardView data={useLoaderData<typeof loader>()}/>;}
