import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
} from "react-router";
import { createEvent } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";

export const loader = async ({ request }: ActionFunctionArgs) => {
	await requireAuth(request);
	return {};
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const result = await createEvent(request, await request.formData());
	if (result.error) {
		return Response.json(
			{ error: result.error, issues: result.issues },
			{ status: 400 }
		);
	}
	return redirect(`/events/${result.event!.slug}`);
};

export default function CreateEvent() {
	const actionData = useActionData() as { error?: string; issues?: { fieldErrors?: Record<string, string[]> } } | undefined;

	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<Link to="/" className="flex items-center gap-2">
							<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
						</Link>
						<a href="/auth/login" className="text-sm text-muted-text hover:text-primary-text">
							Sign in
						</a>
					</div>
				</div>
			</header>

			<div className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Create event</h1>
					<p className="text-muted-text mt-2">
						Create a draft hackathon. Publish it when ready — participants can only see
						published events.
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
							<CardTitle>Event details</CardTitle>
							<CardDescription>
								All fields can be edited before publishing. Once published, the event
								is visible to participants.
							</CardDescription>
						</CardHeader>
						<CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<div className="col-span-2 md:col-span-1">
								<Label>Event title</Label>
								<Input
									name="title"
									placeholder="e.g. Summer Hackathon 2026"
									required
								/>
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label>Summary</Label>
								<Input name="summary" placeholder="One-line description" />
							</div>
							<div className="col-span-2">
								<Label>Description</Label>
								<Input name="description" placeholder="Full event description" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label>Mode</Label>
								<Input name="mode" type="text" list="mode-list" defaultValue="in_person" />
								<datalist id="mode-list">
									<option value="in_person" />
									<option value="online" />
									<option value="hybrid" />
								</datalist>
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label>City</Label>
								<Input name="city" placeholder="e.g. Berlin" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label>Venue</Label>
								<Input name="venue" placeholder="e.g. Main Hall" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label>Timezone</Label>
								<Input name="timezone" placeholder="UTC" defaultValue="UTC" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label>Starts at</Label>
								<Input name="starts_at" type="datetime-local" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label>Ends at</Label>
								<Input name="ends_at" type="datetime-local" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label>Capacity (0 = unlimited)</Label>
								<Input name="capacity" type="number" defaultValue="0" min="0" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label>Min team size</Label>
								<Input name="team_min" type="number" defaultValue="1" min="1" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label>Max team size</Label>
								<Input name="team_max" type="number" defaultValue="1" min="1" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<div className="flex items-center gap-2">
									<input
										id="judging_enabled"
										name="judging_enabled"
										type="checkbox"
										className="rounded border-input bg-background"
										defaultChecked={false}
									/>
									<label htmlFor="judging_enabled" className="text-sm">
										Enable judging
									</label>
								</div>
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
