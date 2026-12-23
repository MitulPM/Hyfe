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
			<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<Link to="/" className="flex items-center gap-2">
							<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
						</Link>
						<nav className="flex items-center gap-4">
							<Link to="/sponsor/profile" className="text-sm text-muted-text hover:text-primary-text">
								Profile
							</Link>
							<Link to="/sponsor/leads" className="text-sm text-muted-text hover:text-primary-text">
								Leads
							</Link>
							<Link to="/sponsor/roi" className="text-sm text-muted-text hover:text-primary-text">
								ROI
							</Link>
						</nav>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="flex items-center justify-between mb-8">
					<div>
						<h1 className="text-2xl font-bold text-primary-text">My Booths</h1>
						<p className="text-muted-text mt=2">Manage your booth registrations across events.</p>
					</div>
					<Link to="/sponsor/register" className="ButtonTrigger">
						Register for Event
					</Link>
				</div>

				{!booths || booths.length === 0 && (
					<EmptyState
						title="No booth registrations"
						description="Register for sponsorship tiers at events to get a booth."
						action={
							<Link to="/sponsor/register" className="ButtonTrigger">
								Register for Event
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
											{booth.events?.slug} · {booth.sponsor_tiers?.name || "Tier"}
										</CardDescription>
									</div>
									<StatusBadge status={booth.status} />
								</CardHeader>
								<CardContent className="space-y-3">
									<div className="flex flex-wrap items-center gap-4 text-sm text-muted-text">
										<span>Booth: {booth.booth_number || "Not assigned"}</span>
										<span>·</span>
										<span>{booth.sponsor_tiers?.price_cents ? `${(booth.sponsor_tiers.price_cents / 100).toLocaleString()} ${booth.sponsor_tiers.currency}` : "Free"}</span>
									</div>
								</CardContent>
								<CardFooter className="flex items-center justify-between gap-2">
									<Link to={`/sponsor/booths/${booth.id}`} className="text-sm text-primary-text hover:underline">
										View Booth
									</Link>
									{booth.status === "confirmed" && (
										<Link to={`/sponsor/leads?booth=${booth.id}`} className="text-sm text-primary-text hover:underline">
											Capture Leads
										</Link>
									)}
								</CardFooter>
							</Card>
						))}
					</div>
				)}
			</main>
		</div>
	);
}
