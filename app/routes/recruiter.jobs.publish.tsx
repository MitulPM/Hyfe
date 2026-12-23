import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { publishJobPosting } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";

export const loader = async ({ request }: ActionFunctionArgs) => {
	await requireAuth(request);
	return {};
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const formData = await request.formData();
	const postingId = formData.get("posting_id");
	if (!postingId) {
		return Response.json({ error: "posting_id required" }, { status: 400 });
	}
	const result = await publishJobPosting(request, postingId as string);
	if (result.error) {
		return Response.json({ error: result.error }, { status: 400 });
	}
	return redirect("/recruiter/jobs");
};

export default function PublishJob() {
	const actionData = useActionData() as { error?: string } | undefined;

	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<Link to="/" className="flex items-center gap-2">
							<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
						</Link>
						<Link to="/recruiter/jobs" className="text-sm text-muted-text hover:text-primary-text">
							← Back to job postings
						</Link>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Publish Job Posting</h1>
					<p className="text-muted-text mt-2">
						Are you sure you want to publish this job posting? It will become visible to talent.
					</p>
				</div>

				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
					</div>
				)}

				<form method="post">
					<Card className="p-6">
						<CardHeader>
							<CardTitle>Confirm Publication</CardTitle>
							<CardDescription>
								Once published, this job posting will be visible to all talent on the platform.
							</CardDescription>
						</CardHeader>
						<CardFooter className="flex justify-end gap-3">
							<Link to="/recruiter/jobs" className="ButtonTrigger">
								Cancel
							</Link>
							<Button type="submit" className="w-auto">
								Publish
							</Button>
						</CardFooter>
					</Card>
				</form>
			</main>
		</div>
	);
}
