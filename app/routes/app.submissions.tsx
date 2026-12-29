import "../styles-carbon-execution.css";
import {PageHeader} from "../components/patterns";
import {useLoaderData} from "react-router";
import {Code2, CalendarDays} from "lucide-react";
import {createClient} from "../server/db/supabase/server";
import {getWorkspaceData} from "../server/queries/workspace";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {Notice, Row} from "../components/workspace-ui";
import {submissionWindowAvailable, formatMilestone} from "../domain/event-journey";
import {useServerClock} from "../components/use-server-clock";
export async function loader({request}:{request:Request}){
 await requireWorkspaceMode(request,"participant");const data=await getWorkspaceData(request,["teams"]);
 if(!data.teams.length||data.errors.teams)return {teams:data.teams,submissions:[],unavailable:data.errors.teams,history:[],historyError:false,moreHistory:false,now:data.now};
 const db=createClient(request),ids=data.teams.map(t=>t.id);
 const [result,history]=await Promise.all([
 db.from("submissions").select("id,title,status,team_id,event_id").in("team_id",ids).in("status",["draft","submitted"]).limit(50),
 db.from("submissions").select("id,title,status,team_id,event_id").in("team_id",ids).eq("status","withdrawn").order("updated_at",{ascending:false}).order("id",{ascending:false}).limit(51)
 ]);
 return {teams:data.teams,submissions:result.data??[],unavailable:!!result.error,history:(history.data??[]).slice(0,50),historyError:!!history.error,moreHistory:(history.data??[]).length>50,now:data.now};
}
export default function Projects(){
 const d=useLoaderData<typeof loader>(),now=useServerClock(d.now,d.teams.map(t=>t.events?.submission_deadline));
 const active=d.submissions.filter(s=>s.status==="draft"||s.status==="submitted"),history=d.history??d.submissions.filter(s=>s.status==="withdrawn");
 return <section className="dashboard carbon-execution"><PageHeader title="Your projects" description="Resume your team’s work or review past submissions."/>
 <section className="overview-section"><header><h2>Team projects</h2></header><div className="carbon-execution-list">{d.unavailable?<Notice title="Projects couldn’t load" description="Refresh to retrieve your team and project records."/>:!d.teams.length?<Notice title="A project starts with a team" description="Join an event and form or accept a team before starting a submission." href="/teams" label="Your teams" icon={Code2}/>:d.teams.map(t=>{
 const item=active.find(s=>s.team_id===t.id&&s.event_id===t.event_id),e=t.events,open=!!e&&submissionWindowAvailable(e,now);
 return item?<Row key={t.id} title={item.title} detail={item.status==="submitted"?"Submitted · view receipt":open?`Draft · due ${formatMilestone(e?.submission_deadline??null,e?.timezone)}`:"Draft · submissions closed"} to={`/submissions/${item.id}`} icon={Code2}/>:open?<Row key={t.id} title={t.name} detail="No draft yet · create project" to={`/submissions/create?event=${t.event_id}&team=${t.id}`} icon={Code2}/>:<Row key={t.id} title={t.name} detail={e?"No project · submissions closed":"Event details unavailable"} to={`/app/events/${t.event_id}`} icon={CalendarDays}/>;
 })}</div></section>
 {d.historyError?<p className="settings-error" role="alert">Withdrawn project history could not load.</p>:history.length>0&&<section className="overview-section mt-6"><header><h2>Withdrawn projects</h2></header><div className="carbon-execution-list">{history.map(s=><Row key={s.id} title={s.title} detail="Withdrawn · retained history" to={`/submissions/${s.id}`} icon={Code2}/>)}</div>{d.moreHistory&&<p className="settings-caption">Showing the latest 50 withdrawn projects.</p>}</section>}
 {d.teams.length===50&&<p className="settings-caption">Showing up to 50 active team memberships.</p>}
 </section>;
}
