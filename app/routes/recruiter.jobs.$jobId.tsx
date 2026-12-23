import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { updateJobPosting, publishJobPosting } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	await requireAuth(request);
	return { postingId: params.jobId };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
	const formData = await request.formData();
	const actionType = formData.get("action");

	if (actionType === "update") {
		const result = await updateJobPosting(request, formData);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect(`/recruiter/jobs/${params.jobId}`);
	}

	if (actionType === "publish") {
		const result = await publishJobPosting(request, params.jobId!);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect(`/recruiter/jobs/${params.jobId}`);
	}

	return Response.json({ error: "unknown_action" }, { status: 400 });
};

export default function JobPostingDetail() {
	const { postingId } = useLoaderData() as { postingId: string };
	const actionData = useActionData() as { error?: string; issues?: { fieldErrors?: Record<string, string[]> } } | undefined;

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
					<input type="hidden" name="action" value="update" />
					<Card className="p-6">
						<CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
							<div>
								<CardTitle>Job Posting Details</CardTitle>
								<CardDescription>
									Edit your job posting. Drafts can be edited before publishing.
								</CardDescription>
							</div>
						</CardHeader>
						<CardContent className="space-y-6">
							<div>
								<Label>Job Title</Label>
								<Input name="title" placeholder="e.g. Senior Frontend Engineer" required />
							</div>
							<div>
								<Label>Description</Label>
								<textarea
									name="description"
									className="w-full min-h-[150px] rounded-lg border border-input bg-background px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-accent"
									placeholder="Describe the role, responsibilities, requirements, and benefits..."
									required
								></textarea>
							</div>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
								<div>
									<Label>Location</Label>
									<Input name="location" placeholder="e.g. San Francisco, CA" />
								</div>
								<div>
									<Label>Employment Type</Label>
									<Input
										name="employment_type"
										type="text"
										list="employment-type-list"
										defaultValue="full_time"
									/>
									<datalist id="employment-type-list">
										<option value="full_time" />
										<option value="part_time" />
										<option value="contract" />
										<option value="internship" />
									</datalist>
								</div>
							</div>
							<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
								<div>
									<Label>Min Salary</Label>
									<Input name="salary_min" type="number" placeholder="e.g. 120000" min="0" />
								</div>
								<div>
									<Label>Max Salary</Label>
									<Input name="salary_max" type="number" placeholder="e.g. 180000" min="0" />
								</div>
								<div>
									<Label>Currency</Label>
									<Input name="currency" defaultValue="USD" />
								</div>
							</div>
							<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
								<div>
									<Label>Remote Allowed</Label>
									<div className="flex items-center gap-2">
										<input
											id="remote_allowed"
											name="remote_allowed"
											type="checkbox"
											className="rounded border-input bg-background"
											defaultChecked={false}
										/>
										<label htmlFor="remote_allowed" className="text-sm">Yes, remote work allowed</label>
									</div>
								</div>
								<div>
									<Label>Equity Offered</Label>
									<div className="flex items-center gap-2">
										<input
											id="equity_offered"
											name="equity_offered"
											type="checkbox"
											className="rounded border-input bg-background"
											defaultChecked={false}
										/>
										<label htmlFor="equity_offered" className="text-sm">Yes, equity offered</label>
									</div>
								</div>
								<div>
									<Label>Visa Sponsorship</Label>
									<div className="flex items-center gap-2">
										<input
											id="visa_sponsorship"
											name="visa_sponsorship"
											type="checkbox"
											className="rounded border-input bg-background"
											defaultChecked={false}
										/>
										<label htmlFor="visa_sponsorship" className="text-sm">Yes, visa sponsorship available</label>
									</div>
								</div>
							</div>
						</CardContent>
						<CardFooter className="flex flex-col sm:flex-row gap-3 justify-end">
							<Button type="submit" className="w-auto sm:w-auto">
								Save Changes
							</Button>
							<form method="post">
								<input type="hidden" name="action" value="publish" />
								<Button type="submit" variant="outline" className="w-auto sm:w-auto">
									Publish
								</Button>
							</form>
						</CardFooter>
					</Card>
				</form>
			</main>
		</div>
	);
}
