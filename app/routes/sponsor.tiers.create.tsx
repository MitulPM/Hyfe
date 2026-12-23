import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { createSponsorTier } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";
import { EmptyState } from "../components/shared";

export const loader = async ({ request }: ActionFunctionArgs) => {
	await requireAuth(request);
	return {};
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const result = await createSponsorTier(request, await request.formData());
	if (result.error) {
		return Response.json({ error: result.error, issues: result.issues }, { status: 400 });
	}
	return redirect(`/sponsor/tiers`);
};

export default function CreateSponsorTier() {
	const actionData = useActionData() as { error?: string; issues?: any } | undefined;

	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<Link to="/" className="flex items-center gap-2">
							<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
						</Link>
						<Link to="/sponsor/tiers" className="text-sm text-muted-text hover:text-primary-text">
							← Back to tiers
						</Link>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Create Sponsorship Tier</h1>
					<p className="text-muted-text mt-2">
						Define a sponsorship package with benefits and pricing.
					</p>
				</div>

				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
						{actionData?.issues && (
							<ul className="mt-2 text-xs list-disc list-inside text-destructive-dark">
								{Object.entries(actionData.issues.fieldErrors || {}).map(([field, msgs]) => (
									<li key={field}>
										{field}: {(msgs as string[]).join(", ")}
									</li>
								))}
							</ul>
						)}
					</div>
				)}

				<form method="post">
					<Card className="p-6">
						<CardHeader>
							<CardTitle>Tier Details</CardTitle>
							<CardDescription>
								Define the sponsorship package name, pricing, and core details.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-6">
							<div>
								<Label>Tier Name</Label>
								<Input name="name" placeholder="e.g. Platinum Sponsor" required />
							</div>
							<div>
								<Label>Description</Label>
								<textarea
									name="description"
									className="w-full min-h-[100px] rounded-lg border border-input bg-background px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-accent"
									placeholder="What does this tier include?"
								></textarea>
							</div>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
								<div>
									<Label>Price (cents)</Label>
									<Input name="price_cents" type="number" placeholder="e.g. 50000" required min="0" />
								</div>
								<div>
									<Label>Currency</Label>
									<Input name="currency" defaultValue="USD" />
								</div>
							</div>
							<div>
								<Label>Max Sponsors (optional)</Label>
								<Input name="max_sponsors" type="number" placeholder="Leave empty for unlimited" min="1" />
							</div>
						</CardContent>
						<CardFooter className="flex justify-end">
							<Button type="submit" className="w-auto">
								Create Tier
							</Button>
						</CardFooter>
					</Card>
				</form>
			</main>
		</div>
	);
}
