import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { submitSubmission, withdrawSubmission } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { StatusBadge } from "../components/shared";
import { EmptyState } from "../components/shared";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	await requireAuth(request);
	return {};
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
	const formData = await request.formData();
	const actionType = formData.get("action");

	if (actionType === "submit") {
		const result = await submitSubmission(request, formData);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect(`/submissions/${params.submissionId}`);
	}

	if (actionType === "withdraw") {
		const result = await withdrawSubmission(request, params.submissionId!);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect(`/submissions/${params.submissionId}`);
	}

	return Response.json({ error: "unknown_action" }, { status: 400 });
};

export default function SubmissionDetail() {
	const actionData = useActionData() as { error?: string } | undefined;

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

			<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
					</div>
				)}

				<EmptyState
					title="Submission detail view"
					description="Submit your draft, view status, or withdraw. The submission form and deadline enforcement are configured server-side."
					action={
						<Link to="/" className="ButtonTrigger">Back to home</Link>
					}
				/>
			</main>
		</div>
	);
}
