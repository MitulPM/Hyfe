import { Link, useLoaderData } from "react-router";
import { listEventSponsorBooths } from "../server/queries";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	const { booths, error } = await listEventSponsorBooths(request, params.eventId!);
	return { booths, error, eventId: params.eventId };
};

export default function EventSponsors() {
	const { booths, error, eventId } = useLoaderData() as {
		booths: Array<{
			id: string;
			sponsor_id: string;
			booth_number: string;
			status: string;
			sponsors?: { company_name: string; company_website: string; company_size: string; industry: string; bio: string };
			sponsor_tiers?: { name: string; price_cents: number; currency: string; booth_size: string; logo_on_website: boolean; speaking_slot_minutes: number };
		}>;
		error: string | null;
		eventId: string;
	};

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load sponsors</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	if (!booths || booths.length === 0) {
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
				<main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
					<EmptyState
						title="No sponsors yet"
						description="Sponsors will appear here once confirmed."
					/>
				</main>
			</div>
		);
	}

	const confirmedBooths = booths.filter((b) => b.status === "confirmed");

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

			<main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Event Sponsors</h1>
					<p className="text-muted-text mt-2">Our sponsors make this event possible.</p>
				</div>

				{confirmedBooths.length === 0 ? (
					<EmptyState
						title="No sponsors yet"
						description="Sponsors will appear here once confirmed."
					/>
				) : (
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
						{confirmedBooths.map((booth) => (
							<Card key={booth.id} className="h-full">
								<CardHeader>
									<CardTitle>{booth.sponsors?.company_name || "Sponsor"}</CardTitle>
									<CardDescription>
										{booth.sponsor_tiers?.name || "Tier"} · {booth.booth_number ? `Booth ${booth.booth_number}` : "Booth TBD"}
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-3">
									{booth.sponsors?.company_website && (
										<a href={booth.sponsors.company_website} target="_blank" rel="noopener noreferrer" className="text-sm text-primary-text hover:underline">
											{booth.sponsors.company_website}
										</a>
									)}
									{booth.sponsors?.company_size && (
										<p className="text-xs text-muted-text">
											Company size: {booth.sponsors.company_size}
										</p>
									)}
									{booth.sponsors?.industry && (
										<p className="text-xs text-muted-text">
											Industry: {booth.sponsors.industry}
										</p>
									)}
									{booth.sponsors?.bio && (
										<p className="text-sm text-muted-text line-clamp-3">{booth.sponsors.bio}</p>
									)}
								</CardContent>
								<CardFooter className="flex items-center justify-between">
									<StatusBadge status="published" />
									<div className="flex gap-2">
										{booth.sponsor_tiers?.logo_on_website && (
											<span className="text-xs text-muted-text">Website Logo</span>
										)}
										{booth.sponsor_tiers?.speaking_slot_minutes && (
											<span className="text-xs text-muted-text">{booth.sponsor_tiers.speaking_slot_minutes} min Speaking</span>
										)}
									</div>
								</CardFooter>
							</Card>
						))}
					</div>
				)}
			</main>
		</div>
	);
}
