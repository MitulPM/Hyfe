import {
	Link,
	redirect,
	useActionData,
	useLoaderData,
} from "react-router";
import { getMyRecruiterProfile } from "../server/queries";
import { updateRecruiterProfile as updateProfileCommand } from "../server/commands";
import { requireAuth } from "../server/auth";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/input";
import { EmptyState } from "../components/shared";
import { StatusBadge } from "../components/shared";

export const loader = async ({ request }: { request: Request }) => {
	await requireAuth(request);
	const { profile, error } = await getMyRecruiterProfile(request);
	return { profile, error };
};

export const action = async ({ request }: { request: Request }) => {
	const result = await updateProfileCommand(request, await request.formData());
	if (result.error) {
		return Response.json({ error: result.error, issues: result.issues }, { status: 400 });
	}
	return redirect("/recruiter/profile");
};

export default function RecruiterProfile() {
	const { profile, error } = useLoaderData() as {
		profile: {
			id: string;
			user_id: string;
			company_name: string;
			company_website: string;
			company_size: string;
			industry: string;
			verified: boolean;
			verified_at: string | null;
			verified_by: string | null;
			bio: string;
			sponsorship_intent: string;
			hiring_intent: string;
			created_at: string;
			updated_at: string;
		} | null;
		error: string | null;
	};
	const actionData = useActionData() as { error?: string; issues?: { fieldErrors?: Record<string, string[]> } } | undefined;

	if (error) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-destructive-dark rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-destructive-dark mb-2">Unable to load profile</h1>
					<p className="text-muted-text text-sm mb-6">{error}</p>
				</div>
			</div>
		);
	}

	if (!profile) {
		return (
			<div className="min-h-screen flex flex-col">
				<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
					<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
						<div className="flex items-center justify-between h-16">
							<Link to="/" className="flex items-center gap-2">
								<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
							</Link>
						</div>
					</div>
				</header>

				<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
					<EmptyState
						title="No recruiter profile"
						description="You need to be an approved recruiter to access this page."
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

	const isVerified = profile.verified;

	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<Link to="/" className="flex items-center gap-2">
							<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
						</Link>
						<nav className="flex items-center gap-4">
							<Link to="/recruiter/interviews" className="text-sm text-muted-text hover:text-primary-text">
								Interviews
							</Link>
							<Link to="/recruiter/jobs" className="text-sm text-muted-text hover:text-primary-text">
								Job Postings
							</Link>
						</nav>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="flex items-center justify-between mb-8">
					<div>
						<h1 className="text-2xl font-bold text-primary-text">Recruiter Profile</h1>
						<p className="text-muted-text mt-2">
							Manage your recruiter profile and verification status.
						</p>
					</div>
					{!isVerified && (
						<StatusBadge status="pending" />
					)}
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
							<CardTitle>Company Details</CardTitle>
							<CardDescription>
								Your company information is visible to participants when you schedule interviews.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-6">
							<div>
								<Label>Company name</Label>
								<Input name="company_name" value={profile.company_name} required />
							</div>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
								<div>
									<Label>Company website</Label>
									<Input name="company_website" type="url" value={profile.company_website} placeholder="https://company.com" />
								</div>
								<div>
									<Label>Company size</Label>
									<Input name="company_size" value={profile.company_size} placeholder="e.g. 51-200" />
								</div>
							</div>
							<div>
								<Label>Industry</Label>
								<Input name="industry" value={profile.industry} placeholder="e.g. Technology, Healthcare" />
							</div>
						</CardContent>
					</Card>

					<Card className="mt-6 p-6">
						<CardHeader>
							<CardTitle>About Your Company</CardTitle>
							<CardDescription>
								Share what makes your company unique and what you're looking for in candidates.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-6">
							<div>
								<Label>Company bio</Label>
								<textarea
									name="bio"
									className="w-full min-h-[100px] rounded-lg border border-input bg-background px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-accent"
									value={profile.bio}
								></textarea>
							</div>
							<div>
								<Label>Hiring intent</Label>
								<textarea
									name="hiring_intent"
									className="w-full min-h-[100px] rounded-lg border border-input bg-background px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-accent"
									value={profile.hiring_intent}
								></textarea>
							</div>
						</CardContent>
					</Card>

					<Card className="mt-6 p-6">
						<CardHeader>
							<CardTitle>Verification Status</CardTitle>
							<CardDescription>
								{isVerified
									? "Your profile is verified. Participants can see your company details when you schedule interviews."
									: "Your profile is pending verification. An operator will review your application."}
							</CardDescription>
						</CardHeader>
						<CardContent>
							<StatusBadge status={isVerified ? "verified" : "pending"} />
						</CardContent>
					</Card>

					<CardFooter className="flex justify-end mt-6">
						<Button type="submit" className="w-auto">
							Save changes
						</Button>
					</CardFooter>
				</form>
			</main>
		</div>
	);
}
