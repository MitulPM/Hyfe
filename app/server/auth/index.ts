// Hyfe 2.0 — Auth server module (P1)
// Google OAuth login callback, session verification, and role checking.
// Per docs/07_SECURITY_PRIVACY.md: server-side authorization is authoritative;
// auth.users ID linked to public.profiles; role approval is manual and audited.

import { createClient, getVerifiedUser } from "../db/supabase/server";
import { requestRead } from "../db/supabase/cookies";
import { initialKind,isStudent,type WorkspaceMode,modeForLocation } from "../../domain/workspace-mode";
import {loginIntent,loginEventIntent,callbackIntent,callbackEventIntent,intentCookie,loginPath,modeDestination} from "./mode-intent";
import {workspaceOnboardingPath} from "../../domain/event-entry";

// ---------------------------------------------------------------------------
// Google OAuth login initiator
// ---------------------------------------------------------------------------
export async function googleLogin(request: Request) {
	const supabase = createClient(request);
	const origin = new URL(request.url).origin;
	const mode=loginIntent(request);
	const event=loginEventIntent(request,mode);

	const { data, error } = await supabase.auth.signInWithOAuth({
		provider: "google",
		options: {
			redirectTo: `${origin}/auth/callback`,
			scopes: "openid email profile",
		},
	});

	if (error) {
		if(event)return new Response(null,{status:302,headers:{Location:loginPath(mode,"session",event),"Set-Cookie":intentCookie(request,null),"Cache-Control":"private, no-store"}});
		throw new Response(JSON.stringify({ error: error.message }), {
			status: 500,
			headers: { "Content-Type": "application/json" },
		});
	}

	// data.url is the Google OAuth authorization URL
	return new Response(null, {
		status: 302,
		headers: {Location:data.url!,"Set-Cookie":intentCookie(request,mode,event),"Cache-Control":"private, no-store"},
	});
}

// ---------------------------------------------------------------------------
// OAuth callback handler
// ---------------------------------------------------------------------------
export async function authCallback(request: Request) {
	const supabase = createClient(request);
	const url = new URL(request.url);
	const mode=callbackIntent(request);
	const event=callbackEventIntent(request);
	const finish=(location:string)=>new Response(null,{status:302,headers:{Location:location,"Set-Cookie":intentCookie(request,null),"Cache-Control":"private, no-store"}});
	const code = url.searchParams.get("code");
	const error = url.searchParams.get("error");

	if (error || !code) {
		return finish(loginPath(mode,"callback",event));
	}

	const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

	if (exchangeError) {
		return finish(loginPath(mode,"session",event));
	}

	// The verified OAuth session can choose its initial identity only once.
	// Neither the cookie nor the chosen kind confers an approved role.
	const account=await readCurrentUser(request,mode);
	if(!account.user||!account.profile)return finish(loginPath(mode,"profile",event));
	if(event&&isStudent(account.profile.identity_kind))return finish(workspaceOnboardingPath(mode,event));
	return finish(modeDestination(mode));
}

// ---------------------------------------------------------------------------
// Get current authenticated user with profile
// ---------------------------------------------------------------------------
const currentUserKey=Symbol("current-user-profile");
export function getCurrentUser(request:Request){return requestRead(request,currentUserKey,()=>readCurrentUser(request));}
async function readCurrentUser(request: Request,initialMode?:WorkspaceMode) {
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
		.select("*, role_grants!role_grants_user_id_fkey(role, revoked_at), privacy_settings(talent_visible, recruiter_contact_consent), adult_attestations(adult_confirmed,policy_version,attested_at), workspace_role_requests!workspace_role_requests_user_id_fkey(requested_role,requested_at,state), account_suspensions(suspended)")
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
			...(initialMode&&initialMode!=="participant"&&initialMode!=="organizer"?{identity_kind:initialKind(initialMode)}:{}),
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
	const url=new URL(request.url);const mode=modeForLocation(url.pathname.replace(/\.data$/,""),url.search);
 if(!result.user)throw new Response(null,{status:302,headers:{Location:`/login/${mode}`}});
 if(!result.profile)throw new Response("Account information unavailable",{status:503});
 const a=result.profile.adult_attestations;const att=Array.isArray(a)?a[0]:a;
 if(!att?.adult_confirmed||att.policy_version!=="adult-18-v1")throw new Response(null,{status:302,headers:{Location:`/onboarding?mode=${mode}`}});
 return result;
}
