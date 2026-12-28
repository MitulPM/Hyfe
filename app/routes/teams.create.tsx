import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { getWorkspaceData } from "../server/queries/workspace";
import { createTeam } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";

import { EmptyState } from "../components/shared";

export const loader = async ({ request }: ActionFunctionArgs) => {
	const d = await getWorkspaceData(request);
	return { events: d.owned.filter(e=>e.published_at&&!e.cancelled_at), selected:new URL(request.url).searchParams.get("event")??"" };
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const result = await createTeam(request, await request.formData());
	if (result.error) {
		return Response.json({ error: result.error, issues: result.issues }, { status: 400 });
	}
	return redirect(`/teams/${result.team!.id}`);
};

export default function CreateTeam() {
	const {events,selected}=useLoaderData<typeof loader>();
	const actionData = useActionData() as { error?: string; issues?: { fieldErrors?: Record<string, string[]> } } | undefined;

	return (
		<div className="min-h-screen flex flex-col">

			<div className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Create team</h1>
					<p className="text-muted-text mt-2">
						Create a team for an event you're organizing. You'll be the first member.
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
							<CardTitle>Team details</CardTitle>
							<CardDescription>
								Choose a team name. The team is scoped to a single event.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-6">
							<div>
								<Label htmlFor="event_id">Event</Label>
<select id="event_id" name="event_id" required defaultValue={selected} className="w-full mt-2"><option value="" disabled>Select a published event</option>{events.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select>
{events.length===0&&<p className="text-muted-text text-sm mt-3">Team creation currently requires ownership of a published event. Participants can respond to team invitations.</p>}
</div>
							<div>
								<Label>Team name</Label>
								<Input name="name" placeholder="e.g. Team Nebula" required />
							</div>
						</CardContent>
						<CardFooter className="flex justify-end">
							<Button type="submit" className="w-auto" disabled={!events.length}>
								Create team
							</Button>
						</CardFooter>
					</Card>
				</form>
			</div>
		</div>
	);
}
