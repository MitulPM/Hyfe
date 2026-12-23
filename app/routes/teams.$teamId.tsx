import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { getTeamById } from "../server/queries";
import { inviteToTeam, createTeamTask } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	await requireAuth(request);
	const { team, error } = await getTeamById(request, params.teamId!);
	if (error || !team) {
		return { team: null, error: error || "Team not found" };
	}
	return { team, error: null };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
	const formData = await request.formData();
	const actionType = formData.get("action");

	if (actionType === "invite") {
		const result = await inviteToTeam(request, formData);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect(`/teams/${params.teamId}`);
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
	const { team, error } = useLoaderData() as {
		team: any;
		error: string | null;
	};
	const actionData = useActionData() as { error?: string } | undefined;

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
	const event = team.events as { slug: string; title: string } | undefined;

	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<Link to="/" className="flex items-center gap-2">
							<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
						</Link>
						<Link to="/teams" className="text-sm text-muted-text hover:text-primary-text">
							← Back to teams
						</Link>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
					</div>
				)}

				<Card>
					<CardHeader className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
						<div>
							<CardTitle>{team.name}</CardTitle>
							<CardDescription>
								{event?.title} · {event?.slug}
							</CardDescription>
						</div>
						<CardFooter className="flex items-center gap-3">
							<StatusBadge status="active" />
						</CardFooter>
					</CardHeader>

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

							<section className="mt-8">
								<h2 className="text-lg font-semibold text-primary-text mb-4">Invite member</h2>
								<p className="text-sm text-muted-text mb-4">
									Invite a registered participant to join this team.
								</p>
								{actionData?.error && (
									<div className="mb-4 p-3 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-xs">
										{actionData.error}
									</div>
								)}
								<form method="post">
									<input type="hidden" name="action" value="invite" />
									<input type="hidden" name="event_id" value={team.event_id} />
									<input type="hidden" name="team_id" value={team.id} />
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<div>
											<Label>Invitee user ID</Label>
											<Input name="invitee_email" placeholder="User ID" required />
										</div>
										<div className="flex items-end">
											<Button type="submit">Invite</Button>
										</div>
									</div>
								</form>
							</section>
						</div>

						<div className="lg:col-span-1 space-y-6">
							<section>
								<h2 className="text-lg font-semibold text-primary-text mb-4">Tasks</h2>
								<div className="space-y-3">
									{tasks.map((t: any) => (
										<div key={t.id} className="flex items-start gap-3 p-3 rounded-lg border border-border bg-muted-surface/50">
											<input
												type="checkbox"
												className="mt-1 rounded border-input"
												checked={!!t.completed_at}
												disabled
											/>
											<div className="flex-1">
												<p className="text-sm text-primary-text line-through:{!!t.completed_at}">
													{t.title}
												</p>
												{t.assignee_id && (
													<p className="text-xs text-muted-text">
														Assigned to {t.profiles?.display_name || t.assignee_id.slice(0, 8)}
													</p>
												)}
											</div>
										</div>
									))}
									{tasks.length === 0 && (
										<p className="text-sm text-muted-text italic px-3 py-2">No tasks yet.</p>
									)}
								</div>

								<form method="post" className="mt-6">
									<input type="hidden" name="action" value="create_task" />
									<input type="hidden" name="team_id" value={team.id} />
									<div className="flex gap-2">
										<Input name="title" placeholder="New task..." required />
										<Button type="submit" className="px-4">
											Add
										</Button>
									</div>
								</form>
							</section>
						</div>
					</CardContent>
			</Card>
			</main>
		</div>
	);
}
