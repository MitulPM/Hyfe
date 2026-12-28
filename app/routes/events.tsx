import { Form, Link, useLoaderData } from "react-router";
import { listPublishedEvents } from "../server/queries";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	const url=new URL(request.url);const city=url.searchParams.get("city")?.trim()||undefined;const mode=url.searchParams.get("mode")||undefined;const { events, error } = await listPublishedEvents(request, {city,mode:mode==="online"||mode==="hybrid"||mode==="in_person"?mode:undefined});
	return { events, error, city:city??"", mode:mode??"" };
};

export default function Events() {
	const { events, error, city, mode } = useLoaderData() as {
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
		error: string | null; city:string;mode:string;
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

				<div className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
					<div className="mb-8">
						<h1 className="text-2xl font-bold text-primary-text">Explore hackathons</h1>
						<p className="text-muted-text mt-2">
							Find your next opportunity to build.
						</p>
					</div>

					<Form method="get" className="flex flex-wrap gap-3 mb-7"><label className="text-sm text-muted-text">City<input name="city" placeholder="Any city" defaultValue={city} className="block p-3 border border-border rounded-md bg-white"/></label><label className="text-sm text-muted-text">Format<select name="mode" defaultValue={mode} className="block p-3 border border-border rounded-md bg-white"><option value="">Any format</option><option value="online">Online</option><option value="in_person">In person</option><option value="hybrid">Hybrid</option></select></label><Button type="submit" className="self-end">Find events</Button></Form><EmptyState
						title="No events yet"
						description="Check back soon for published hackathons."
						action={
							<Link to="/" className="text-sm text-primary-text hover:underline">
								Back to home
							</Link>
						}
					/>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen flex flex-col">

			<div className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Explore hackathons</h1>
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
			</div>
		</div>
	);
}
