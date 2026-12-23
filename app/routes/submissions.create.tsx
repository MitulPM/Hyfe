import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { createSubmission } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";
import { EmptyState } from "../components/shared";

export const loader = async ({ request }: ActionFunctionArgs) => {
	await requireAuth(request);
	return {};
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const result = await createSubmission(request, await request.formData());
	if (result.error) {
		return Response.json({ error: result.error, issues: result.issues }, { status: 400 });
	}
	return redirect(`/submissions/${result.submission!.id}`);
};

export default function CreateSubmission() {
	const actionData = useActionData() as { error?: string; issues?: { fieldErrors?: Record<string, string[]> } } | undefined;

	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<Link to="/" className="flex items-center gap-2">
							<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
						</Link>
						<Link to="/submissions" className="text-sm text-muted-text hover:text-primary-text">
							← Back to submission
						</Link>
					</div>
				</div>
			</header>

			<div className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Create submission</h1>
					<p className="text-muted-text mt-2">
						Create a draft submission for your team. You can edit it before submitting.
					</p>
				</div>

				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
						{actionData?.issues && (
							<ul className="mt-2 text-xs list-disc list-inside text-destructive-dark">
								{Object.entries(actionData.issues.fieldErrors || {}).map(([field, msgs]) => (
									<li key={field}>
										{field}: {(msgs as string[]).join(", ")}
									</li>
								))}
							</ul>
						)}
					</div>
				)}

				<form method="post">
					<Card className="p-6">
						<CardHeader>
							<CardTitle>Submission details</CardTitle>
							<CardDescription>
								Fill in your team's project information. Drafts can be edited before submitting.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-6">
							<EmptyState
								title="Select a team and event"
								description="You must be a member of a team for an event to create a submission."
								action={
									<Link to="/teams" className="text-sm text-primary-text hover:underline">
										View my teams
									</Link>
								}
							/>
							<div>
								<Label>Title</Label>
								<Input name="title" placeholder="e.g. Project Nebula" required />
							</div>
							<div>
								<Label>Description</Label>
								<Input name="description" placeholder="What does your project do?" />
							</div>
							<div>
								<Label>Repository URL</Label>
								<Input name="repo_url" type="url" placeholder="https://github.com/team/repo" />
							</div>
							<div>
								<Label>Demo URL</Label>
								<Input name="demo_url" type="url" placeholder="https://demo.example.com" />
							</div>
						</CardContent>
						<CardFooter className="flex justify-end">
							<Button type="submit" className="w-auto">
								Create draft
							</Button>
						</CardFooter>
					</Card>
				</form>
			</div>
		</div>
	);
}
