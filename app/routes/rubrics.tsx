import { Link, useLoaderData } from "react-router";
import { listEventRubrics } from "../server/queries";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	await requireAuth(request);
	const { rubrics, error } = await listEventRubrics(request, params.eventId!);
	return { rubrics, error, eventId: params.eventId };
};

export default function Rubrics() {
	const { rubrics, error, eventId } = useLoaderData() as {
		rubrics: Array<{
			id: string;
			name: string;
			description: string;
			max_score: number;
			is_active: boolean;
			created_at: string;
			rubric_criteria?: Array<{ id: string; name: string; max_points: number; weight: number }>;
		}>;
		error: string | null;
		eventId: string;
	};

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load rubrics</h1>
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
				<div className="flex items-center justify-between mb-8">
					<div>
						<h1 className="text-2xl font-bold text-primary-text">Judging Rubrics</h1>
						<p className="text-muted-text mt-2">
							Scoring criteria for this event's submissions.
						</p>
					</div>
					<Link to="/rubrics/create" className="ButtonTrigger">
						Create rubric
					</Link>
				</div>

				{!rubrics || rubrics.length === 0 && (
					<EmptyState
						title="No rubrics yet"
						description="Create a rubric with weighted criteria to enable judging."
						action={
							<Link to="/rubrics/create" className="text-sm text-primary-text hover:underline">
								Create rubric
							</Link>
						}
					/>
				)}

				{rubrics && rubrics.length > 0 && (
					<div className="space-y-4">
						{rubrics.map((r) => (
							<Card key={r.id}>
								<CardHeader className="flex items-center justify-between">
									<div>
										<CardTitle>{r.name}</CardTitle>
										<CardDescription>{r.description || "No description"}</CardDescription>
									</div>
									<Badge status={r.is_active ? "active" : "inactive"} />
								</CardHeader>
								<CardContent className="space-y-3">
									<div className="flex items-center justify-between text-sm text-muted-text">
										<span>Max score: {r.max_score}</span>
										<span>·</span>
										<span>{r.rubric_criteria?.length ?? 0} criteria</span>
									</div>
									{r.rubric_criteria?.map((c) => (
										<div key={c.id} className="flex items-center justify-between text-sm p-2 rounded bg-muted-surface/50">
											<span>{c.name}</span>
											<span>{c.weight}×{c.max_points} pts</span>
										</div>
									))}
								</CardContent>
							</Card>
						))}
					</div>
				)}
			</main>
		</div>
	);
}

function Badge({ status }: { status: string }) {
	const variants: Record<string, string> = {
		active: "bg-accent/10 text-accent-text",
		inactive: "bg-muted-surface text-muted-text",
	};
	return (
		<span className={`text-xs font-medium px-2 py-1 rounded-full ${variants[status] ?? variants.inactive}`}>
			{status}
		</span>
	);
}
