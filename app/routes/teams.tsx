import { Link, useLoaderData } from "react-router";
import { listMyTeams } from "../server/queries";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	await requireAuth(request);
	const { teams, error } = await listMyTeams(request);
	return { teams, error };
};

export default function MyTeams() {
	const { teams, error } = useLoaderData() as {
		teams: Array<{
			id: string;
			name: string;
			event_id: string;
			events?: { slug: string; title: string; published_at: string | null; cancelled_at: string | null };
			team_members?: Array<{ user_id: string }>;
		}>;
		error: string | null;
	};

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load teams</h1>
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
						<Link to="/events" className="text-sm text-muted-text hover:text-primary-text">
							Events
						</Link>
						<Link to="/invites" className="text-sm text-primary-text hover:underline font-medium">
							Invites
						</Link>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="flex items-center justify-between mb-8">
					<div>
						<h1 className="text-2xl font-bold text-primary-text">My teams</h1>
						<p className="text-muted-text mt-2">
							Your event-scoped teams. One active team per event.
						</p>
					</div>
					<Link to="/teams/create" className="ButtonTrigger">
						Create team
					</Link>
				</div>

				{!teams || teams.length === 0 && (
					<EmptyState
						title="No teams yet"
						description="Create a team for an event you're organizing, or accept an invite to join one."
						action={
							<Link to="/events" className="text-sm text-primary-text hover:underline">
								Browse events
							</Link>
						}
					/>
				)}

				{teams && teams.length > 0 && (
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
						{teams.map((team) => {
							const event = team.events as { slug: string; title: string } | undefined;
							const memberCount = team.team_members?.length ?? 0;
							return (
								<Card key={team.id}>
									<CardHeader>
										<CardTitle>{team.name}</CardTitle>
										<CardDescription>
											{event?.title} — {event?.slug}
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-3">
										<div className="flex items-center justify-between text-sm text-muted-text">
											<span>{memberCount} member{memberCount !== 1 ? "s" : ""}</span>
										</div>
									</CardContent>
									<CardFooter className="flex items-center justify-between">
										<Link
											to={`/teams/${team.id}`}
											className="text-sm text-primary-text hover:underline"
										>
											Open team
										</Link>
									</CardFooter>
								</Card>
							);
						})}
					</div>
				)}
			</main>
		</div>
	);
}
