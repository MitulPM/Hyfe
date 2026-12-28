import { createServerClient } from "@supabase/ssr";
import { supabaseCookieMethods } from "./cookies";

// Publishable keys only; permissions remain enforced by Supabase RLS.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";

export function createClient(request: Request) {
	return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
		cookies: supabaseCookieMethods(request),
	});
}
