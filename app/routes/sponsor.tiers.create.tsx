import { RouteForm } from "../components/route-form";
import { scopedId } from "../server/event-scope";
import { createClient } from "../server/db/supabase/server";
import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { createSponsorTier } from "../server/commands";
import { requireAuth, hasRole } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";
import { EmptyState } from "../components/shared";

export const loader = async ({ request }: ActionFunctionArgs) => {
	const auth=await requireAuth(request);const eventId=scopedId(request,"event","/app/organize");if(!hasRole(auth.profile,"organizer"))throw redirect("/app/organize");const {data:event}=await createClient(request).from("events").select("id,title,published_at,cancelled_at").eq("id",eventId).eq("owner_id",auth.user!.id).maybeSingle();if(!event||!event.published_at||event.cancelled_at)throw redirect(`/app/event/${eventId}`);return {event};
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const eventId=scopedId(request,"event","/app/organize");const auth=await requireAuth(request);if(!hasRole(auth.profile,"organizer"))return Response.json({error:"Organizer approval required"},{status:403});const form=await request.formData();form.set("event_id",eventId);const result = await createSponsorTier(request, form);
	if (result.error) {
		return Response.json({ error: result.error, issues: result.issues }, { status: 400 });
	}
	return redirect(`/sponsor/tiers?event=${eventId}`);
};

export default function CreateSponsorTier() {
	const {event}=useLoaderData<typeof loader>();
	const actionData = useActionData() as { error?: string; issues?: any } | undefined;

	return (
		<div className="min-h-screen flex flex-col">

			<div className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8"><Link className="workspace-back" to={`/sponsor/tiers?event=${event.id}`}>← {event.title}</Link>
					<h1 className="text-2xl font-bold text-primary-text">Create Sponsorship Tier</h1>
					<p className="text-muted-text mt-2">
						Define a sponsorship package with benefits and pricing.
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
							<CardTitle>Tier Details</CardTitle>
							<CardDescription>
								Define the sponsorship package name, pricing, and core details.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-6">
							<div>
								<Label htmlFor="field-name">Tier Name</Label>
								<Input id="field-name" name="name" placeholder="e.g. Platinum Sponsor" required />
							</div>
							<div>
								<Label htmlFor="field-description">Description</Label>
								<textarea id="field-description"
									name="description"
									className="w-full min-h-[100px] rounded-lg border border-input bg-background px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-accent"
									placeholder="What does this tier include?"
								></textarea>
							</div>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
								<div>
									<Label htmlFor="field-price_cents">Price (cents)</Label>
									<Input id="field-price_cents" name="price_cents" type="number" placeholder="e.g. 50000" required min="0" />
								</div>
								<div>
									<Label htmlFor="field-currency">Currency</Label>
									<Input id="field-currency" name="currency" defaultValue="USD" />
								</div>
							</div>
							<div>
								<Label htmlFor="field-max_sponsors">Max Sponsors (optional)</Label>
								<Input id="field-max_sponsors" name="max_sponsors" type="number" placeholder="Leave empty for unlimited" min="1" />
							</div>
						</CardContent>
						<CardFooter className="flex justify-end">
							<Button type="submit" className="w-auto">
								Create Tier
							</Button>
						</CardFooter>
					</Card>
				</RouteForm>
			</div>
		</div>
	);
}
