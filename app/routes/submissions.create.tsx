import { RouteForm } from "../components/route-form";
import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { getWorkspaceData } from "../server/queries/workspace";
import { createSubmission } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";
import { EmptyState } from "../components/shared";

export const loader = async ({ request }: ActionFunctionArgs) => {
	const d=await getWorkspaceData(request,["teams"]);const params=new URL(request.url).searchParams;const event=params.get("event");const teams=event?d.teams.filter(t=>t.event_id===event):d.teams;return {teams,selected:params.get("team")??(teams.length===1?teams[0].id:"")};
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const form=await request.formData();const d=await getWorkspaceData(request,["teams"]);const team=d.teams.find(t=>t.id===form.get("team_id"));if(!team)return Response.json({error:"Select a team you belong to"},{status:403});form.set("event_id",team.event_id);const result = await createSubmission(request, form);
	if (result.error) {
		return Response.json({ error: result.error, issues: result.issues }, { status: 400 });
	}
	return redirect(`/submissions/${result.submission!.id}`);
};

export default function CreateSubmission() {
	const {teams,selected}=useLoaderData<typeof loader>();
	const actionData = useActionData() as { error?: string; issues?: { fieldErrors?: Record<string, string[]> } } | undefined;

	return (
		<div className="min-h-screen flex flex-col">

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

				<RouteForm method="post">
					<Card className="p-6">
						<CardHeader>
							<CardTitle>Submission details</CardTitle>
							<CardDescription>
								Fill in your team's project information. Drafts can be edited before submitting.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-6">
							<div><Label htmlFor="team_id">Team</Label><select id="team_id" name="team_id" defaultValue={selected} required className="w-full mt-2"><option value="" disabled>Select your team</option>{teams.map(t=><option key={t.id} value={t.id}>{t.name}{t.events?` · ${t.events.title}`:""}</option>)}</select>{!teams.length&&<p className="text-sm text-muted-text mt-2">Join an event team first.</p>}</div>
							<div>
								<Label htmlFor="field-title">Title</Label>
								<Input id="field-title" name="title" placeholder="e.g. Project Nebula" required />
							</div>
							<div>
								<Label htmlFor="field-description">Description</Label>
								<textarea id="field-description" name="description" placeholder="What does your project do?" rows={4} className="w-full"/>
							</div>
							<div>
								<Label htmlFor="field-repo_url">Repository URL</Label>
								<Input id="field-repo_url" name="repo_url" type="url" placeholder="https://github.com/team/repo" />
							</div>
							<div>
								<Label htmlFor="field-demo_url">Demo URL</Label>
								<Input id="field-demo_url" name="demo_url" type="url" placeholder="https://demo.example.com" />
							</div>
						</CardContent>
						<CardFooter className="flex justify-end">
							<Button type="submit" className="w-auto" disabled={!teams.length}>
								Create draft
							</Button>
						</CardFooter>
					</Card>
				</RouteForm>
			</div>
		</div>
	);
}
