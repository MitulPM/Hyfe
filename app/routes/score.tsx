import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { listSubmissionScores, getEventRubric } from "../server/queries";
import { upsertScore } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";
import { EmptyState } from "../components/shared";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	await requireAuth(request);
	const { scores, error: scoresError } = await listSubmissionScores(request, params.submissionId!);
	const { rubric, error: rubricError } = await getEventRubric(request, params.eventId!);
	return { scores, rubric, error: scoresError || rubricError, submissionId: params.submissionId, eventId: params.eventId };
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const result = await upsertScore(request, await request.formData());
	if (result.error) {
		return Response.json({ error: result.error }, { status: 400 });
	}
	return redirect(request.headers.get("referer") || "/");
};

export default function ScoreSubmission() {
	const { scores, rubric, error, submissionId, eventId } = useLoaderData() as {
		scores: Array<{
			id: string;
			criterion_id: string;
			points: number;
			notes: string;
			rubric_criteria?: { name: string; max_points: number; sort_order: number };
		}>;
		rubric: {
			id: string;
			event_id: string;
			name: string;
			description: string;
			max_score: number;
			is_active: boolean;
			created_at: string;
			updated_at: string;
			rubric_criteria: Array<{
				id: string;
				name: string;
				description: string;
				weight: number;
				max_points: number;
				sort_order: number;
			}>;
		} | null;
		error: string | null;
		submissionId: string;
		eventId: string;
	};
	const actionData = useActionData() as { error?: string } | undefined;

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load scoring</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	const criteria = rubric?.rubric_criteria ?? [];

	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<Link to="/" className="flex items-center gap-2">
							<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
						</Link>
						<Link to="/judging" className="text-sm text-muted-text hover:text-primary-text">
							← Back to judging
						</Link>
					</div>
				</div>
			</header>

			<div className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Score submission</h1>
					<p className="text-muted-text mt-2">
						Rate this submission against each rubric criterion.
					</p>
				</div>

				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
					</div>
				)}

				{!rubric && (
					<EmptyState
						title="No rubric for this event"
						description="An organizer must create a rubric before judging can begin."
						action={
							<Link to="/rubrics/create" className="text-sm text-primary-text hover:underline">
								Create rubric
							</Link>
						}
					/>
				)}

				{rubric && criteria.length > 0 && (
					<form method="post" className="space-y-6">
						{criteria.map((c: { id: string; name: string; description?: string; max_points: number; sort_order: number }) => {
							const existing = scores.find((s) => s.criterion_id === c.id);
							return (
								<Card key={c.id} className="p-6">
									<CardHeader className="flex items-start justify-between gap-3">
										<div className="flex-1">
											<CardTitle>{c.name}</CardTitle>
											<CardDescription>
												{c.description || "No description"} · Max {c.max_points} points
											</CardDescription>
										</div>
										<span className="text-sm font-mono text-muted-text">
											{existing?.points ?? "—"} / {c.max_points}
										</span>
									</CardHeader>
									<CardContent className="space-y-3">
										<div className="flex gap-3">
											<Label>Points</Label>
											<Input
												name={`criterion_${c.id}`}
												type="number"
												min="0"
												max={c.max_points}
												defaultValue={existing?.points ?? 0}
												required
											/>
											<span className="text-xs text-muted-text self-center">
												0 – {c.max_points}
											</span>
										</div>
										<div>
											<Label>Notes</Label>
											<Input name={`notes_${c.id}`} defaultValue={existing?.notes ?? ""} />
										</div>
									</CardContent>
								</Card>
							);
						})}
						<CardFooter className="flex justify-end">
							<Button type="submit">Save scores</Button>
						</CardFooter>
					</form>
				)}

				{rubric && criteria.length === 0 && (
					<EmptyState
						title="No criteria defined"
						description="Add criteria to this rubric before scoring."
						action={
							<Link to={`/rubrics/${rubric.id}`} className="text-sm text-primary-text hover:underline">
								Edit rubric
							</Link>
						}
					/>
				)}
			</div>
		</div>
	);
}
