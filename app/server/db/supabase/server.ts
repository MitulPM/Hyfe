import { createServerClient, type CookieOptions } from "@supabase/ssr";

// Env vars accessed via import.meta.env in browser code;
// server-side values are passed through the request context in Workers.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";

export function createClient(_request: Request) {
	return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
		cookies: {
			get(name: string) {
				return undefined;
			},
			set(name: string, value: string, options: CookieOptions) {
				// Server-side cookie setting handled via response headers
			},
			remove(name: string, options: CookieOptions) {
				// Server-side cookie removal handled via response headers
			},
		},
	});
}
