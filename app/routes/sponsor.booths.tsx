import { Link, useLoaderData } from "react-router";
import { listMyBooths } from "../server/queries";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	await requireAuth(request);
	const { booths, error } = await listMyBooths(request);
	return { booths, error };
};

export default function MyBooths() {
	const { booths, error } = useLoaderData() as {
		booths: Array<{
			id: string;
			event_id: string;
			booth_number: string;
			status: string;
			tier_id: string | null;
			events?: { slug: string; title: string };
			sponsor_tiers?: { name: string; price_cents: number; currency: string };
		}>;
		error: string | null;
	};

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load booths</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen flex flex-col">

			<div className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="flex items-center justify-between mb-8">
					<div>
						<h1 className="text-2xl font-bold text-primary-text">My Booths</h1>
						<p className="text-muted-text mt-2">Manage your booth registrations across events.</p>
					</div>
					<Link to="/events" className="ButtonTrigger">
						Explore events
					</Link>
				</div>

				{!booths || booths.length === 0 && (
					<EmptyState
						title="No booth registrations"
						description="Explore published events and sponsorship opportunities."
						action={
							<Link to="/events" className="ButtonTrigger">
								Explore events
							</Link>
						}
					/>
				)}

				{booths && booths.length > 0 && (
					<div className="space-y-4">
						{booths.map((booth) => (
							<Card key={booth.id}>
								<CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
									<div>
										<CardTitle>{booth.events?.title || "Event"}</CardTitle>
										<CardDescription>
											{booth.sponsor_tiers?.name || "Tier unavailable"}
										</CardDescription>
									</div>
									<StatusBadge status={booth.status} />
								</CardHeader>
								<CardContent className="space-y-3">
									<div className="flex flex-wrap items-center gap-4 text-sm text-muted-text">
										<span>Booth: {booth.booth_number || "Not assigned"}</span>
										<span>·</span>
										<span>{booth.sponsor_tiers ? `${(booth.sponsor_tiers.price_cents / 100).toLocaleString()} ${booth.sponsor_tiers.currency}` : "Price unavailable"}</span>
									</div>
								</CardContent>
								<CardFooter className="flex items-center justify-between gap-2">
									{booth.events?.slug&&<Link to={`/events/${booth.events.slug}`} className="workspace-secondary">View event</Link>}
									{booth.status === "confirmed" && (
										<Link to="/sponsor/leads" className="text-sm text-primary-text hover:underline">
											View leads
										</Link>
									)}
								</CardFooter>
							</Card>
						))}
					</div>
				)}
			</div>
		</div>
	);
}
