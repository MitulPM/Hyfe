import { RouteForm } from "../components/route-form";
import { scopedId } from "../server/event-scope";
import {
	type ActionFunctionArgs,
	redirect,
	Link,
	useActionData,
	useLoaderData,
} from "react-router";
import { listEventROI } from "../server/queries";
import { calculateROI } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
	await requireAuth(request);
	const { roi, error } = await listEventROI(request, scopedId(request));
	return { roi, error, eventId: scopedId(request) };
};

export const action = async ({ request }: { request: Request }) => {
	const result = await calculateROI(request, await request.formData());
	if (result.error) {
		return Response.json({ error: result.error, issues: result.issues }, { status: 400 });
	}
	return redirect(request.headers.get("referer") || "/");
};

export default function EventROI() {
	const { roi, error, eventId } = useLoaderData() as {
		roi: Array<{
			id: string;
			event_id: string;
			sponsor_id: string;
			tier_id: string | null;
			investment_cents: number;
			currency: string;
			leads_captured: number;
			leads_qualified: number;
			leads_converted: number;
			estimated_revenue_cents: number;
			actual_revenue_cents: number;
			calculated_at: string;
			sponsors?: { company_name: string };
			sponsor_tiers?: { name: string; price_cents: number; currency: string };
		}>;
		error: string | null;
		eventId: string;
	};
	const actionData = useActionData() as { error?: string; issues?: any } | undefined;

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load ROI</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen flex flex-col">

			<div className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="flex items-center justify-between mb-8">
					<div>
						<h1 className="text-2xl font-bold text-primary-text">Sponsor ROI</h1>
						<p className="text-muted-text mt-2">Track sponsor return on investment for this event.</p>
					</div>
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

				{!roi || roi.length === 0 && (
					<EmptyState
						title="No ROI data yet"
						description="Calculate ROI for sponsors after the event."
						action={
							<RouteForm method="post" className="inline">
								<input type="hidden" name="event_id" value={eventId} />
								<Button type="submit">Calculate ROI</Button>
							</RouteForm>
						}
					/>
				)}

				{roi && roi.length > 0 && (
					<div className="space-y-4">
						{roi.map((r) => {
							const conversionRate = r.leads_captured > 0
								? ((r.leads_converted / r.leads_captured) * 100).toFixed(1)
								: "0";
							const roi_pct = r.investment_cents > 0
								? (((r.actual_revenue_cents - r.investment_cents) / r.investment_cents) * 100).toFixed(1)
								: "N/A";

							return (
								<Card key={r.id}>
									<CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
										<div>
											<CardTitle>{r.sponsors?.company_name || "Sponsor"}</CardTitle>
											<CardDescription>
												{r.sponsor_tiers?.name || "Tier"} · {(r.investment_cents / 100).toLocaleString()} {r.currency}
											</CardDescription>
										</div>
									</CardHeader>
									<CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
										<div className="p-4 bg-muted-surface/50 rounded-lg">
											<p className="text-xs text-muted-text">Investment</p>
											<p className="text-lg font-bold text-primary-text">
												{(r.investment_cents / 100).toLocaleString()} {r.currency}
											</p>
										</div>
										<div className="p-4 bg-muted-surface/50 rounded-lg">
											<p className="text-xs text-muted-text">Leads Captured</p>
											<p className="text-lg font-bold text-primary-text">{r.leads_captured}</p>
										</div>
										<div className="p-4 bg-muted-surface/50 rounded-lg">
											<p className="text-xs text-muted-text">Conversion Rate</p>
											<p className="text-lg font-bold text-primary-text">{conversionRate}%</p>
										</div>
										<div className="p-4 bg-muted-surface/50 rounded-lg">
											<p className="text-xs text-muted-text">ROI</p>
											<p className="text-lg font-bold text-primary-text">{roi_pct}%</p>
										</div>
									</CardContent>
								</Card>
							);
						})}
					</div>
				)}

				<div className="mt-8">
					<RouteForm method="post" className="mb-6">
						<Card className="p-6">
							<CardHeader>
								<CardTitle>Calculate/Update ROI</CardTitle>
								<CardDescription>
									Enter the investment and revenue data for a sponsor to calculate ROI.
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-6">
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

								<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
									<div>
										<Label htmlFor="field-sponsor_id">Sponsor</Label>
										<Input id="field-sponsor_id" name="sponsor_id" type="text" placeholder="Sponsor ID" required />
									</div>
									<div>
										<Label htmlFor="field-tier_id">Tier (optional)</Label>
										<Input id="field-tier_id" name="tier_id" type="text" placeholder="Tier ID" />
									</div>
								</div>
								<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
									<div>
										<Label htmlFor="field-investment_cents">Investment (cents)</Label>
										<Input id="field-investment_cents" name="investment_cents" type="number" defaultValue="0" min="0" required />
									</div>
									<div>
										<Label htmlFor="field-currency">Currency</Label>
										<Input id="field-currency" name="currency" defaultValue="USD" />
									</div>
								</div>
								<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
									<div>
										<Label htmlFor="field-leads_captured">Leads Captured</Label>
										<Input id="field-leads_captured" name="leads_captured" type="number" defaultValue="0" min="0" />
									</div>
									<div>
										<Label htmlFor="field-leads_qualified">Leads Qualified</Label>
										<Input id="field-leads_qualified" name="leads_qualified" type="number" defaultValue="0" min="0" />
									</div>
									<div>
										<Label htmlFor="field-leads_converted">Leads Converted</Label>
										<Input id="field-leads_converted" name="leads_converted" type="number" defaultValue="0" min="0" />
									</div>
									<div>
										<Label htmlFor="field-estimated_revenue_cents">Est. Revenue (cents)</Label>
										<Input id="field-estimated_revenue_cents" name="estimated_revenue_cents" type="number" defaultValue="0" min="0" />
									</div>
								</div>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
									<div>
										<Label htmlFor="field-actual_revenue_cents">Actual Revenue (cents)</Label>
										<Input id="field-actual_revenue_cents" name="actual_revenue_cents" type="number" defaultValue="0" min="0" />
									</div>
								</div>
							</CardContent>
							<CardFooter className="flex justify-end">
								<Button type="submit" className="w-auto">
									Calculate ROI
								</Button>
							</CardFooter>
						</Card>
					</RouteForm>
				</div>
			</div>
		</div>
	);
}
