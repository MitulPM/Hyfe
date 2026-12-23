import { Link, useLoaderData } from "react-router";
import { listEventReports } from "../server/queries";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	await requireAuth(request);
	const { reports, error } = await listEventReports(request, params.eventId!);
	return { reports, error, eventId: params.eventId };
};

export default function Reports() {
	const { reports, error, eventId } = useLoaderData() as {
		reports: Array<{
			id: string;
			report_type: string;
			published: boolean;
			generated_at: string;
			published_at: string | null;
			event_report_entries?: Array<{
				submission_id: string;
				total_score: number;
				max_possible_score: number;
				rank: number;
				submissions?: { title: string };
			}>;
		}>;
		error: string | null;
		eventId: string;
	};

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load reports</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	if (!reports || reports.length === 0) {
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
					<EmptyState
						title="No reports yet"
						description="Generate a report after judging is complete."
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
						<Link to={`/events/${eventId}`} className="text-sm text-muted-text hover:text-primary-text">
							← Back to event
						</Link>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="flex items-center justify-between mb-8">
					<div>
						<h1 className="text-2xl font-bold text-primary-text">Event reports</h1>
						<p className="text-muted-text mt-2">
							Published judging results for this event.
						</p>
					</div>
				</div>

				<div className="space-y-4">
					{reports.map((r) => {
						const displayType =
							r.report_type.charAt(0).toUpperCase() + r.report_type.slice(1);
						const displayPublished = r.published && r.published_at
							? ` · Published ${new Date(r.published_at).toLocaleDateString()}`
							: "";
						return (
							<Card key={r.id}>
								<CardHeader className="flex items-start justify-between gap-2">
									<div className="flex-1">
										<CardTitle>{displayType} report</CardTitle>
										<CardDescription>
											Generated {new Date(r.generated_at).toLocaleDateString()}{displayPublished}
										</CardDescription>
									</div>
									<StatusBadge status={r.published ? "published" : "draft"} />
								</CardHeader>
								<CardContent className="space-y-3">
									{r.event_report_entries?.map((e, idx) => (
										<div key={idx} className="flex items-center justify-between text-sm p-2 rounded bg-muted-surface/50">
											<div>
												<p className="font-medium text-primary-text">
													{e.submissions?.title || e.submission_id.slice(0, 8)}
												</p>
												<p className="text-xs text-muted-text">
													Rank #{e.rank}
												</p>
											</div>
											<div className="text-right">
												<p className="font-semibold text-primary-text">
													{e.total_score} / {e.max_possible_score}
												</p>
											</div>
										</div>
									))}
									{r.event_report_entries?.length === 0 && (
										<p className="text-xs text-muted-text italic">
											No scored submissions yet.
										</p>
									)}
								</CardContent>
							</Card>
						);
					})}
				</div>
			</main>
		</div>
	);
}
