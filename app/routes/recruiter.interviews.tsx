import {
	Link,
	useLoaderData,
} from "react-router";
import { listMyInterviews } from "../server/queries";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	await requireAuth(request);
	const { interviews, error } = await listMyInterviews(request);
	return { interviews, error };
};

export default function RecruiterInterviews() {
	const { interviews, error } = useLoaderData() as {
		interviews: Array<{
			id: string;
			event_id: string;
			scheduled_at: string;
			duration_minutes: number;
			status: string;
			meeting_link: string;
			recruiter_profiles?: { company_name: string };
			participants?: { display_name: string };
			submissions?: { title: string };
			pipeline?: Array<{ stage: string; score: number | null }>;
		}>;
		error: string | null;
	};

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load interviews</h1>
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
						<nav className="flex items-center gap-4">
							<Link to="/recruiter/profile" className="text-sm text-muted-text hover:text-primary-text">
								Profile
							</Link>
							<Link to="/recruiter/jobs" className="text-sm text-muted-text hover:text-primary-text">
								Job Postings
							</Link>
							<Link to="/recruiter/interviews/schedule" className="ButtonTrigger">
								Schedule Interview
							</Link>
						</nav>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="flex items-center justify-between mb-8">
					<div>
						<h1 className="text-2xl font-bold text-primary-text">Interviews</h1>
						<p className="text-muted-text mt-2">
							Manage your scheduled interviews and candidate pipeline.
						</p>
					</div>
				</div>

				{!interviews || interviews.length === 0 && (
					<EmptyState
						title="No interviews scheduled"
						description="Schedule your first interview with a participant."
						action={
							<Link to="/recruiter/interviews/schedule" className="ButtonTrigger">
								Schedule Interview
							</Link>
						}
					/>
				)}

				{interviews && interviews.length > 0 && (
					<div className="space-y-4">
						{interviews.map((interview) => {
							const currentStage = interview.pipeline?.[interview.pipeline.length - 1]?.stage || "screening";
							return (
								<Card key={interview.id}>
									<CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
										<div>
											<CardTitle>Interview with {interview.participants?.display_name || "Participant"}</CardTitle>
											<CardDescription>
												Submission: {interview.submissions?.title || "N/A"}
											</CardDescription>
										</div>
										<StatusBadge status={interview.status} />
									</CardHeader>
									<CardContent className="space-y-3">
										<div className="flex flex-wrap items-center gap-4 text-sm text-muted-text">
											<span>{new Date(interview.scheduled_at).toLocaleString()}</span>
											<span>·</span>
											<span>{interview.duration_minutes} min</span>
											{interview.meeting_link && (
												<a href={interview.meeting_link} className="text-primary-text hover:underline" target="_blank" rel="noopener noreferrer">
													Meeting link
												</a>
											)}
										</div>
										<div className="flex items-center gap-4">
											<StatusBadge status={interview.pipeline?.[interview.pipeline.length - 1]?.stage || "screening"} />
										</div>
									</CardContent>
									<CardFooter className="flex items-center justify-between gap-2">
										<Link to={`/recruiter/pipeline/${interview.id}`} className="text-sm text-primary-text hover:underline">
											View Pipeline
										</Link>
										{interview.meeting_link && (
											<a href={interview.meeting_link} className="text-sm text-primary-text hover:underline" target="_blank" rel="noopener noreferrer">
												Join Meeting
											</a>
										)}
										{interview.status === "scheduled" && (
											<form method="post" action="/recruiter/interviews/cancel">
												<input type="hidden" name="interview_id" value={interview.id} />
												<Button type="submit" variant="outline" size="sm">
													Cancel
												</Button>
											</form>
										)}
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
