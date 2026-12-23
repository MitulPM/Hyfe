import { redirect, useLoaderData } from "react-router";
import { requireAuth } from "../server/auth";

export const loader = async ({ request }: { request: Request }) => {
	const result = await requireAuth(request);
	if ("redirect" in result) {
		return redirect(result.redirect);
	}
	return result;
};

export default function Me() {
	type MeLoaderData = {
	user: { id: string; email: string | null } | null;
	profile: {
		id: string;
		display_name: string;
		headline: string;
		identity_kind: string;
		role_grants?: { role: string; revoked_at: string | null }[];
		privacy_settings?: { talent_visible: boolean; recruiter_contact_consent: boolean };
	} | null;
	error: string | null;
};

const loaderData = useLoaderData() as MeLoaderData;
const { user, profile, error } = loaderData;

	if (error || !user || !profile) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-4">
				<div className="bg-raised-surface border border-border rounded-lg p-6 text-center max-w-md w-full">
					<h1 className="text-lg font-medium text-primary-text mb-2">
						{error || "Unable to load profile"}
					</h1>
					<p className="text-muted-text text-sm mb-6">
						Please sign in again or contact support.
					</p>
				</div>
			</div>
		);
	}

	const roles = (profile.role_grants as { role: string; revoked_at: string | null }[] | undefined)
		?.filter((g) => g.revoked_at === null)
		.map((g) => g.role)
		.join(", ") || "participant";

	const settings = (profile.privacy_settings as { talent_visible: boolean; recruiter_contact_consent: boolean } | undefined) ?? {
		talent_visible: false,
		recruiter_contact_consent: false,
	};

	return (
		<div className="min-h-screen flex flex-col">
			<nav className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<a href="/" className="flex items-center gap-2 font-semibold text-primary-text tracking-tight">
							Hyfe
						</a>
						<div className="flex items-center gap-3">
							<span className="text-sm text-muted-text">{user.email}</span>
							<span className="text-xs font-medium text-accent-text bg-accent px-2 py-0.5 rounded">{roles}</span>
							<button className="text-sm text-primary-text hover:underline">Sign out</button>
						</div>
					</div>
				</div>
			</nav>

			<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Me</h1>
					<p className="text-muted-text mt-2">Your profile, privacy settings, and account capabilities.</p>
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
					<section className="bg-raised-surface border border-border rounded-lg p-6">
						<h2 className="text-lg font-semibold text-primary-text mb-4">Profile</h2>
						<div className="space-y-3">
							<div>
								<label className="block text-sm font-medium text-muted-text">Name</label>
								<p className="text-primary-text">{profile.display_name}</p>
							</div>
							<div>
								<label className="block text-sm font-medium text-muted-text">Email</label>
								<p className="text-primary-text">{user.email}</p>
							</div>
							<div>
								<label className="block text-sm font-medium text-muted-text">Role</label>
								<p className="text-primary-text capitalize">{roles}</p>
							</div>
							<div>
								<label className="block text-sm font-medium text-muted-text">Headline</label>
								<p className="text-muted-text">{profile.headline || "—"}</p>
							</div>
						</div>
					</section>

					<section className="bg-raised-surface border border-border rounded-lg p-6">
						<h2 className="text-lg font-semibold text-primary-text mb-4">Privacy &amp; Consent</h2>
						<div className="space-y-4">
							<div className="flex items-center justify-between">
								<div>
									<h3 className="text-sm font-medium text-primary-text">Visible to recruiters</h3>
									<p className="text-xs text-muted-text">
										When enabled, approved recruiters can find your profile and
										submitted project evidence in the talent directory.
									</p>
								</div>
								<label className="relative inline-flex items-center cursor-pointer">
									<input
										type="checkbox"
										className="sr-only peer"
										checked={settings.talent_visible}
										disabled
										readOnly
									/>
									<div className="w-9 h-5 bg-border rounded-full peer peer-checked:bg-accent after:absolute after:left-[2px] after:top-[2px] after:w-4 after:h-4 after:bg-white after:rounded-full after:transition-all peer-checked:after:translate-x-full after:peer-checked:after:border-white"></div>
								</label>
							</div>
							<div className="flex items-center justify-between">
								<div>
									<h3 className="text-sm font-medium text-primary-text">Recruiter contact consent</h3>
									<p className="text-xs text-muted-text">
										When enabled and visible, recruiters may request an interview.
										You can withdraw consent at any time.
									</p>
								</div>
								<label className="relative inline-flex items-center cursor-pointer">
									<input
										type="checkbox"
										className="sr-only peer"
										checked={settings.recruiter_contact_consent}
										disabled
										readOnly
									/>
									<div className="w-9 h-5 bg-border rounded-full peer peer-checked:bg-accent after:absolute after:left-[2px] after:top-[2px] after:w-4 after:h-4 after:bg-white after:rounded-full after:transition-all peer-checked:after:translate-x-full after:peer-checked:after:border-white"></div>
								</label>
							</div>
							<p className="text-xs text-muted-text mt-2">
								Consent defaults are false (opt-in). Withdrawal removes you from new
								discovery and blocks new contact immediately.
							</p>
						</div>
					</section>
				</div>
			</main>
		</div>
	);
}
