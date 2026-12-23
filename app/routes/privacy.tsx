export default function Privacy() {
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
				<h1 className="text-2xl font-bold text-primary-text mb-6">Privacy Policy</h1>
				<div className="prose text-muted-text max-w-none">
					<p>Hyfe 2.0 is in beta. This privacy policy will be published before processing real user data.</p>
					<p>Data collected: name and email from Google OAuth, optional school/skills, event-specific participation, and consent settings.</p>
					<p>No date of birth, government IDs, or unnecessary phone numbers initially.</p>
					<p>No advertising or sale of participant profiles.</p>
				</div>
			</main>
		</div>
	);
}
