import { RouteForm } from "../components/route-form";
import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { createClient } from "../server/db/supabase/server";
import { getTeamById } from "../server/queries";
import { inviteToTeam, createTeamTask, completeTeamTask } from "../server/commands";
import {inviteHref} from "../domain/team-invitations";
import {EventNavigation} from "../components/event-navigation";
import {useReceiptForm} from "../components/use-receipt-form";
import {useServerClock} from "../components/use-server-clock";
import { requireAuth,hasRole } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";
import { StatusBadge } from "../components/shared";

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
	const { team, owner, error, candidates, candidateError, userId,taskKey,now:serverNow } = useLoaderData() as {
		team: any;
		error: string | null; candidates?:{user_id:string;display_name:string}[]; candidateError?:string|null;userId?:string;taskKey?:string;owner?:boolean;now:number;
	};
	const actionData = useActionData() as { error?: string } | undefined;
 const taskForm=useReceiptForm(taskKey,actionData?.error);
 const now=useServerClock(serverNow,[team?.events?.ends_at]);

	if (error || !team) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">
						{error || "Team not found"}
					</h1>
					<Link to="/teams" className="ButtonTrigger">
						Back to teams
					</Link>
				</div>
			</div>
		);
	}

	const members = team.team_members ?? [];
	const tasks = team.team_tasks ?? [];
 const myMembership=members.find((m:{user_id:string;id:string})=>m.user_id===userId); const isMember=!!myMembership;
	const event = team.events as { slug: string; title: string; judging_enabled?:boolean;cancelled_at?:string|null;ends_at?:string|null } | undefined;

	const canWork=isMember&&!event?.cancelled_at,canInvite=canWork&&!team.archived_at&&(!event?.ends_at||Date.parse(event.ends_at)>now);
	return (
		<div className="min-h-screen flex flex-col">

			<div className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8"><EventNavigation eventId={team.event_id} owner={!!owner} judging={event?.judging_enabled} active="teams"/>
				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
					</div>
				)}

				{event?.cancelled_at&&<p role="status" className="settings-caption mb-4">This event is cancelled. Team records remain available; new work is paused.</p>}<Card>
					<CardHeader className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
						<div>
							<CardTitle>{team.name}</CardTitle>
							<CardDescription>
								{event?.title}
							</CardDescription>
						</div>
						<CardFooter className="flex items-center gap-3">
							<StatusBadge status={team.archived_at?"archived":"active"} />
 {isMember&&<RouteForm method="post"><Button type="submit" name="action" value="open_thread" variant="outline">Team conversation</Button></RouteForm>}
						</CardFooter>
					</CardHeader>
 {isMember&&<details className="px-6 py-3"><summary className="text-sm">Leave team</summary><p className="settings-caption">You will lose access to this team conversation and open tasks assigned to you become unassigned. Submitted projects must be withdrawn first.</p><RouteForm method="post"><input type="hidden" name="action" value="leave"/><input type="hidden" name="membership" value={myMembership.id}/><Button type="submit" variant="outline">Confirm leave team</Button></RouteForm></details>}

					<CardContent className="grid grid-cols-1 lg:grid-cols-4 gap-6">
						<div className="lg:col-span-3 space-y-6">
							<section>
								<h2 className="text-lg font-semibold text-primary-text mb-4">Members</h2>
								<div className="space-y-3">
									{members.map((m: any) => (
										<div key={m.id} className="flex items-center gap-4 py-2 border-b border-border last:border-0">
											<div className="flex-1">
												<p className="text-sm font-medium text-primary-text">
													{m.profiles?.display_name || "Unknown member"}
												</p>
												<p className="text-xs text-muted-text">
													{m.profiles?.identity_kind || ""}
												</p>
											</div>
											<span className="text-sm text-muted-text">
												Joined {new Date(m.joined_at).toLocaleDateString()}
											</span>
										</div>
									))}
									{members.length === 0 && (
										<p className="text-sm text-muted-text italic">No members yet.</p>
									)}
								</div>
							</section>

							{isMember&&!canInvite&&<Link className="workspace-secondary" to={inviteHref("history",1,team.id)}>Invitation history</Link>}{canInvite&&<section className="mt-8">
								<div className="flex flex-wrap justify-between items-center gap-2 mb-4"><h2 className="text-lg font-semibold text-primary-text">Invite member</h2><Link className="workspace-secondary" to={inviteHref("sent",1,team.id)}>Sent invitations</Link></div>
								<p className="text-sm text-muted-text mb-4">
									Invite a registered participant to join this team.
								</p>
								{actionData?.error && (
									<div className="mb-4 p-3 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-xs">
										{actionData.error}
									</div>
								)}
								<RouteForm method="post">
									<input type="hidden" name="action" value="invite" />
									<input type="hidden" name="event_id" value={team.event_id} />
									<input type="hidden" name="team_id" value={team.id} />
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<div>
											<Label htmlFor="invitee_id">Registered participant</Label><select id="invitee_id" name="invitee_id" required className="w-full mt-2" defaultValue=""><option value="" disabled>Select a participant</option>{(candidates??[]).map(c=><option key={c.user_id} value={c.user_id}>{c.display_name}</option>)}</select>{candidateError?<p className="text-sm text-muted-text mt-2">Participant list unavailable. Refresh to try again.</p>:!candidates?.length?<p className="settings-caption">No eligible participants to invite right now.</p>:null}
										</div>
										<div className="flex items-end">
											<Button type="submit" disabled={!candidates?.length}>Invite</Button>
										</div>
									</div>
								</RouteForm>
							</section>}
						</div>

						<div className="lg:col-span-1 space-y-6">
							<section>
								<h2 className="text-lg font-semibold text-primary-text mb-4">Tasks</h2>
								<div className="space-y-3">
									{tasks.map((t: any) => (
										<div key={t.id} className="flex items-start gap-3 p-3 rounded-lg border border-border bg-muted-surface/50">
{t.completed_at?<span aria-label="Completed">✓</span>:canWork&&(!t.assignee_id||t.assignee_id===userId)?<RouteForm method="post"><input type="hidden" name="action" value="complete_task"/><input type="hidden" name="task_id" value={t.id}/><button type="submit" className="rounded border border-border p-1" aria-label={`Complete ${t.title}`}>✓</button></RouteForm>:<span aria-label="Open task">○</span>}
											<div className="flex-1">
												<p className={`text-sm text-primary-text ${t.completed_at?"line-through":""}`}>
													{t.title}
												</p>
												{t.assignee_id && (
													<p className="text-xs text-muted-text">
														Assigned to {t.profiles?.display_name || "Team member"}
													</p>
												)}
											</div>
										</div>
									))}
									{tasks.length === 0 && (
										<p className="text-sm text-muted-text italic px-3 py-2">No tasks yet.</p>
									)}
								</div>

								{canWork&&<RouteForm method="post" {...taskForm} className="mt-6">
									<input type="hidden" name="action" value="create_task" />
									<input type="hidden" name="team_id" value={team.id} />
 <input type="hidden" name="request_key" value={taskKey}/>
									<div className="settings-form"><label htmlFor="new-team-task">Task</label><Input id="new-team-task" name="title" aria-label="New task" placeholder="What needs to get done?" required/><label htmlFor="task-assignee">Assign to</label><select name="assignee_id" id="task-assignee" defaultValue=""><option value="">Anyone on the team</option>{members.map((m:any)=><option key={m.user_id} value={m.user_id}>{m.user_id===userId?"Me":m.profiles?.display_name??"Team member"}</option>)}</select><Button type="submit">Add</Button></div></RouteForm>}
							</section>
						</div>
					</CardContent>
			</Card>
			</div>
		</div>
	);
}
