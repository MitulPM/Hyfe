import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { listMyLeads } from "../server/queries";
import { updateLeadStatus as updateLeadCommand } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	await requireAuth(request);
	const { leads, error } = await listMyLeads(request);
	return { leads, error };
};

export const action = async ({ request }: ActionFunctionArgs) => {
	const result = await updateLeadCommand(request, await request.formData());
	if (result.error) {
		return Response.json({ error: result.error }, { status: 400 });
	}
	return redirect("/sponsor/leads");
};

export default function MyLeads() {
	const { leads, error } = useLoaderData() as {
		leads: Array<{
			id: string;
			event_id: string;
			participant_id: string;
			source: string;
			status: string;
			notes: string;
			captured_at: string;
			converted_at: string | null;
			participants?: { display_name: string; identity_kind: string };
			sponsor_booths?: { booth_number: string };
		}>;
		error: string | null;
	};
	const actionData = useActionData() as { error?: string } | undefined;

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load leads</h1>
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
							<Link to="/sponsor/booths" className="text-sm text-muted-text hover:text-primary-text">
								Booths
							</Link>
							<Link to="/sponsor/roi" className="text-sm text-muted-text hover:text-primary-text">
								ROI
							</Link>
						</nav>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Captured Leads</h1>
					<p className="text-muted-text mt=2">Manage and track leads captured at your booths.</p>
				</div>

				{actionData?.error && (
					<div className="mb-6 p-4 rounded-lg border border-destructive-dark bg-destructive-dark/10 text-destructive-dark text-sm">
						{actionData.error}
					</div>
				)}

				{!leads || leads.length === 0 && (
					<EmptyState
						title="No leads captured yet"
						description="Start capturing leads at your booth during events."
						action={
							<Link to="/sponsor/booths" className="text-sm text-primary-text hover:underline">
								View Booths
							</Link>
						}
					/>
				)}

				{leads && leads.length > 0 && (
					<div className="space-y-4">
						{leads.map((lead) => (
							<Card key={lead.id}>
								<CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
									<div className="flex-1">
										<CardTitle>{lead.participants?.display_name || "Participant"}</CardTitle>
										<CardDescription>
											{lead.participants?.identity_kind || ""} · {lead.source} · {lead.sponsor_booths?.booth_number ? `Booth ${lead.sponsor_booths.booth_number}` : "Booth N/A"}
										</CardDescription>
									</div>
									<StatusBadge status={lead.status} />
								</CardHeader>
								<CardContent className="space-y-3">
									<div className="flex flex-wrap items-center gap-4 text-sm text-muted-text">
										<span>Captured: {new Date(lead.captured_at).toLocaleString()}</span>
										{lead.converted_at && (
											<span>Converted: {new Date(lead.converted_at).toLocaleDateString()}</span>
										)}
									</div>
									{lead.notes && (
										<p className="text-sm text-primary-text">{lead.notes}</p>
									)}
								</CardContent>
								<CardFooter className="flex items-center justify-between gap-2">
									<form method="post" className="flex gap-2">
										<input type="hidden" name="action" value="update_status" />
										<input type="hidden" name="lead_id" value={lead.id} />
										<select name="status" className="rounded-lg border border-input bg-background px-2 py-1 text-sm">
											<option value="new">New</option>
											<option value="contacted">Contacted</option>
											<option value="qualified">Qualified</option>
											<option value="unqualified">Unqualified</option>
											<option value="converted">Converted</option>
										</select>
										<Button type="submit" size="sm">Update</Button>
									</form>
									<Button
										type="submit"
										formAction=""
										name="action"
										value="update_notes"
										size="sm"
										variant="outline"
									>
										Edit Notes
									</Button>
								</CardFooter>
							</Card>
						))}
					</div>
				)}
			</main>
		</div>
	);
}
