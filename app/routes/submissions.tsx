import { Link, useLoaderData } from "react-router";
import { getMyTeamSubmission, listEventAnnouncements } from "../server/queries";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	await requireAuth(request);
	const { submission, error: subError } = await getMyTeamSubmission(request, params.eventId!);
	const { announcements, error: annError } = await listEventAnnouncements(request, params.eventId!);
	return { submission, announcements, error: subError || annError };
};

export default function Submissions() {
	const { submission, announcements, error } = useLoaderData() as {
		submission: {
			id: string;
			event_id: string;
			team_id: string;
			title: string;
			description: string;
			repo_url: string;
			demo_url: string;
			status: "draft" | "submitted" | "withdrawn";
			submitted_at: string | null;
			version: number;
			created_at: string;
			updated_at: string;
		} | null;
		announcements: Array<{
			id: string;
			title: string;
			body: string;
			created_at: string;
			profiles?: { display_name: string };
		}>;
		error: string | null;
	};

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load submissions</h1>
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
					</div>
				</div>
			</header>

			<div className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Submission</h1>
					<p className="text-muted-text mt-2">
						Submit your team's project for this event.
					</p>
				</div>

				<Card>
					<CardHeader>
						<CardTitle>Your submission</CardTitle>
						<CardDescription>
												{submission ? `Status: ${submission.status} (v${submission.version})` : "No submission yet. Create one below."}
											</CardDescription>
					</CardHeader>
					<CardContent className="space-y-6">
						{submission ? (
							<div className="space-y-4">
								<div>
									<h3 className="text-sm font-medium text-muted-text">Title</h3>
									<p className="text-primary-text">{submission.title}</p>
								</div>
								<div>
									<h3 className="text-sm font-medium text-muted-text">Description</h3>
									<p className="text-muted-text">
										{submission.description || "No description provided."}
									</p>
								</div>
								<div>
									<h3 className="text-sm font-medium text-muted-text">Status</h3>
									<StatusBadge status={submission.status} />
								</div>
								{submission.submitted_at && (
									<div>
										<h3 className="text-sm font-medium text-muted-text">Submitted at</h3>
										<p className="text-primary-text">
											{new Date(submission.submitted_at).toLocaleString()}
										</p>
									</div>
								)}
								{submission.repo_url && (
									<div>
										<h3 className="text-sm font-medium text-muted-text">Repo URL</h3>
										<a href={submission.repo_url} className="text-primary-text hover:underline">
											{submission.repo_url}
										</a>
									</div>
								)}
								{submission.demo_url && (
									<div>
										<h3 className="text-sm font-medium text-muted-text">Demo URL</h3>
										<a href={submission.demo_url} className="text-primary-text hover:underline">
											{submission.demo_url}
										</a>
									</div>
								)}
							</div>
						) : (
							<EmptyState
								title="No submission yet"
								description="Create a submission draft for your team."
								action={
									<Link to="/submissions/create" className="ButtonTrigger">
										Create submission
									</Link>
								}
							/>
						)}
					</CardContent>
				</Card>

				{announcements && announcements.length > 0 && (
					<section className="mt-8">
						<h2 className="text-lg font-semibold text-primary-text mb-4">Announcements</h2>
						<div className="space-y-3">
							{announcements.map((a) => (
								<Card key={a.id} className="p-4">
									<div className="flex items-start justify-between gap-2">
										<div>
											<h3 className="text-sm font-medium text-primary-text">
												{a.title}
											</h3>
											<p className="text-xs text-muted-text">
												By {a.profiles?.display_name || "Organizer"} ·{" "}
												{new Date(a.created_at).toLocaleDateString()}
											</p>
										</div>
									</div>
									<p className="mt-2 text-sm text-primary-text">{a.body}</p>
								</Card>
							))}
						</div>
					</section>
				)}
			</div>
		</div>
	);
}
