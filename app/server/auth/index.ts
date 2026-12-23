// Hyfe 2.0 — Auth server module (P1)
// Google OAuth login callback, session verification, and role checking.
// Per docs/07_SECURITY_PRIVACY.md: server-side authorization is authoritative;
// auth.users ID linked to public.profiles; role approval is manual and audited.

import { createClient } from "../db/supabase/server";
import type { AppLoadContext } from "react-router";

// ---------------------------------------------------------------------------
// Google OAuth login initiator
// ---------------------------------------------------------------------------
export async function googleLogin(request: Request) {
	const supabase = createClient(request);
	const origin = new URL(request.url).origin;

	const { data, error } = await supabase.auth.signInWithOAuth({
		provider: "google",
		options: {
			redirectTo: `${origin}/auth/callback`,
			scopes: "openid email profile",
		},
	});

	if (error) {
		throw new Response(JSON.stringify({ error: error.message }), {
			status: 500,
			headers: { "Content-Type": "application/json" },
		});
	}

	// data.url is the Google OAuth authorization URL
	return new Response(null, {
		status: 302,
		headers: { Location: data.url! },
	});
}

// ---------------------------------------------------------------------------
// OAuth callback handler
// ---------------------------------------------------------------------------
export async function authCallback(request: Request) {
	const supabase = createClient(request);
	const url = new URL(request.url);
	const code = url.searchParams.get("code");
	const error = url.searchParams.get("error");

	if (error || !code) {
		return new Response(null, {
			status: 302,
			headers: { Location: "/login?error=" + encodeURIComponent(error ?? "missing_code") },
		});
	}

	const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

	if (exchangeError) {
		return new Response(null, {
			status: 302,
			headers: { Location: "/login?error=" + encodeURIComponent(exchangeError.message) },
		});
	}

	return new Response(null, {
		status: 302,
		headers: { Location: "/app/me" },
	});
}

// ---------------------------------------------------------------------------
// Get current authenticated user with profile
// ---------------------------------------------------------------------------
export async function getCurrentUser(request: Request) {
	const supabase = createClient(request);

	const {
		data: { user },
		error,
	} = await supabase.auth.getUser();

	if (error || !user) {
		return { user: null, profile: null, error: error?.message ?? "not_authenticated" };
	}

	// Fetch the profile (RLS allows self read)
	const { data: profile, error: profileError } = await supabase
		.from("profiles")
		.select("*, role_grants(role, revoked_at), privacy_settings(talent_visible, recruiter_contact_consent)")
		.eq("id", user.id)
		.single();

	if (profileError) {
		return { user, profile: null, error: profileError.message };
	}

	return { user, profile, error: null };
}

// ---------------------------------------------------------------------------
// Role helpers
// ---------------------------------------------------------------------------
export function hasRole(profile: { role_grants?: { role: string; revoked_at: string | null }[] } | null, role: string): boolean {
	if (!profile?.role_grants) return false;
	return profile.role_grants.some(
		(g) => g.role === role && g.revoked_at === null
	);
}

export function isOrganizer(profile: { role_grants?: { role: string; revoked_at: string | null }[] } | null): boolean {
	return hasRole(profile, "organizer");
}

export function isRecruiter(profile: { role_grants?: { role: string; revoked_at: string | null }[] } | null): boolean {
	return hasRole(profile, "recruiter");
}

export function isSponsor(profile: { role_grants?: { role: string; revoked_at: string | null }[] } | null): boolean {
	return hasRole(profile, "sponsor");
}

export function isOperator(profile: { role_grants?: { role: string; revoked_at: string | null }[] } | null): boolean {
	return hasRole(profile, "operator");
}

// ---------------------------------------------------------------------------
// Require auth wrapper for route loaders/actions
// ---------------------------------------------------------------------------
export async function requireAuth(request: Request) {
	const result = await getCurrentUser(request);
	if (!result.user) {
		return { redirect: "/login" };
	}
	return result;
}
