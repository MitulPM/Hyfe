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
import {pageRecovery,safeRecoveryPath} from "./domain/page-recovery";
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
 const location=useLocation();
 const recovery=pageRecovery(isRouteErrorResponse(error)?error.status:null,error instanceof Error?error.message:"",location.pathname);
 return <section aria-labelledby="recovery-title" className="min-h-[85vh] flex items-center justify-center px-6 py-16 bg-[#101310] text-[#f2f4ee]">
  <div className="w-full max-w-xl border-t border-[#39512e] pt-8">
   <a href="/" className="inline-flex items-center text-2xl font-semibold tracking-tight" aria-label="Hyfe home">hyfe<span className="text-[#d3fb74]">.</span></a>
   <p className="mt-9 text-sm font-medium text-[#d3fb74]">Page recovery</p>
   <h1 id="recovery-title" className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{recovery.title}</h1>
   <p className="mt-5 max-w-prose text-base leading-relaxed text-[#b5beb0]">{recovery.description}</p>
   <div className="mt-8 flex flex-wrap items-center gap-3">
    <a href={recovery.href??safeRecoveryPath(location.pathname,location.search)} className="inline-flex min-h-11 items-center rounded-md bg-[#d3fb74] px-5 py-3 font-semibold text-[#151d0d]">{recovery.primary}</a>
    <a href="/support" className="inline-flex min-h-11 items-center rounded-md border border-[#52604c] px-5 py-3 font-medium">Contact support</a>
   </div>
   {import.meta.env.DEV&&error instanceof Error&&error.stack&&<details className="mt-8 text-sm"><summary>Development details</summary><pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words">{error.stack}</pre></details>}
  </div>
 </section>;
}
