import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { cancelInterview } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";

export const loader = async ({ request }: ActionFunctionArgs) => {
	await requireAuth(request);
	return {};
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const result = await cancelInterview(request, await request.formData());
	if (result.error) {
		return Response.json({ error: result.error }, { status: 400 });
	}
	return redirect("/recruiter/interviews");
};

export default function CancelInterview() {
	const actionData = useActionData() as { error?: string } | undefined;

	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<Link to="/" className="flex items-center gap-2">
							<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
						</Link>
						<Link to="/recruiter/interviews" className="text-sm text-muted-text hover:text-primary-text">
							← Back to interviews
						</Link>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Cancel Interview</h1>
					<p className="text-muted-text mt-2">
						Are you sure you want to cancel this interview? This action cannot be undone.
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
							<CardTitle>Confirm Cancellation</CardTitle>
							<CardDescription>
								The participant will be notified. You can reschedule later if needed.
							</CardDescription>
						</CardHeader>
						<CardContent>
							<p className="text-muted-text">This interview will be marked as cancelled and the time slot will be released.</p>
						</CardContent>
						<CardFooter className="flex justify-end gap-3">
							<Link to="/recruiter/interviews" className="ButtonTrigger variant=outline">
								Keep Interview
							</Link>
							<Button type="submit" variant="destructive" className="w-auto">
								Cancel Interview
							</Button>
						</CardFooter>
					</Card>
				</form>
			</main>
		</div>
	);
}
