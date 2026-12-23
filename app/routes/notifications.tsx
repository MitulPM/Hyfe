import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { listMyNotifications } from "../server/queries";
import { markNotificationRead as markReadCommand } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	await requireAuth(request);
	const { notifications, error } = await listMyNotifications(request);
	return { notifications, error };
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const formData = await request.formData();
	const actionType = formData.get("action");

	if (actionType === "mark_read") {
		const result = await markReadCommand(request, formData);
		if (result.error) {
			return Response.json({ error: result.error }, { status: 400 });
		}
		return redirect("/notifications");
	}

	return Response.json({ error: "unknown_action" }, { status: 400 });
};

export default function Notifications() {
	const { notifications, error } = useLoaderData() as {
		notifications: Array<{
			id: string;
			type: string;
			resource_type: string;
			resource_id: string;
			created_at: string;
			read_at: string | null;
		}>;
		error: string | null;
	};
	const actionData = useActionData() as { error?: string } | undefined;

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load notifications</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	if (!notifications || notifications.length === 0) {
		return (
			<div className="min-h-screen flex flex-col">
				<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
					<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
						<div className="flex items-center justify-between h-16">
							<Link to="/" className="flex items-center gap-2">
								<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
							</Link>
							<Link to="/" className="text-sm text-muted-text hover:text-primary-text">
								Home
							</Link>
						</div>
					</div>
				</header>

				<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
					<EmptyState
						title="No notifications"
						description="You're all caught up. New notifications will appear here."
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
						<Link to="/" className="text-sm text-muted-text hover:text-primary-text">
							Home
						</Link>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Notifications</h1>
					<p className="text-muted-text mt-2">
						Stay updated on team invites, submissions, announcements, and more.
					</p>
				</div>

				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
					</div>
				)}

				<div className="space-y-3">
					{notifications.map((n) => (
						<Card key={n.id} className="p-4 hover:shadow-sm transition-shadow">
							<CardHeader className="flex items-start justify-between gap-2 pb-2">
								<div className="flex-1">
									<h3 className="text-sm font-medium text-primary-text capitalize">
										{n.type.replace(/_/g, " ")}
									</h3>
									<p className="text-xs text-muted-text">
										{new Date(n.created_at).toLocaleString()}
									</p>
								</div>
								{n.read_at ? (
									<StatusBadge status="accepted" />
								) : (
									<StatusBadge status="pending" />
								)}
							</CardHeader>
							<CardContent className="space-y-3">
								<p className="text-sm text-primary-text">
									{`${n.resource_type}: ${n.resource_id}`}
								</p>
								{!n.read_at && (
									<form method="post" className="flex gap-2">
										<input type="hidden" name="action" value="mark_read" />
										<input type="hidden" name="notification_id" value={n.id} />
										<Button type="submit" size="sm" variant="outline">
											Mark as read
										</Button>
									</form>
								)}
							</CardContent>
						</Card>
					))}
				</div>
			</main>
		</div>
	);
}
