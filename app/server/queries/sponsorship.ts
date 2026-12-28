// Hyfe 2.0 — Sponsorship queries (P8)
// Server-side reads for sponsor tiers, sponsors, booths, leads, and ROI.

import { createClient,getVerifiedUser } from "../db/supabase/server";

export interface SponsorTier {
	id: string;
	event_id: string;
	name: string;
	description: string;
	price_cents: number;
	currency: string;
	max_sponsors: number | null;
	booth_size: string;
	booth_location_priority: number;
	logo_on_website: boolean;
	logo_on_signage: boolean;
	speaking_slot_minutes: number;
	social_media_mentions: number;
	attendee_list_access: boolean;
	lead_capture_access: boolean;
	dedicated_email_blast: boolean;
	created_at: string;
	updated_at: string;
}

export interface Sponsor {
	id: string;
	user_id: string;
	company_name: string;
	company_website: string;
	company_size: string;
	industry: string;
	verified: boolean;
	verified_at: string | null;
	verified_by: string | null;
	bio: string;
	sponsorship_intent: string;
	created_at: string;
	updated_at: string;
	profiles?: { display_name: string; identity_kind: string };
}

export interface SponsorBooth {
	id: string;
	event_id: string;
	sponsor_id: string;
	tier_id: string | null;
	booth_number: string;
	booth_size: string;
	location: string;
	status: "requested" | "confirmed" | "declined" | "cancelled";
	special_requirements: string;
	confirmed_at: string | null;
	confirmed_by: string | null;
	created_at: string;
	updated_at: string;
	tier?: SponsorTier;
	sponsor?: Sponsor;
}

export interface SponsorLead {
	id: string;
	event_id: string;
	sponsor_id: string;
	booth_id: string | null;
	participant_id: string;
	source: "booth" | "scanner" | "manual" | "email_blast" | "referral";
	status: "new" | "contacted" | "qualified" | "unqualified" | "converted";
	notes: string;
	captured_at: string;
	updated_at: string;
	converted_at: string | null;
	participant?: { display_name: string; identity_kind: string };
	booth?: { booth_number: string };
}

export interface SponsorROI {
	id: string;
	event_id: string;
	sponsor_id: string;
	tier_id: string | null;
	investment_cents: number;
	currency: string;
	leads_captured: number;
	leads_qualified: number;
	leads_converted: number;
	estimated_revenue_cents: number;
	actual_revenue_cents: number;
	calculated_at: string;
	calculated_by: string | null;
}

// ---------------------------------------------------------------------------
// List sponsor tiers for an event
// ---------------------------------------------------------------------------
export async function listEventSponsorTiers(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("sponsor_tiers")
		.select("*")
		.eq("event_id", eventId)
		.order("price_cents", { ascending: true });

	if (error) {
		return { tiers: [], error: error.message };
	}

	return { tiers: (data ?? []) as SponsorTier[], error: null };
}

// ---------------------------------------------------------------------------
// Get current user's sponsor profile
// ---------------------------------------------------------------------------
export async function getMySponsorProfile(request:Request) {
 const supabase=createClient(request);const {data:{user},error:authError}=await getVerifiedUser(request,supabase);
 if(authError||!user)return {profile:null,error:"Sign in again."};
 const {data,error}=await supabase.from("sponsors").select("*").eq("user_id",user.id).maybeSingle();
 return {profile:data as Sponsor|null,error:error?.message??null};
}

// ---------------------------------------------------------------------------
// Get a sponsor profile by ID
// ---------------------------------------------------------------------------
export async function getSponsorProfile(request: Request, sponsorId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("sponsors")
		.select(
			`
			id, user_id, company_name, company_website, company_size, industry,
			verified, verified_at, verified_by, bio, sponsorship_intent,
			created_at, updated_at,
			profiles (display_name, identity_kind)
		`
		)
		.eq("id", sponsorId)
		.single();

	if (error) {
		return { profile: null, error: error.message };
	}

	return { profile: data as unknown as Sponsor, error: null };
}

// ---------------------------------------------------------------------------
// List sponsor booths for an event (owner only - RLS enforces)
// ---------------------------------------------------------------------------
export async function listEventSponsorBooths(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("sponsor_booths")
		.select(
			`
			id, event_id, sponsor_id, tier_id, booth_number, booth_size, location,
			status, special_requirements, confirmed_at, confirmed_by,
			created_at, updated_at,
			sponsors (company_name, user_id, verified),
			sponsor_tiers (name, price_cents, currency)
		`
		)
		.eq("event_id", eventId)
		.order("confirmed_at", { ascending: true });

	if (error) {
		return { booths: [], error: error.message };
	}

	return { booths: (data ?? []) as any, error: null };
}

// ---------------------------------------------------------------------------
// List current user's booths
// ---------------------------------------------------------------------------
export async function listMyBooths(request: Request) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("sponsor_booths")
		.select(
			`
			id, event_id, sponsor_id, tier_id, booth_number, booth_size, location,
			status, special_requirements, confirmed_at, confirmed_by,
			created_at, updated_at,
			events (title, slug),
			sponsor_tiers (name, price_cents, currency)
		`
		)
		.order("created_at", { ascending: false });

	if (error) {
		return { booths: [], error: error.message };
	}

	return { booths: (data ?? []) as any, error: null };
}

// ---------------------------------------------------------------------------
// List leads for a sponsor
// ---------------------------------------------------------------------------
export async function listMyLeads(request: Request) {
	const supabase = createClient(request);

	const { data: profile } = await supabase
		.from("sponsors")
		.select("id")
		.eq("user_id", (supabase as any).auth?.getUser?.())
		.single();

	if (!profile) {
		return { leads: [], error: "sponsor_profile_not_found" };
	}

	const { data, error } = await supabase
		.from("sponsor_leads")
		.select(
			`
			id, event_id, sponsor_id, booth_id, participant_id, source,
			status, notes, captured_at, updated_at, converted_at,
			profiles!sponsor_leads_participant_id_fkey (display_name, identity_kind),
			sponsor_booths (booth_number)
		`
		)
		.eq("sponsor_id", profile.id)
		.order("captured_at", { ascending: false });

	if (error) {
		return { leads: [], error: error.message };
	}

	return { leads: (data ?? []) as any, error: null };
}

// ---------------------------------------------------------------------------
// Get sponsor ROI for an event
// ---------------------------------------------------------------------------
export async function getSponsorROI(request: Request, eventId: string, sponsorId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("sponsor_roi")
		.select("*")
		.eq("event_id", eventId)
		.eq("sponsor_id", sponsorId)
		.single();

	if (error) {
		return { roi: null, error: error.message };
	}

	return { roi: data as any, error: null };
}

// ---------------------------------------------------------------------------
// List ROI for all sponsors at an event (owner only - RLS enforces)
// ---------------------------------------------------------------------------
export async function listEventROI(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("sponsor_roi")
		.select(
			`
			id, event_id, sponsor_id, tier_id, investment_cents, currency,
			leads_captured, leads_qualified, leads_converted,
			estimated_revenue_cents, actual_revenue_cents,
			calculated_at, calculated_by,
			sponsors (company_name),
			sponsor_tiers (name, price_cents, currency)
		`
		)
		.eq("event_id", eventId)
		.order("investment_cents", { ascending: false });

	if (error) {
		return { roi: [], error: error.message };
	}

	return { roi: (data ?? []) as any, error: null };
}
