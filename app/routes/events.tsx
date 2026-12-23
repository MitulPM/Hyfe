import { Link, useLoaderData } from "react-router";
import { listPublishedEvents } from "../server/queries";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	const { events, error } = await listPublishedEvents(request);
	return { events, error };
};

export default function Events() {
	const { events, error } = useLoaderData() as {
		events: Array<{
			id: string;
			slug: string;
			title: string;
			summary: string;
			mode: string;
			city: string;
			starts_at: string | null;
			ends_at: string | null;
			capacity: number;
			team_min: number;
			team_max: number;
			judging_enabled: boolean;
			published_at: string | null;
			_registration_count?: number;
		}>;
		error: string | null;
	};

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load events</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	if (!events || events.length === 0) {
		return (
			<div className="min-h-screen flex flex-col">
				<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
					<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
						<div className="flex items-center justify-between h-16">
							<Link to="/" className="flex items-center gap-2">
								<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
							</Link>
							<a href="/auth/login" className="text-sm text-muted-text hover:text-primary-text">
								Sign in
							</a>
						</div>
					</div>
				</header>

				<main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
					<div className="mb-8">
						<h1 className="text-2xl font-bold text-primary-text">Explore events</h1>
						<p className="text-muted-text mt-2">
							Discover hackathons accepting registrations. Public listing shows only
							published events.
						</p>
					</div>

					<EmptyState
						title="No events yet"
						description="Check back soon for published hackathons."
						action={
							<Link to="/" className="text-sm text-primary-text hover:underline">
								Back to home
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
						<a href="/auth/login" className="text-sm text-muted-text hover:text-primary-text">
							Sign in
						</a>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Explore events</h1>
					<p className="text-muted-text mt-2">
						Discover hackathons accepting registrations. Public listing shows only
						published events.
					</p>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
					{events.map((event) => (
						<Card key={event.id} className="hover:shadow-md transition-shadow">
							<CardHeader className="p-5">
								<CardTitle className="text-base font-semibold leading-snug">
									{event.title}
								</CardTitle>
								<CardDescription className="text-sm">
									{event.summary || "No summary provided."}
								</CardDescription>
							</CardHeader>
							<CardContent className="p-4 space-y-3">
								<div className="flex items-center gap-2 text-sm text-muted-text">
									<span>{event.mode.replace("_", " ")}</span>
									<span>·</span>
									<span>{event.city || "Location TBD"}</span>
								</div>
								{event.starts_at && (
									<div className="flex items-center gap-2 text-sm text-muted-text">
										<time>{new Date(event.starts_at).toLocaleDateString()}</time>
									</div>
								)}
								<div className="flex items-center gap-2 text-sm text-muted-text">
									<span>{event._registration_count ?? 0} registered</span>
									{event.capacity > 0 && (
										<span>of {event.capacity}</span>
									)}
								</div>
								{event.judging_enabled && (
									<span className="inline-flex items-center gap-1 text-xs font-medium text-accent-text bg-accent/10 px-2 py-1 rounded">
										Judging enabled
									</span>
								)}
							</CardContent>
							<CardFooter className="p-4">
								<Link
									to={`/events/${event.slug}`}
									className="w-full"
								>
									View event
								</Link>
							</CardFooter>
						</Card>
					))}
				</div>
			</main>
		</div>
	);
}
