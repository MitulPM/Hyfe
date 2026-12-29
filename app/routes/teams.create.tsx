import {RouteForm} from "../components/route-form";
import {type ActionFunctionArgs,redirect,Link,useActionData,useLoaderData,useNavigation} from "react-router";
import {getWorkspaceData} from "../server/queries/workspace";
import {createTeam} from "../server/commands";
import {teamFormationAvailable} from "../domain/event-journey";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {Heading,Notice} from "../components/workspace-ui";
import {ArrowLeft,ArrowRight,UsersRound} from "lucide-react";
export const loader=async({request}:ActionFunctionArgs)=>{
 await requireWorkspaceMode(request,"participant");
 const d=await getWorkspaceData(request,["events","teams"]),now=d.now??Date.now();
 const error=d.errors.events||d.errors.teams;
 const events=error?[]:d.registered.flatMap(r=>r.events&&teamFormationAvailable(r.events,now)&&!d.teams.some(t=>t.event_id===r.event_id)?[r.events]:[]);
 const requested=new URL(request.url).searchParams.get("event")??"";
 return {events,selected:events.some(e=>e.id===requested)?requested:events.length===1?events[0].id:"",unavailable:error};
};
export const action=async({request}:ActionFunctionArgs)=>{
 await requireWorkspaceMode(request,"participant");
 const result=await createTeam(request,await request.formData());
 if(result.error)return Response.json({error:result.error,issues:result.issues},{status:400});
 return redirect(`/teams/${result.team!.id}`);
};
export default function CreateTeam(){
 const {events,selected,unavailable}=useLoaderData<typeof loader>(),pending=useNavigation().state!=="idle";
 const action=useActionData() as {error?:string;issues?:{fieldErrors?:Record<string,string[]>}}|undefined;
 return <section className="dashboard project-create"><Link to={selected?`/app/events/${selected}`:"/teams"} className="workspace-back"><ArrowLeft size={16}/> {selected?"Event workspace":"Your teams"}</Link>
 <Heading title="Create team" description="Bring your teammates together for one event."/>
 {unavailable?<Notice title="Your registrations couldn’t load" description="Refresh before choosing an event." icon={UsersRound}/>:!events.length?<Notice title="No eligible event yet" description="Register for an open hackathon, or open your current team. You can belong to one active team per event." href="/app/events" label="My events" icon={UsersRound}/>:<RouteForm method="post" className="project-draft-grid">
 <section className="dash-panel settings-form"><h2>Team details</h2>{action?.error&&<p className="settings-error" role="alert">{action.error}</p>}
 <label htmlFor="event_id">Event</label><select id="event_id" name="event_id" required defaultValue={selected}><option value="" disabled>Select a published event</option>{events.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select>
 <label htmlFor="field-name">Team name</label><input id="field-name" name="name" placeholder="e.g. Team Nebula" required maxLength={100} aria-invalid={!!action?.issues?.fieldErrors?.name}/>
 {action?.issues?.fieldErrors?.name&&<p className="settings-caption">{action.issues.fieldErrors.name.join(". ")}</p>}
 <button type="submit" className="ButtonTrigger" disabled={pending}>{pending?"Creating team…":"Create team"}<ArrowRight size={16}/></button></section>
 <section className="dash-panel settings-form"><h2>What happens next</h2><p>You are the first member. Invite registered participants from your team workspace and start your project there.</p><p className="settings-caption">Team size is defined by the event. Invitations require the other participant’s acceptance.</p><Link to="/invites" className="workspace-secondary">Review invitations instead</Link></section>
 </RouteForm>}</section>;
}
