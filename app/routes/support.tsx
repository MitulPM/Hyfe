export default function Support() {
	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
					<a href="/" className="flex items-center gap-2">
						<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
					</a>
				</div>
			</header>

			<main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
				<h1 className="text-2xl font-bold text-primary-text mb-6">Support &amp; Reporting</h1>
				<div className="prose text-muted-text max-w-none">
					<p>Report abuse, blocked users, or event issues through the in-app reporting flow.</p>
					<p>A named operator handles user reports, organizer approval, abuse suspension, and deletion requests.</p>
					<p>Critical privacy leakage or event data loss: disable the relevant module and investigate.</p>
				</div>
			</main>
		</div>
	);
}
