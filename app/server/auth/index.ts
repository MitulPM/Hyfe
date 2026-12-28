// Hyfe 2.0 — Auth server module (P1)
// Google OAuth login callback, session verification, and role checking.
// Per docs/07_SECURITY_PRIVACY.md: server-side authorization is authoritative;
// auth.users ID linked to public.profiles; role approval is manual and audited.

import { createClient, getVerifiedUser } from "../db/supabase/server";
import { requestRead } from "../db/supabase/cookies";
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
			headers: { Location: "/login?error=callback" },
		});
	}

	const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

	if (exchangeError) {
		return new Response(null, {
			status: 302,
			headers: { Location: "/login?error=session" },
		});
	}

	return new Response(null, {
		status: 302,
		headers: { Location: "/app" },
	});
}

// ---------------------------------------------------------------------------
// Get current authenticated user with profile
// ---------------------------------------------------------------------------
const currentUserKey=Symbol("current-user-profile");
export function getCurrentUser(request:Request){return requestRead(request,currentUserKey,()=>readCurrentUser(request));}
async function readCurrentUser(request: Request) {
	const supabase = createClient(request);

	const {
		data: { user },
		error,
	} = await getVerifiedUser(request,supabase);

	if (error || !user) {
		return { user: null, profile: null, error: error?.message ?? "not_authenticated" };
	}

	// A verified Auth identity may predate its application profile. Match the
	// actual grantee FK, and distinguish a missing row from a failed query.
	const readProfile = () => supabase.from("profiles")
		.select("*, role_grants!role_grants_user_id_fkey(role, revoked_at), privacy_settings(talent_visible, recruiter_contact_consent)")
		.eq("id", user.id)
		.maybeSingle();
	let { data: profile, error: profileError } = await readProfile();
	if (profileError) return { user, profile: null, error: profileError.message };

	if (!profile) {
		const name = [user.user_metadata?.full_name, user.user_metadata?.name]
			.find((value): value is string => typeof value === "string" && value.trim().length > 0);
		// The self-insert RLS policy binds this row to the verified auth.uid().
		// Ignore duplicate inserts: retries/concurrent requests cannot overwrite
		// an existing profile or alter its identity kind or role grants.
		const { error: createError } = await supabase.from("profiles").upsert({
			id: user.id,
			display_name: name?.trim().slice(0, 120) || "Participant",
		}, { onConflict: "id", ignoreDuplicates: true });
		if (createError) return { user, profile: null, error: createError.message };
	}

	if (!profile || !profile.privacy_settings) {
		// Missing settings start private. Never overwrite an existing consent choice.
		const { error: privacyError } = await supabase.from("privacy_settings").upsert({
			user_id: user.id,
			talent_visible: false,
			recruiter_contact_consent: false,
		}, { onConflict: "user_id", ignoreDuplicates: true });
		if (privacyError) return { user, profile: null, error: privacyError.message };
		({ data: profile, error: profileError } = await readProfile());
	}

	if (profileError || !profile) return { user, profile: null, error: profileError?.message ?? "Unable to initialize your profile" };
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
		throw new Response(null, { status: 302, headers: { Location: "/login" } });
	}
	return result;
}
