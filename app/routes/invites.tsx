import { Mail, UsersRound, ArrowRight, CircleAlert } from "lucide-react";
import { Heading, Notice } from "../components/workspace-ui";
import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useLoaderData, useActionData, useNavigation, Form,
} from "react-router";
import { listMyInvites } from "../server/queries";
import { acceptTeamInvite, declineTeamInvite } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	await requireAuth(request);
	const { invites, error } = await listMyInvites(request);
	return { invites, error };
};

export const action = async ({ request }: { request: Request }) => {
	const formData = await request.formData();
	const actionType = formData.get("action");

	if (actionType === "accept") {
		const result = await acceptTeamInvite(request, formData);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect(`/teams/${result.team!.id}`);
	}

	if (actionType === "decline") {
		const result = await declineTeamInvite(request, formData);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect("/invites");
	}

	return Response.json({ error: "unknown_action" }, { status: 400 });
};

export default function MyInvites(){
 const {invites,error}=useLoaderData() as {invites:Array<{id:string;team_id:string;teams?:{name:string;event_id:string};profiles?:{display_name:string};events?:{title:string;slug:string};idempotency_key:string;created_at:string}>;error:string|null};const action=useActionData() as {error?:string}|undefined;const pending=useNavigation().state!=="idle";
 return <section className="dashboard inbox-page"><Heading title="Invitations" description="Review invitations to build with other participants." action={<Link to="/app/judging" className="workspace-secondary">Judging invitations <ArrowRight size={15}/></Link>}/>{action?.error&&<p role="alert" className="settings-error">{action.error}</p>}{error?<Notice title="Invitations unavailable" description="Refresh the page to try again." icon={CircleAlert}/>:!(invites??[]).length?<Notice title="No pending team invitations" description="New invitations will appear here." href="/events" label="Discover events" icon={Mail}/>:<ul className="inbox-list">{invites.map(invite=><li key={invite.id}><span className="inbox-icon"><UsersRound size={21}/></span><div><strong>{invite.teams?.name??"Team invitation"}</strong><p>{invite.events?.title??"Event"} · Invited by {invite.profiles?.display_name??"a team member"}</p><span className="inbox-state">Awaiting your response</span></div><Form method="post" className="inbox-invite-actions"><input type="hidden" name="invite_id" value={invite.id}/><input type="hidden" name="idempotency_key" value={invite.idempotency_key}/><button type="submit" className="ButtonTrigger" name="action" value="accept" disabled={pending}>Accept</button><button type="submit" className="workspace-secondary" name="action" value="decline" disabled={pending}>Decline</button></Form></li>)}</ul>}</section>
}
