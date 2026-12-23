import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { getConversationMessages } from "../server/queries";
import { sendMessage } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	await requireAuth(request);
	const { messages, error } = await getConversationMessages(request, params.conversationId!);
	return { messages, error, conversationId: params.conversationId };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
	const result = await sendMessage(request, await request.formData());
	if (result.error) {
		return Response.json({ error: result.error }, { status: 400 });
	}
	return redirect(`/conversations/${params.conversationId}`);
};

export default function ConversationDetail() {
	const { messages, error, conversationId } = useLoaderData() as {
		messages: Array<{
			id: string;
			body: string;
			created_at: string;
			sender_id: string;
			profiles?: { display_name: string };
		}>;
		error: string | null;
		conversationId: string;
	};
	const actionData = useActionData() as { error?: string } | undefined;

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load messages</h1>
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
						<Link to="/conversations" className="text-sm text-muted-text hover:text-primary-text">
							← Back to messages
						</Link>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
					</div>
				)}

				<div className="mb-6">
					<h1 className="text-2xl font-bold text-primary-text">Conversation</h1>
					<p className="text-muted-text mt-2">
						Send messages to other participants in this conversation.
					</p>
				</div>

				<div className="bg-raised-surface border border-border rounded-lg p-4 min-h-[300px] max-h-[600px] overflow-y-auto space-y-3">
					{messages && messages.length > 0 ? (
						messages.map((m) => (
							<div key={m.id} className="flex items-start gap-3">
								<div className="flex-1">
									<p className="text-xs text-muted-text">
										{m.profiles?.display_name || "Unknown"} ·{" "}
										{new Date(m.created_at).toLocaleString()}
									</p>
									<p className="text-sm text-primary-text break-words">{m.body}</p>
								</div>
							</div>
						))
					) : (
						<p className="text-sm text-muted-text italic text-center py-4">No messages yet.</p>
					)}
				</div>

				<form method="post" className="mt-4">
					<Card className="p-0 border-0 shadow-none">
						<CardContent className="p-3">
							<div className="flex gap-2">
								<Input
									name="body"
									placeholder="Type a message…"
									required
									className="flex-1"
								/>
								<Button type="submit">Send</Button>
							</div>
						</CardContent>
					</Card>
				</form>
			</main>
		</div>
	);
}
