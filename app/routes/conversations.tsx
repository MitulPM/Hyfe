import { Link, useLoaderData } from "react-router";
import { listMyConversations } from "../server/queries";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	await requireAuth(request);
	const { conversations, error } = await listMyConversations(request);
	return { conversations, error };
};

export default function Conversations() {
	const { conversations, error } = useLoaderData() as {
		conversations: Array<{
			id: string;
			event_id: string;
			type: string;
			created_at: string;
			events?: { title: string; slug: string };
		}>;
		error: string | null;
	};

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load conversations</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	if (!conversations || conversations.length === 0) {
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
						title="No conversations"
						description="Start a conversation with an event organizer or team member."
						action={
							<Link to="/events" className="text-sm text-primary-text hover:underline">
								Browse events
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
					<h1 className="text-2xl font-bold text-primary-text">Messages</h1>
					<p className="text-muted-text mt-2">
						Your conversations with organizers and team members.
					</p>
				</div>

				<div className="space-y-3">
					{conversations.map((c) => (
						<Card key={c.id}>
							<CardHeader>
								<Link to={`/conversations/${c.id}`}>
									<CardTitle>{c.events?.title || "Conversation"}</CardTitle>
									<CardDescription>
										{`${c.type} · ${new Date(c.created_at).toLocaleDateString()}`}
									</CardDescription>
								</Link>
							</CardHeader>
						</Card>
					))}
				</div>
			</main>
		</div>
	);
}
