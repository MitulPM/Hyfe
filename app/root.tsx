import {
	isRouteErrorResponse,
	Links,
	Meta,
	Outlet,
	Scripts,
	ScrollRestoration,
 useLocation,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";
import interLatinUrl from "@fontsource-variable/inter/files/inter-latin-standard-normal.woff2?url";

export const links: Route.LinksFunction = () => [
 {rel:"preload",href:interLatinUrl,as:"font",type:"font/woff2",crossOrigin:"anonymous"},
];
export const meta:Route.MetaFunction=({location})=>[
 {title:"Hyfe | Hackathon workspace"},
 {name:"description",content:"Discover hackathons, collaborate with teams, manage event operations and share your projects in Hyfe."},
 ...(!["/","/login","/events","/jobs","/privacy","/terms","/support"].includes(location.pathname)&&!/^\/events\/[^/]+$/.test(location.pathname)?[{name:"robots",content:"noindex,nofollow"}]:[]),
];

export function Layout({ children }: { children: React.ReactNode }) {
 const nativeEntry= /^\/login(?:\/(participant|organizer|recruiter|sponsor))?\/?$/.test(useLocation().pathname);
	return (
		<html lang="en">
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
				<Meta />
				<Links />
			</head>
			<body>
				<a href="#main-content" className="skip-link">Skip to content</a>
				<main id="main-content" tabIndex={-1}>{children}</main>
				{!nativeEntry&&<><ScrollRestoration/><Scripts/></>}
			</body>
		</html>
	);
}

export default function App() {
	return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
	let message = "Oops!";
	let details = "An unexpected error occurred.";
	let stack: string | undefined;

	if (isRouteErrorResponse(error)) {
		message = error.status === 404 ? "404" : "Error";
		details =
			error.status === 404
				? "The requested page could not be found."
				: error.statusText || details;
	} else if (import.meta.env.DEV && error && error instanceof Error) {
		details = error.message;
		stack = error.stack;
	}

	return (
		<div className="pt-16 p-4 container mx-auto" role="main">
			<h1>{message}</h1>
			<p>{details}</p>
			{stack && (
				<pre className="w-full p-4 overflow-x-auto">
					<code>{stack}</code>
				</pre>
			)}
		</div>
	);
}
