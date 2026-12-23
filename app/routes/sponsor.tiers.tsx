import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { listEventSponsorTiers } from "../server/queries";
import { createSponsorTier as createTierCommand, updateSponsorTier as updateTierCommand } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	await requireAuth(request);
	const { tiers, error } = await listEventSponsorTiers(request, params.eventId!);
	return { tiers, error, eventId: params.eventId };
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const formData = await request.formData();
	const actionType = formData.get("action");

	if (actionType === "create") {
		const result = await createTierCommand(request, formData);
		if (result.error) {
			return Response.json({ error: result.error, issues: result.issues }, { status: 400 });
		}
		return redirect(request.headers.get("referer") || "/");
	}

	if (actionType === "update") {
		const result = await updateTierCommand(request, formData);
		if (result.error) {
			return Response.json({ error: result.error, issues: result.issues }, { status: 400 });
		}
		return redirect(request.headers.get("referer") || "/");
	}

	return Response.json({ error: "unknown_action" }, { status: 400 });
};

export default function SponsorTiers() {
	const { tiers, error, eventId } = useLoaderData() as {
		tiers: Array<{
			id: string;
			name: string;
			description: string;
			price_cents: number;
			currency: string;
			max_sponsors: number | null;
			booth_size: string;
			logo_on_website: boolean;
			speaking_slot_minutes: number;
		}>;
		error: string | null;
		eventId: string;
	};
	const actionData = useActionData() as { error?: string; issues?: any } | undefined;

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load tiers</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<Link to="/" className="flex items-center gap-2">
							<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
						</Link>
						<Link to={`/events/${eventId}`} className="text-sm text-muted-text hover:text-primary-text">
							← Back to event
						</Link>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="flex items-center justify-between mb-8">
					<div>
						<h1 className="text-2xl font-bold text-primary-text">Sponsorship Tiers</h1>
						<p className="text-muted-text mt-2">Manage sponsorship packages for this event.</p>
					</div>
					<Link to="/sponsor/tier/create" className="ButtonTrigger">
						Create Tier
					</Link>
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

				{!tiers || tiers.length === 0 && (
					<EmptyState
						title="No sponsorship tiers yet"
						description="Create your first sponsorship tier to start accepting sponsors."
						action={
							<Link to="/sponsor/tier/create" className="ButtonTrigger">
								Create Tier
							</Link>
						}
					/>
				)}

				{tiers && tiers.length > 0 && (
					<div className="space-y-4">
						{tiers.map((tier) => (
							<Card key={tier.id} className="p-6">
								<CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
									<div>
										<CardTitle>{tier.name}</CardTitle>
										<CardDescription>
											{`${(tier.price_cents / 100).toLocaleString()} ${tier.currency}`}
											{tier.max_sponsors && ` · Max ${tier.max_sponsors} sponsors`}
										</CardDescription>
									</div>
									<StatusBadge status="active" />
								</CardHeader>
								<CardContent className="space-y-3">
									{tier.description && (
										<p className="text-sm text-muted-text">{tier.description}</p>
									)}
									<div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
										<div>
											<span className="text-muted-text">Booth</span>
											<p className="text-primary-text">{tier.booth_size || "Standard"}</p>
										</div>
										<div>
											<span className="text-muted-text">Speaking</span>
											<p className="text-primary-text">{tier.speaking_slot_minutes ? `${tier.speaking_slot_minutes} min` : "None"}</p>
										</div>
										<div>
											<span className="text-muted-text">Website Logo</span>
											<p className="text-primary-text">{tier.logo_on_website ? "Yes" : "No"}</p>
										</div>
										<div>
											<span className="text-muted-text">Max Sponsors</span>
											<p className="text-primary-text">{tier.max_sponsors || "Unlimited"}</p>
										</div>
									</div>
								</CardContent>
								<CardFooter className="flex justify-end gap-2">
									<form method="post">
										<input type="hidden" name="action" value="update" />
										<input type="hidden" name="tier_id" value={tier.id} />
										<Button type="submit" variant="outline" size="sm">Edit</Button>
									</form>
								</CardFooter>
							</Card>
						))}
					</div>
				)}
			</main>
		</div>
	);
}
