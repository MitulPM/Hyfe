import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { listEventSponsorTiers, getMySponsorProfile } from "../server/queries";
import { registerForTier } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	await requireAuth(request);
	const [sponsorResult, tiersResult] = await Promise.all([
		getMySponsorProfile(request),
		listEventSponsorTiers(request, ""), // This will need eventId, but we'll filter in the component
	]);
	return { sponsor: sponsorResult.profile, tiers: tiersResult.tiers, error: sponsorResult.error || tiersResult.error };
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const result = await registerForTier(request, await request.formData());
	if (result.error) {
		return Response.json({ error: result.error }, { status: 400 });
	}
	return redirect("/sponsor/booths");
};

export default function RegisterForTier() {
	const { sponsor, tiers, error } = useLoaderData() as {
		sponsor: {
			id: string;
			user_id: string;
			company_name: string;
			company_website: string;
			company_size: string;
			industry: string;
			verified: boolean;
			verified_at: string | null;
			verified_by: string | null;
			bio: string;
			sponsorship_intent: string;
			created_at: string;
			updated_at: string;
		} | null;
		tiers: Array<{
			id: string;
			event_id: string;
			name: string;
			description: string;
			price_cents: number;
			currency: string;
			max_sponsors: number | null;
			logo_on_website: boolean;
			speaking_slot_minutes: number;
		}>;
		error: string | null;
	};
	const actionData = useActionData() as { error?: string } | undefined;

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load registration</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	if (!sponsor) {
		return (
			<div className="min-h-screen flex flex-col">
				<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
					<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
						<div className="flex items-center justify-between h-16">
							<Link to="/" className="flex items-center gap-2">
								<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
							</Link>
						</div>
					</div>
				</header>

				<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
					<EmptyState
						title="No sponsor profile"
						description="You need to be an approved sponsor to register for events."
						action={
							<Link to="/sponsor/profile" className="text-sm text-primary-text hover:underline">
								Create Profile
							</Link>
						}
					/>
				</main>
			</div>
		);
	}

	const availableTiers = tiers.filter((tier) => !tier.max_sponsors || tier.max_sponsors > 0);

	if (!tiers || tiers.length === 0) {
		return (
			<div className="min-h-screen flex flex-col">
				<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
					<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
						<div className="flex items-center justify-between h-16">
							<Link to="/" className="flex items-center gap-2">
								<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
							</Link>
							<Link to="/sponsor/profile" className="text-sm text-muted-text hover:text-primary-text">
								Profile
							</Link>
						</div>
					</div>
				</header>

				<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
					<EmptyState
						title="No sponsorship tiers available"
						description="Check back later for available sponsorship opportunities."
						action={
							<Link to="/events" className="text-sm text-primary-text hover:underline">
								Browse Events
							</Link>
						}
					/>
				</main>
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
						<Link to="/sponsor/profile" className="text-sm text-muted-text hover:text-primary-text">
							Profile
						</Link>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Register for Sponsorship</h1>
					<p className="text-muted-text mt=2">Choose a sponsorship tier at an event you'd like to sponsor.</p>
				</div>

				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
					</div>
				)}

				{!availableTiers || availableTiers.length === 0 && (
					<EmptyState
						title="No available sponsorship tiers"
						description="All tiers are full or no events have open sponsorship."
					/>
				)}

				{availableTiers && availableTiers.length > 0 && (
					<form method="post">
						<Card className="p-6">
							<CardHeader>
								<CardTitle>Select Sponsorship Tier</CardTitle>
								<CardDescription>
									Choose a tier to register for. Your booth will be assigned after confirmation.
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-6">
								{availableTiers.map((tier) => (
									<Card key={tier.id} className="border-primary-text/20 border-2 p-4">
										<CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
											<div>
												<CardTitle>{tier.name}</CardTitle>
												<CardDescription>
													{(tier.price_cents / 100).toLocaleString()} {tier.currency} · {tier.max_sponsors ? `Max ${tier.max_sponsors} sponsors` : "Unlimited spots"}
												</CardDescription>
											</div>
										</CardHeader>
										<CardContent className="space-y-3">
											<p className="text-sm text-muted-text">{tier.description || "No description"}</p>
											<div className="flex flex-wrap gap-2 text-sm text-muted-text">
												<span>Speaking: {tier.speaking_slot_minutes ? `${tier.speaking_slot_minutes} min` : "None"}</span>
												<span>·</span>
												<span>Website Logo: {tier.logo_on_website ? "Yes" : "No"}</span>
											</div>
										</CardContent>
										<CardFooter className="flex justify-end">
											<form method="post">
												<input type="hidden" name="action" value="register" />
												<input type="hidden" name="event_id" value={tier.event_id} />
												<input type="hidden" name="tier_id" value={tier.id} />
												<Button type="submit">Register</Button>
											</form>
										</CardFooter>
									</Card>
								))}
							</CardContent>
						</Card>
					</form>
				)}
			</main>
		</div>
	);
}
