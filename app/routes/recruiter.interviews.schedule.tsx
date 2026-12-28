import { RouteForm } from "../components/route-form";
import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { scheduleInterview } from "../server/commands";
import { listMyInterviews } from "../server/queries";
import { listEventRegistrations } from "../server/queries";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";
import { EmptyState } from "../components/shared";

export const loader = async ({ request }: ActionFunctionArgs) => {
	await requireAuth(request);
	const { interviews, error } = await listMyInterviews(request);
	return { interviews, error };
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const result = await scheduleInterview(request, await request.formData());
	if (result.error) {
		return Response.json({ error: result.error }, { status: 400 });
	}
	return redirect(`/recruiter/interviews`);
};

export default function ScheduleInterview() {
	const actionData = useActionData() as { error?: string } | undefined;
	const { interviews } = useLoaderData() as { interviews: Array<{
		event_id: string;
		events?: { title: string };
		registrations?: Array<{ user_id: string }>;
		submissions?: Array<{ id: string }>;
	}>; error: string | null };

	return (
		<div className="min-h-screen flex flex-col">

			<div className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Schedule Interview</h1>
					<p className="text-muted-text mt-2">
						Schedule an interview with a registered participant for an event you're recruiting for.
					</p>
				</div>

				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
					</div>
				)}

				{!interviews || interviews.length === 0 && (
					<EmptyState
						title="No interviews available"
						description="You don't have any interviews to schedule participants for. Make sure you have verified recruiter status and published events."
						action={
							<Link to="/recruiter/profile" className="text-sm text-primary-text hover:underline">
								Check profile
							</Link>
						}
					/>
				)}

				{interviews && interviews.length > 0 && (
					<RouteForm method="post">
						<Card className="p-6">
							<CardHeader>
								<CardTitle>Schedule new interview</CardTitle>
								<CardDescription>
									Select a participant from your events and schedule an interview time.
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-6">
								<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
									<div className="col-span-2 md:col-span-1">
										<Label htmlFor="field-event_id">Event</Label>
										<Input id="field-event_id"
											name="event_id"
											type="text"
											list="event-list"
											placeholder="Select an event"
											required
										/>
										<datalist id="event-list">
											{interviews.map((i: any) => (
												<option key={i.event_id} value={i.event_id}>
													{i.events?.title || i.event_id}
												</option>
											))}
										</datalist>
									</div>
									<div className="col-span-2 md:col-span-1">
										<Label htmlFor="field-participant_id">Participant</Label>
										<Input id="field-participant_id"
											name="participant_id"
											type="text"
											list="participant-list"
											placeholder="Select a participant"
											required
										/>
										<datalist id="participant-list">
											{interviews.flatMap((i: any) => i.events?.registrations?.map((r: any) => r.user_id) || []).map((uid: string) => (
												<option key={uid} value={uid} />
											))}
										</datalist>
									</div>
									<div className="col-span-2 md:col-span-1">
										<Label htmlFor="field-submission_id">Submission (optional)</Label>
										<Input id="field-submission_id"
											name="submission_id"
											type="text"
											list="submission-list"
											placeholder="Select a submission"
										/>
										<datalist id="submission-list">
											{interviews.flatMap((i: any) => i.submissions?.map((s: any) => s.id) || []).map((sid: string) => (
												<option key={sid} value={sid} />
											))}
										</datalist>
									</div>
									<div className="col-span-2 md:col-span-1">
										<Label htmlFor="field-scheduled_at">Date & Time</Label>
										<Input id="field-scheduled_at" name="scheduled_at" type="datetime-local" required />
									</div>
									<div className="col-span-2 md:col-span-1">
										<Label htmlFor="field-duration_minutes">Duration (minutes)</Label>
										<Input id="field-duration_minutes" name="duration_minutes" type="number" defaultValue="30" min="15" max="120" required />
									</div>
									<div className="col-span-2 md:col-span-1">
										<Label htmlFor="field-meeting_link">Meeting Link (optional)</Label>
										<Input id="field-meeting_link" name="meeting_link" type="url" placeholder="https://meet.example.com/..." />
									</div>
								</div>
							</CardContent>
							<CardFooter className="flex justify-end">
								<Button type="submit" className="w-auto">
									Schedule Interview
								</Button>
							</CardFooter>
						</Card>
					</RouteForm>
				)}
			</div>
		</div>
	);
}
