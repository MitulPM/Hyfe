import { Link } from "react-router";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Button } from "../components/ui/button";

export default function Login() {
	return (
		<div className="min-h-screen flex items-center justify-center bg-muted-surface/50">
			<Card className="w-full max-w-md p-6">
				<CardHeader>
					<CardTitle>Sign in</CardTitle>
					<CardDescription>
						Continue with Google to access Hyfe.
					</CardDescription>
				</CardHeader>
				<CardContent className="grid grid-cols-1 gap-4">
					<form className="grid grid-cols-1 gap-4">
						<Button className="w-full" disabled>
							Sign in with Google
						</Button>
						<p className="text-xs text-muted-text text-center">
							Google OAuth is the initial sign-in method. Account and role approval
							are separate from identity sign-in.
						</p>
					</form>
				</CardContent>
				<CardFooter>
					<Link to="/" className="text-sm text-muted-text hover:text-primary-text">
						← Back to landing
					</Link>
				</CardFooter>
			</Card>
		</div>
	);
}
