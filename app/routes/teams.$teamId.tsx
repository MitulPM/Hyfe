import "../styles-carbon-execution.css";
import {PageHeader,Section,DateTime} from "../components/patterns";
import {Field} from "../components/ui/field";
import {Status,InlineError} from "../components/ui/feedback";
import { RouteForm } from "../components/route-form";
import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
 useNavigation,
} from "react-router";
import { createClient } from "../server/db/supabase/server";
import { getTeamById } from "../server/queries";
import { inviteToTeam, createTeamTask, completeTeamTask } from "../server/commands";
import {inviteHref} from "../domain/team-invitations";
import {EventNavigation} from "../components/event-navigation";
import {useReceiptForm} from "../components/use-receipt-form";
import {useServerClock} from "../components/use-server-clock";
import { requireAuth,hasRole } from "../server/auth";

import { Button } from "../components/ui/button";
import { Input,Select } from "../components/ui/input";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	const auth=await requireAuth(request);
	const { team, error } = await getTeamById(request, params.teamId!);
	if (error || !team) {
		return { team: null, error: error || "Team not found", now:Date.now() };
	}
	const {data,error:candidateError}=await createClient(request).rpc("list_team_invite_candidates",{p_team_id:params.teamId!});
	const owner=team.events?.owner_id===auth.user!.id&&hasRole(auth.profile,"organizer");
 return {team,owner,error:null,userId:auth.user!.id,candidates:data??[],candidateError:candidateError?.message??null,taskKey:crypto.randomUUID(),now:Date.now()};
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
	const formData = await request.formData();
	const actionType = formData.get("action");
 formData.set("team_id",params.teamId??"");

	if(actionType==="leave"){
 await requireAuth(request);
 const {error}=await createClient(request).rpc("leave_my_event_team",{p_team:params.teamId!,p_membership:String(formData.get("membership")??"")});
 if(error)return Response.json({error:error.message},{status:400});
 return redirect("/teams");
 }
 if(actionType==="open_thread"){
 await requireAuth(request);
 const {data,error}=await createClient(request).rpc("open_my_team_thread",{p_team:params.teamId!});
 if(error||!data)return Response.json({error:error?.message??"Conversation unavailable"},{status:400});
 return redirect(`/conversations/${data}`);
 }
 if (actionType === "invite") {
		const result = await inviteToTeam(request, formData);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect(`/teams/${params.teamId}`);
	}

	if (actionType === "complete_task") {
 const result=await completeTeamTask(request,formData);if(result.error)return Response.json({error:result.error},{status:400});return redirect(`/teams/${params.teamId}`);
 }
 if (actionType === "create_task") {
		const result = await createTeamTask(request, formData);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect(`/teams/${params.teamId}`);
	}

	return Response.json({ error: "unknown_action" }, { status: 400 });
};

export default function TeamDetail() {
 const {team,owner,error,candidates,candidateError,userId,taskKey,now:serverNow}=useLoaderData() as {team:any;error:string|null;candidates?:{user_id:string;display_name:string}[];candidateError?:string|null;userId?:string;taskKey?:string;owner?:boolean;now:number};
 const actionData=useActionData() as {error?:string}|undefined;
 const navigation=useNavigation(),taskForm=useReceiptForm(taskKey,actionData?.error),now=useServerClock(serverNow,[team?.events?.ends_at]);
 const busy=navigation.state!=="idle";
 const pendingTask=navigation.formData?.get("action")==="complete_task"?navigation.formData.get("task_id"):null;
 if(error||!team)return <section className="dashboard carbon-execution"><PageHeader title="Team unavailable"/><InlineError title="Unable to load team" description={error??"Team not found"} action={<Link className="workspace-secondary" to="/teams">Back to teams</Link>}/></section>;
 const members=team.team_members??[],tasks=team.team_tasks??[],myMembership=members.find((m:{user_id:string;id:string})=>m.user_id===userId),isMember=!!myMembership;
 const event=team.events as {slug:string;title:string;judging_enabled?:boolean;cancelled_at?:string|null;ends_at?:string|null}|undefined;
 const canWork=isMember&&!team.archived_at&&!event?.cancelled_at,canInvite=canWork&&!team.archived_at&&(!event?.ends_at||Date.parse(event.ends_at)>now);
 const orderedTasks=[...tasks].sort((a:any,b:any)=>Number(!!a.completed_at)-Number(!!b.completed_at)||Number(b.assignee_id===userId)-Number(a.assignee_id===userId));
 return <section className="dashboard carbon-execution"><EventNavigation eventId={team.event_id} owner={!!owner} judging={event?.judging_enabled} active="teams"/>
 <PageHeader title={team.name} context={event?.title} actions={isMember?<RouteForm method="post"><Button type="submit" name="action" value="open_thread" variant="outline" disabled={busy}>Team conversation</Button></RouteForm>:undefined}/>
 <div className="carbon-execution-meta"><Status kind={team.archived_at?"neutral":"success"} label={team.archived_at?"Archived":"Active team"}/><span>{members.length} recorded members</span></div>
 {actionData?.error&&<InlineError title="Team action not completed" description={actionData.error}/>}
 {event?.cancelled_at&&<p role="status" className="settings-caption">This event is cancelled. Team records remain available; new work is paused.</p>}
 <div className="carbon-execution-split"><Section title="Tasks" actions={<span className="settings-caption">{tasks.filter((t:any)=>!!t.completed_at).length} of {tasks.length} complete</span>}>
 <ul aria-label="Team tasks" className="carbon-execution-tasklist">{orderedTasks.map((t:any)=><li key={t.id}><div><strong>{t.title}</strong><small>{t.assignee_id?t.assignee_id===userId?"Assigned to me":t.profiles?.display_name||"Team member":"Unassigned"}</small></div><div>{t.completed_at?<Status kind="success" label="Completed"/>:canWork&&(!t.assignee_id||t.assignee_id===userId)?<RouteForm method="post"><input type="hidden" name="action" value="complete_task"/><input type="hidden" name="task_id" value={t.id}/><Button type="submit" variant="outline" disabled={busy} aria-label={`Complete ${t.title}`}>{pendingTask===t.id?"Completing…":"Complete"}</Button></RouteForm>:<Status label="Open"/>}</div></li>)}</ul>
 {!tasks.length&&<p className="settings-caption">No tasks yet.</p>}{canWork&&<RouteForm method="post" {...taskForm} className="carbon-execution-sheet settings-form"><input type="hidden" name="action" value="create_task"/><input type="hidden" name="team_id" value={team.id}/><input type="hidden" name="request_key" value={taskKey}/><Field id="new-team-task" label="Task" required><Input name="title" aria-label="New task" placeholder="What needs to get done?"/></Field><Field id="task-assignee" label="Assign to"><Select name="assignee_id" defaultValue=""><option value="">Anyone on the team</option>{members.map((m:any)=><option key={m.user_id} value={m.user_id}>{m.user_id===userId?"Me":m.profiles?.display_name??"Team member"}</option>)}</Select></Field><Button type="submit" disabled={busy}>Add</Button></RouteForm>}</Section>
 <div className="carbon-execution-aside"><Section title="Members"><ul className="carbon-execution-memberlist">{members.map((m:any)=><li key={m.id}><strong>{m.profiles?.display_name||"Unknown member"}{m.user_id===userId?" (You)":""}</strong><small>Joined <DateTime value={m.joined_at} withTime={false}/></small></li>)}</ul>{!members.length&&<p>No members yet.</p>}</Section>
 {isMember&&<Section title="Invitations" actions={<Link className="workspace-secondary" to={inviteHref(canInvite?"sent":"history",1,team.id)}>{canInvite?"Sent invitations":"Invitation history"}</Link>}>{canInvite&&<RouteForm method="post" className="settings-form"><input type="hidden" name="action" value="invite"/><input type="hidden" name="event_id" value={team.event_id}/><input type="hidden" name="team_id" value={team.id}/><Field id="invitee_id" label="Registered participant" required help={candidateError?"Participant list unavailable. Refresh to try again.":!candidates?.length?"No eligible participants to invite right now.":undefined}><Select name="invitee_id" defaultValue=""><option value="" disabled>Select a participant</option>{(candidates??[]).map(c=><option key={c.user_id} value={c.user_id}>{c.display_name}</option>)}</Select></Field><Button variant="outline" type="submit" disabled={busy||!!candidateError||!candidates?.length}>Invite</Button></RouteForm>}</Section>}
 {isMember&&<details className="carbon-execution-disclosure"><summary>Leave team</summary><p>You will lose access to this team conversation and open tasks assigned to you become unassigned. Submitted projects must be withdrawn first.</p><RouteForm method="post"><input type="hidden" name="action" value="leave"/><input type="hidden" name="membership" value={myMembership.id}/><Button type="submit" variant="destructive" disabled={busy}>Confirm leave team</Button></RouteForm></details>}</div></div></section>;
}
