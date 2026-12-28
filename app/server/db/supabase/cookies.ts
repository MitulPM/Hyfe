import { parseCookieHeader, serializeCookieHeader, type CookieMethodsServer } from "@supabase/ssr";

export type CookieContext = {
	jar: Map<string, string>;
	responseHeaders: Headers;
	secure: boolean;
};

// The Workers-only entry point installs AsyncLocalStorage. Keeping the Node
// import out of shared route modules prevents it entering the browser bundle.
type RequestStorage = {
	getStore(): CookieContext | undefined;
	run<T>(store: CookieContext, callback: () => T): T;
};
let requests: RequestStorage | undefined;
export function installSupabaseRequestStorage(storage: RequestStorage) {
	requests = storage;
}

/** Preserve SSR auth cookies (including the PKCE verifier) on every Worker response. */
export async function withSupabaseCookies(request: Request, handle: () => Promise<Response>) {
	const context: CookieContext = {
		jar: new Map(parseCookieHeader(request.headers.get("Cookie") ?? "").map(({ name, value }) => [name, value])),
		responseHeaders: new Headers(),
		secure: new URL(request.url).protocol === "https:",
	};
	if (!requests) throw new Error("Supabase request storage is not installed");
	return requests.run(context, async () => {
		const response = await handle();
		const setCookies = context.responseHeaders.getSetCookie();
		if (setCookies.length === 0) return response;
		const headers = new Headers(response.headers);
		for (const [key, value] of context.responseHeaders) {
			if (key.toLowerCase() !== "set-cookie") headers.set(key, value);
		}
		for (const cookie of setCookies) headers.append("Set-Cookie", cookie);
		return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
	});
}

export function supabaseCookieMethods(request: Request): CookieMethodsServer {
	const context = requests?.getStore();
	return {
		getAll: () => context
			? Array.from(context.jar, ([name, value]) => ({ name, value }))
			: parseCookieHeader(request.headers.get("Cookie") ?? ""),
		setAll(cookies, cacheHeaders) {
			if (!context) throw new Error("Supabase auth cookies require a Worker request context");
			for (const { name, value, options } of cookies) {
				if (options.maxAge === 0 || value === "") context.jar.delete(name);
				else context.jar.set(name, value);
				context.responseHeaders.append("Set-Cookie", serializeCookieHeader(name, value, {
					...options, secure: context.secure, httpOnly: true, sameSite: "lax",
				}));
			}
			for (const [name, value] of Object.entries(cacheHeaders)) context.responseHeaders.set(name, value);
			// Do not cache any response that writes or clears a session cookie.
			if (cookies.length) context.responseHeaders.set("Cache-Control", "private, no-store, max-age=0");
		},
	};
}
