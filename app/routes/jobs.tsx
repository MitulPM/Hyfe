import { Link, useLoaderData } from "react-router";
import { listPublishedJobPostings } from "../server/queries";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	const { postings, error } = await listPublishedJobPostings(request);
	return { postings, error };
};

export default function Jobs() {
	const { postings, error } = useLoaderData() as {
		postings: Array<{
			id: string;
			title: string;
			description: string;
			location: string;
			remote_allowed: boolean;
			employment_type: string;
			salary_min: number | null;
			salary_max: number | null;
			currency: string;
			equity_offered: boolean;
			visa_sponsorship: boolean;
			status: string;
			published_at: string | null;
			recruiter_profiles?: { company_name: string };
		}>;
		error: string | null;
	};

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load jobs</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	if (!postings || postings.length === 0) {
		return (
			<div className="min-h-screen flex flex-col">
				<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
					<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
						<div className="flex items-center justify-between h-16">
							<Link to="/" className="flex items-center gap-2">
								<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
							</Link>
							<Link to="/" className="text-sm text-muted-text hover:text-primary-text">
								Home
							</Link>
						</div>
					</div>
				</header>

				<main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
					<div className="mb-8">
						<h1 className="text-2xl font-bold text-primary-text">Job Opportunities</h1>
						<p className="text-muted-text mt=2">Browse job postings from verified recruiters.</p>
					</div>

					<EmptyState
						title="No job postings yet"
						description="Check back soon for new opportunities."
						action={
							<Link to="/" className="text-sm text-primary-text hover:underline">Back to home</Link>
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
						<Link to="/" className="text-sm text-muted-text hover:text-primary-text">
							Home
						</Link>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Job Opportunities</h1>
					<p className="text-muted-text mt-2">Browse job postings from verified recruiters.</p>
				</div>

				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
					{postings.map((posting) => (
						<Card key={posting.id}>
							<CardHeader>
								<CardTitle>{posting.title}</CardTitle>
								<CardDescription>
									{posting.recruiter_profiles?.company_name || "Company"} · {posting.location || "Remote"} · {posting.employment_type.replace("_", " ")}
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-3">
								<p className="text-sm text-muted-text line-clamp-3">{posting.description}</p>
								<div className="flex flex-wrap gap-2">
									{posting.remote_allowed && (
										<span className="inline-flex items-center gap-1 text-xs text-primary-text bg-primary-text/10 px-2 py-1 rounded">Remote</span>
									)}
									{posting.equity_offered && (
										<span className="inline-flex items-center gap-1 text-xs text-accent-text bg-accent/10 px-2 py-1 rounded">Equity</span>
									)}
									{posting.visa_sponsorship && (
										<span className="inline-flex items-center gap-1 text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded">Visa Sponsorship</span>
									)}
								</div>
								{posting.salary_min || posting.salary_max ? (
									<div className="text-sm font-medium text-primary-text">
										{posting.currency} {posting.salary_min?.toLocaleString() || "0"} - {posting.salary_max?.toLocaleString() || "0"} / year
									</div>
								) : null}
							</CardContent>
							<CardFooter className="flex justify-between">
								<StatusBadge status="published" />
								<Link to={`/jobs/${posting.id}`} className="text-sm text-primary-text hover:underline">
									View Details
								</Link>
							</CardFooter>
						</Card>
					))}
				</div>
			</main>
		</div>
	);
}
