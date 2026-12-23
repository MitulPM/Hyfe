import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useLoaderData,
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

export default function MyInvites() {
	const { invites, error } = useLoaderData() as {
		invites: Array<{
			id: string;
			team_id: string;
			teams?: { name: string; event_id: string };
			profiles?: { display_name: string };
			events?: { title: string; slug: string };
			idempotency_key: string;
			created_at: string;
		}>;
		error: string | null;
	};

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load invites</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	if (!invites || invites.length === 0) {
		return (
			<div className="min-h-screen flex flex-col">
				<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
					<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
						<div className="flex items-center justify-between h-16">
							<Link to="/" className="flex items-center gap-2">
								<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
							</Link>
							<Link to="/teams" className="text-sm text-muted-text hover:text-primary-text">
								Teams
							</Link>
						</div>
					</div>
				</header>

				<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
					<EmptyState
						title="No pending invites"
						description="When someone invites you to a team, it will appear here."
						action={
							<Link to="/events" className="text-sm text-primary-text hover:underline">
								Browse events
							</Link>
						}
					/>
				</main>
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
						<Link to="/teams" className="text-sm text-muted-text hover:text-primary-text">
							Teams
						</Link>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Team invites</h1>
					<p className="text-muted-text mt-2">
						Invitations to join teams. Accept or decline each one.
					</p>
				</div>

				<div className="space-y-4">
					{invites.map((invite) => (
						<Card key={invite.id}>
							<CardHeader>
								<CardTitle>
									{invite.teams?.name || "Team"} — {invite.events?.title || "Event"}
								</CardTitle>
								<CardDescription>
									Invited by {invite.profiles?.display_name || "A member"}
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4">
								<form method="post" className="flex gap-2">
									<input type="hidden" name="action" value="accept" />
									<input type="hidden" name="invite_id" value={invite.id} />
									<input type="hidden" name="idempotency_key" value={invite.idempotency_key} />
									<Button type="submit">Accept</Button>
								</form>
								<form method="post" className="flex gap-2">
									<input type="hidden" name="action" value="decline" />
									<input type="hidden" name="invite_id" value={invite.id} />
									<input type="hidden" name="idempotency_key" value={invite.idempotency_key} />
									<Button type="submit" variant="outline">
										Decline
									</Button>
								</form>
							</CardContent>
						</Card>
					))}
				</div>
			</main>
		</div>
	);
}
