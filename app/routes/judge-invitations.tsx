import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { listEventJudgeInvitations } from "../server/queries";
import { inviteJudge, acceptJudgeInvite, declineJudgeInvite } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	await requireAuth(request);
	const { invitations, error } = await listEventJudgeInvitations(request, params.eventId!);
	return { invitations, error, eventId: params.eventId };
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const formData = await request.formData();
	const actionType = formData.get("action");

	if (actionType === "invite") {
		const result = await inviteJudge(request, formData);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect(request.headers.get("referer") || "/");
	}

	if (actionType === "accept") {
		const result = await acceptJudgeInvite(request, formData);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect("/judging/invites");
	}

	if (actionType === "decline") {
		const result = await declineJudgeInvite(request, formData);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect("/judging/invites");
	}

	return Response.json({ error: "unknown_action" }, { status: 400 });
};

export default function JudgeInvitations() {
	const { invitations, error, eventId } = useLoaderData() as {
		invitations: Array<{
			id: string;
			invitee_id: string;
			status: string;
			created_at: string;
			profiles?: { display_name: string; identity_kind: string };
		}>;
		error: string | null;
		eventId: string;
	};
	const actionData = useActionData() as { error?: string } | undefined;

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load invitations</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<Link to="/" className="flex items-center gap-2">
							<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
						</Link>
						<Link to={`/events/${eventId}`} className="text-sm text-muted-text hover:text-primary-text">
							← Back to event
						</Link>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Judge invitations</h1>
					<p className="text-muted-text mt-2">
						Invite qualified judges to evaluate submissions for this event.
					</p>
				</div>

				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
					</div>
				)}

				<form method="post" className="mb-8">
					<input type="hidden" name="action" value="invite" />
					<input type="hidden" name="event_id" value={eventId} />
					<Card className="p-6">
						<CardHeader>
							<CardTitle>Invite judge</CardTitle>
							<CardDescription>
								Invite a registered participant to judge this event's submissions.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							<div>
								<Label>Judge user ID</Label>
								<Input name="invitee_id" placeholder="User ID" required />
							</div>
						</CardContent>
						<CardFooter className="flex justify-end">
							<Button type="submit">Invite</Button>
						</CardFooter>
					</Card>
				</form>

				{!invitations || invitations.length === 0 && (
					<EmptyState
						title="No invitations yet"
						description="Invited judges will appear here."
					/>
				)}

				{invitations && invitations.length > 0 && (
					<div className="space-y-3">
						{invitations.map((inv) => (
							<Card key={inv.id}>
								<CardHeader className="flex items-start justify-between gap-2">
									<div className="flex-1">
										<CardTitle>{inv.profiles?.display_name || "Unknown"}</CardTitle>
										<CardDescription>
											{inv.profiles?.identity_kind || ""}
										</CardDescription>
									</div>
									<StatusBadge status={inv.status} />
								</CardHeader>
								<CardContent className="space-y-2">
									<p className="text-xs text-muted-text">
										Invited {new Date(inv.created_at).toLocaleDateString()}
									</p>
								</CardContent>
							</Card>
						))}
					</div>
				)}
			</main>
		</div>
	);
}
