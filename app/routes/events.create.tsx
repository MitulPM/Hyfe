import { RouteForm } from "../components/route-form";
import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
} from "react-router";
import { createEvent } from "../server/commands";
import { requireAuth, hasRole } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";

export const loader = async ({ request }: ActionFunctionArgs) => {
	const auth = await requireAuth(request);
	if (!hasRole(auth.profile, "organizer")) throw redirect("/app/organize");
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
	return redirect(`/app/event/${result.event!.id}`);
};

export default function CreateEvent() {
	const actionData = useActionData() as { error?: string; issues?: { fieldErrors?: Record<string, string[]> } } | undefined;

	return (
		<div className="min-h-screen flex flex-col">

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

				<RouteForm method="post">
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
								<Label htmlFor="field-title">Event title</Label>
								<Input id="field-title"
									name="title"
									placeholder="e.g. Summer Hackathon 2026"
									required
								/>
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-summary">Summary</Label>
								<Input id="field-summary" name="summary" placeholder="One-line description" />
							</div>
							<div className="col-span-2">
								<Label htmlFor="field-description">Description</Label>
								<textarea id="field-description" name="description" placeholder="What should participants know?" rows={5} className="w-full mt-2" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-mode">Mode</Label>
								<select id="field-mode" name="mode" defaultValue="in_person" className="w-full"><option value="in_person">In person</option><option value="online">Online</option><option value="hybrid">Hybrid</option></select>
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-city">City</Label>
								<Input id="field-city" name="city" placeholder="e.g. Berlin" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-venue">Venue</Label>
								<Input id="field-venue" name="venue" placeholder="e.g. Main Hall" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-timezone">Timezone</Label>
								<Input id="field-timezone" name="timezone" placeholder="UTC" defaultValue="UTC" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-starts_at">Starts at (UTC)</Label>
								<Input id="field-starts_at" name="starts_at" type="datetime-local" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-ends_at">Ends at (UTC)</Label>
								<Input id="field-ends_at" name="ends_at" type="datetime-local" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-capacity">Capacity (0 = unlimited)</Label>
								<Input id="field-capacity" name="capacity" type="number" defaultValue="0" min="0" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-team_min">Min team size</Label>
								<Input id="field-team_min" name="team_min" type="number" defaultValue="1" min="1" />
							</div>
							<div className="col-span-2 md:col-span-1">
								<Label htmlFor="field-team_max">Max team size</Label>
								<Input id="field-team_max" name="team_max" type="number" defaultValue="1" min="1" />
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
				</RouteForm>
			</div>
		</div>
	);
}
