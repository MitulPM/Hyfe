import {
	type ActionFunctionArgs,
	redirect,
	useActionData,
	useLoaderData,
	Link,
} from "react-router";
import { getPublishedEvent, getMyRegistration } from "../server/queries";
import { registerForEvent, cancelRegistration } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { StatusBadge } from "../components/shared";

import { EmptyState } from "../components/shared";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	const { event, error } = await getPublishedEvent(request, params.slug!);
	if (error || !event) {
		return { event: null, error: error || "Event not found" };
	}

	let registration = null;
	let regError = null;
	try {
		const result = await getMyRegistration(request, event.id);
		registration = result.registration;
		regError = result.error;
	} catch {
		// Not authenticated — registration stays null
	}

	return { event, registration, error: null };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
	const formData = await request.formData();
	const actionType = formData.get("action");

	if (actionType === "register") {
		const result = await registerForEvent(request, formData);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect(`/events/${params.slug}`);
	}

	if (actionType === "cancel_registration") {
		const result = await cancelRegistration(request, params.slug!);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect(`/events/${params.slug}`);
	}

	return Response.json({ error: "unknown_action" }, { status: 400 });
};

export default function EventDetail() {
	const { event, registration, error } = useLoaderData() as {
		event: {
			id: string;
			slug: string;
			title: string;
			summary: string;
			description: string;
			mode: string;
			city: string;
			venue: string;
			timezone: string;
			starts_at: string | null;
			ends_at: string | null;
			capacity: number;
			team_min: number;
			team_max: number;
			judging_enabled: boolean;
			published_at: string | null;
			cancelled_at: string | null;
		};
		registration: {
			id: string;
			event_id: string;
			user_id: string;
			status: "registered" | "cancelled";
			registered_at: string;
			cancelled_at: string | null;
		} | null;
		error: string | null;
	};
	const actionData = useActionData() as { error?: string } | undefined;

	if (error || !event) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">
						{error || "Event not found"}
					</h1>
					<p className="text-muted-text text-sm mb-6">
						The event you requested is not published or does not exist.
					</p>
					<Link to="/events" className="ButtonTrigger">
						Back to events
					</Link>
				</div>
			</div>
		);
	}

	const isRegistered = registration?.status === "registered";
	const isOwner = false; // Would need auth check; kept simple for public view

	const startsAt = event.starts_at ? new Date(event.starts_at).toLocaleString() : "TBD";
	const endsAt = event.ends_at ? new Date(event.ends_at).toLocaleString() : "TBD";

	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<Link to="/" className="flex items-center gap-2">
							<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
						</Link>
						<Link to="/events" className="text-sm text-muted-text hover:text-primary-text">
							← Back to events
						</Link>
					</div>
				</div>
			</header>

			<div className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
					</div>
				)}

				<Card>
					<CardHeader>
						<CardTitle>{event.title}</CardTitle>
						<CardDescription>{event.summary || "No summary provided."}</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div>
								<h3 className="text-sm font-medium text-muted-text">Description</h3>
								<p className="text-primary-text">{event.description || "No description provided."}</p>
							</div>
							<div>
								<h3 className="text-sm font-medium text-muted-text">Status</h3>
								<StatusBadge status="published" />
							</div>
						</div>

						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div>
								<h3 className="text-sm font-medium text-muted-text">Mode</h3>
								<p className="text-primary-text">{event.mode.replace("_", " ")}</p>
							</div>
							<div>
								<h3 className="text-sm font-medium text-muted-text">Location</h3>
								<p className="text-primary-text">
									{event.city || "TBD"} {event.venue ? `— ${event.venue}` : ""}
								</p>
							</div>
						</div>

						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div>
								<h3 className="text-sm font-medium text-muted-text">Starts at</h3>
								<p className="text-primary-text">{startsAt}</p>
							</div>
							<div>
								<h3 className="text-sm font-medium text-muted-text">Ends at</h3>
								<p className="text-primary-text">{endsAt}</p>
							</div>
						</div>

						<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
							<div>
								<h3 className="text-sm font-medium text-muted-text">Capacity</h3>
								<p className="text-primary-text">
									{event.capacity === 0 ? "Unlimited" : event.capacity}
								</p>
							</div>
							<div>
								<h3 className="text-sm font-medium text-muted-text">Team size</h3>
								<p className="text-primary-text">
									{event.team_min} – {event.team_max}
								</p>
							</div>
							<div>
								<h3 className="text-sm font-medium text-muted-text">Judging</h3>
								<p className="text-primary-text">
									{event.judging_enabled ? "Enabled" : "Not enabled"}
								</p>
							</div>
							<div>
								<h3 className="text-sm font-medium text-muted-text">Published</h3>
								<p className="text-primary-text">
									{event.published_at ? new Date(event.published_at).toLocaleDateString() : "—"}
								</p>
							</div>
						</div>
					</CardContent>

					<CardFooter className="flex items-center justify-between gap-4">
						{registration ? (
							<>
								<form action="" method="post">
									<input type="hidden" name="action" value="cancel_registration" />
									<Button
										type="submit"
										variant="outline"
										className="w-auto"
									>
										Cancel registration
									</Button>
								</form>
								<span className="text-xs text-muted-text">
									Registered {new Date(registration.registered_at).toLocaleDateString()}
								</span>
							</>
						) : (
							<form action="" method="post">
								<input type="hidden" name="action" value="register" />
								<Button type="submit" className="w-auto">
									Register for event
								</Button>
							</form>
						)}
					</CardFooter>
				</Card>
			</div>
		</div>
	);
}
