import "../styles-carbon-execution.css";
import {PageHeader} from "../components/patterns";
import {RouteForm} from "../components/route-form";
import {type ActionFunctionArgs, redirect, Link, useActionData, useLoaderData, useNavigation} from "react-router";
import {getWorkspaceData} from "../server/queries/workspace";
import {createTeam} from "../server/commands";
import {teamFormationAvailable} from "../domain/event-journey";
import {requireWorkspaceMode} from "../server/auth/workspace";
import {Notice} from "../components/workspace-ui";
import {Field} from "../components/ui/field";
import {Input, Select} from "../components/ui/input";
import {ArrowLeft, ArrowRight, UsersRound} from "lucide-react";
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
 return <section className="dashboard carbon-execution project-create"><Link to={selected?`/app/events/${selected}`:"/teams"} className="workspace-back"><ArrowLeft size={16}/> {selected?"Event workspace":"Your teams"}</Link>
 <PageHeader title="Create team" description="Choose an eligible event and name your team."/>
 {unavailable?<Notice title="Your registrations couldn’t load" description="Refresh before choosing an event." icon={UsersRound}/>:!events.length?<Notice title="No eligible event yet" description="Register for an open hackathon, or open your current team. You can belong to one active team per event." href="/app/events" label="My events" icon={UsersRound}/>:<RouteForm method="post" className="carbon-execution-create">
 <section className="carbon-execution-sheet settings-form"><h2>Team details</h2>{action?.error&&<p className="settings-error" role="alert">{action.error}</p>}
 <Field id="event_id" label="Event" required><Select name="event_id" defaultValue={selected}><option value="" disabled>Select a published event</option>{events.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</Select></Field>
 <Field id="field-name" label="Team name" required error={action?.issues?.fieldErrors?.name?.join(". ")}><Input name="name" placeholder="e.g. Team Nebula" maxLength={100}/></Field>
 <button type="submit" className="ButtonTrigger" disabled={pending}>{pending?"Creating team…":"Create team"}<ArrowRight size={16}/></button></section>
 <aside className="carbon-execution-aside"><h2>Joining instead?</h2><p>Invitations require acceptance. You can belong to one active team per event.</p><Link to="/invites" className="workspace-secondary">Review invitations instead</Link></aside>
 </RouteForm>}</section>;
}
