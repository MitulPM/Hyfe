import { Link } from "react-router";

export default function Landing() {
	return (
		<div className="min-h-screen flex flex-col">
			<nav className="border-b border-border bg-raised-surface/95 backdrop-blur sticky top-0 z-10">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex items-center justify-between h-16">
						<div className="flex items-center gap-2">
							<span className="font-semibold text-primary-text tracking-tight">Hyfe</span>
							<span className="text-xs font-medium text-accent-text bg-accent px-2 py-0.5 rounded">Beta</span>
						</div>
						<div className="flex items-center gap-4">
							<Link to="/events" className="text-sm text-muted-text hover:text-primary-text">
								Explore events
							</Link>
							<Link to="/auth/login" className="ButtonTrigger">Sign in</Link>
						</div>
					</div>
				</div>
			</nav>

			<div className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
				<div className="text-center">
					<h1 className="text-4xl md:text-5xl font-bold text-primary-text tracking-tight mb-6">
						Operate your hackathon,<br />
						<span className="text-accent">from registration to evidence.</span>
					</h1>
					<p className="text-lg text-muted-text mb-10 max-w-2xl mx-auto">
						One continuous event record: public discovery, enrollment, event-scoped teams,
						submissions, optional judging, and honest post-event reporting — built for
						independent organizers.
					</p>
					<div className="flex flex-col sm:flex-row gap-4 justify-center">
						<Link
							to="/events"
							className="inline-flex items-center justify-center px-6 py-3 bg-primary-text text-background text-sm font-medium rounded-md hover:bg-primary-text/90"
						>
							Explore events
						</Link>
						<Link
							to="/auth/login"
							className="inline-flex items-center justify-center px-6 py-3 border border-input bg-background text-sm font-medium rounded-md hover:bg-muted-surface"
						>
							Sign in
						</Link>
					</div>
				</div>
			</div>

			<footer className="border-t border-border bg-raised-surface/95 py-8 mt-auto">
				<div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-muted-text">
						<p>Hyfe 2.0 — Beta. Not a verification platform. Registrations are not attendance.</p>
						<div className="flex gap-6">
							<Link to="/privacy">Privacy</Link>
							<Link to="/terms">Terms</Link>
							<Link to="/support">Support</Link>
						</div>
					</div>
				</div>
			</footer>
		</div>
	);
}
