import { Link } from "react-router";
import { EmptyState } from "../components/shared";

export default function Events() {
	return (
		<div className="min-h-screen flex flex-col">
			<header className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<Link to="/" className="flex items-center gap-2">
							<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
						</Link>
						<Link to="/auth/login" className="text-sm text-muted-text hover:text-primary-text">
							Sign in
						</Link>
					</div>
				</div>
			</header>

			<main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
				<div className="mb-8">
					<h1 className="text-2xl font-bold text-primary-text">Explore events</h1>
					<p className="text-muted-text mt-2">
						Discover hackathons accepting registrations. Public listing shows only
						published events.
					</p>
				</div>

				<EmptyState
					title="No events yet"
					description="Check back soon for published hackathons."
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
