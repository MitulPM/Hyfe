import { Link, useSearchParams } from "react-router";

export default function Login() {
	const [params] = useSearchParams();
	const failed = params.has("error");
	return (
		<div className="min-h-screen flex items-center justify-center bg-muted-surface/50 p-6">
			<div className="w-full max-w-sm border border-border bg-raised-surface rounded-xl p-8 space-y-6">
				<Link to="/" className="font-semibold tracking-tight text-primary-text">Hyfe</Link>
				<div className="space-y-2">
					<h1 className="text-2xl font-bold text-primary-text">{failed ? "Sign-in didn’t finish" : "Sign in to Hyfe"}</h1>
					<p className="text-sm text-muted-text" role={failed ? "alert" : undefined}>
						{failed ? "Please try signing in again. If the issue persists, contact support." : "Continue with your Google account to access your workspace."}
					</p>
				</div>
				<a href="/auth/login" className="flex items-center justify-center rounded-md border border-border px-4 py-3 text-sm font-medium text-primary-text hover:bg-muted-surface focus-visible:outline focus-visible:outline-2">Continue with Google</a>
				<Link to="/events" className="block text-sm text-muted-text hover:underline">Browse events without signing in</Link>
			</div>
		</div>
	);
}
