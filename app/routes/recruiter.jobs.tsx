import {
	Link,
	useLoaderData,
} from "react-router";
import { listMyJobPostings } from "../server/queries";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	await requireAuth(request);
	const { postings, error } = await listMyJobPostings(request);
	return { postings, error };
};

export default function MyJobPostings() {
	const { postings, error } = useLoaderData() as {
		postings: Array<{
			id: string;
			title: string;
			status: string;
			location: string;
			remote_allowed: boolean;
			employment_type: string;
			created_at: string;
			published_at: string | null;
		}>;
		error: string | null;
	};

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load job postings</h1>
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
							<Link to="/recruiter/interviews" className="text-sm text-muted-text hover:text-primary-text">
								Interviews
							</Link>
						</nav>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="flex items-center justify-between mb-8">
					<div>
						<h1 className="text-2xl font-bold text-primary-text">Job Postings</h1>
						<p className="text-muted-text mt-2">
							Manage your job listings. Published postings are visible to talent.
						</p>
					</div>
					<Link to="/recruiter/jobs/create" className="ButtonTrigger">
						Create Job Posting
					</Link>
				</div>

				{!postings || postings.length === 0 && (
					<EmptyState
						title="No job postings yet"
						description="Create your first job posting to start attracting talent."
						action={
							<Link to="/recruiter/jobs/create" className="ButtonTrigger">
								Create Job Posting
							</Link>
						}
					/>
				)}

				{postings && postings.length > 0 && (
					<div className="space-y-4">
						{postings.map((posting) => (
							<Card key={posting.id}>
								<CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
									<div>
										<CardTitle>{posting.title}</CardTitle>
										<CardDescription>
											{posting.location || "Location not specified"} · {posting.employment_type.replace("_", " ")}
											{posting.remote_allowed && " · Remote"}
										</CardDescription>
									</div>
									<StatusBadge status={posting.status} />
								</CardHeader>
								<CardContent className="space-y-2">
									<div className="flex items-center gap-4 text-sm text-muted-text">
										<span>Created: {new Date(posting.created_at).toLocaleDateString()}</span>
										{posting.published_at && (
											<span>Published: {new Date(posting.published_at).toLocaleDateString()}</span>
										)}
									</div>
								</CardContent>
								<CardFooter className="flex items-center justify-between gap-2">
									<Link to={`/recruiter/jobs/${posting.id}`} className="text-sm text-primary-text hover:underline">
										{posting.status === "draft" ? "Edit" : "View"}
									</Link>
									{posting.status === "draft" && (
										<form method="post" action="/recruiter/jobs/publish">
											<input type="hidden" name="posting_id" value={posting.id} />
											<Button type="submit" size="sm">Publish</Button>
										</form>
									)}
								</CardFooter>
							</Card>
						))}
					</div>
				)}
			</main>
		</div>
	);
}
