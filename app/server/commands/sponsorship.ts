// Hyfe 2.0 — Sponsorship commands (P8)
// Server-side writes for sponsors, tiers, booths, leads, and ROI.
// Validation happens here; RLS is the final authorization backstop.

import { redirect } from "react-router";
import { createClient } from "../db/supabase/server";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Validation schemas
// ---------------------------------------------------------------------------
export const createSponsorTierSchema = z.object({
	event_id: z.string().uuid(),
	name: z.string().min(1, "Tier name is required").max(100),
	description: z.string().max(2000).default(""),
	price_cents: z.coerce.number().int().nonnegative(),
	currency: z.string().default("USD"),
	max_sponsors: z.coerce.number().int().positive().optional(),
	booth_size: z.string().max(100).default(""),
	booth_location_priority: z.coerce.number().int().default(0),
	logo_on_website: z.boolean().default(false),
	logo_on_signage: z.boolean().default(false),
	speaking_slot_minutes: z.coerce.number().int().nonnegative().default(0),
	social_media_mentions: z.coerce.number().int().nonnegative().default(0),
	attendee_list_access: z.boolean().default(false),
	lead_capture_access: z.boolean().default(false),
	dedicated_email_blast: z.boolean().default(false),
});

export const updateSponsorTierSchema = createSponsorTierSchema.partial();

export const createSponsorProfileSchema = z.object({
	company_name: z.string().min(1, "Company name is required").max(200),
	company_website: z.string().url("Invalid URL").optional().or(z.literal("")).default(""),
	company_size: z.string().max(100).default(""),
	industry: z.string().max(100).default(""),
	bio: z.string().max(2000).default(""),
	sponsorship_intent: z.string().max(2000).default(""),
});

export const updateSponsorProfileSchema = createSponsorProfileSchema.partial();

export const registerForTierSchema = z.object({
	event_id: z.string().uuid(),
	tier_id: z.string().uuid(),
	booth_preferences: z.string().max(2000).default(""),
});

export const confirmBoothSchema = z.object({
	booth_id: z.string().uuid(),
});

export const captureLeadSchema = z.object({
	event_id: z.string().uuid(),
	participant_id: z.string().uuid(),
	source: z.enum(["booth", "scanner", "manual", "email_blast", "referral"]).default("booth"),
	booth_id: z.string().uuid(),
});

export const updateLeadStatusSchema = z.object({
	lead_id: z.string().uuid(),
	status: z.enum(["new", "contacted", "qualified", "unqualified", "converted"]),
	notes: z.string().max(2000).default(""),
});

export const calculateROISchema = z.object({
	event_id: z.string().uuid(),
	sponsor_id: z.string().uuid(),
	tier_id: z.string().uuid().optional(),
	investment_cents: z.coerce.number().int().nonnegative(),
	currency: z.string().default("USD"),
	leads_captured: z.coerce.number().int().nonnegative().default(0),
	leads_qualified: z.coerce.number().int().nonnegative().default(0),
	leads_converted: z.coerce.number().int().nonnegative().default(0),
	estimated_revenue_cents: z.coerce.number().int().nonnegative().default(0),
	actual_revenue_cents: z.coerce.number().int().nonnegative().default(0),
});

// ---------------------------------------------------------------------------
// Create sponsor tier (event owner only)
// ---------------------------------------------------------------------------
export async function createSponsorTier(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = createSponsorTierSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Verify user is the event owner
	const { data: event, error: fetchError } = await supabase
		.from("events")
		.select("id, owner_id, published_at, cancelled_at")
		.eq("id", data.event_id)
		.single();

	if (fetchError || !event) {
		return { error: "event_not_found" };
	}

	if (event.owner_id !== user.id) {
		return { error: "not_owner" };
	}

	if (!event.published_at) {
		return { error: "event_not_published" };
	}

	if (event.cancelled_at) {
		return { error: "event_cancelled" };
	}

	const { data: inserted, error } = await supabase
		.from("sponsor_tiers")
		.insert({
			event_id: data.event_id,
			name: data.name,
			description: data.description,
			price_cents: data.price_cents,
			currency: data.currency,
			max_sponsors: data.max_sponsors ?? null,
			booth_size: data.booth_size || null,
			booth_location_priority: data.booth_location_priority,
			logo_on_website: data.logo_on_website,
			logo_on_signage: data.logo_on_signage,
			speaking_slot_minutes: data.speaking_slot_minutes,
			social_media_mentions: data.social_media_mentions,
			attendee_list_access: data.attendee_list_access,
			lead_capture_access: data.lead_capture_access,
			dedicated_email_blast: data.dedicated_email_blast,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { tier: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Update sponsor tier (event owner only)
// ---------------------------------------------------------------------------
export async function updateSponsorTier(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = updateSponsorTierSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Verify ownership
	const { data: tier, error: fetchError } = await supabase
		.from("sponsor_tiers")
		.select("id, event_id")
		.eq("id", raw.tier_id)
		.single();

	if (fetchError || !tier) {
		return { error: "tier_not_found" };
	}

	const { data: event } = await supabase
		.from("events")
		.select("owner_id")
		.eq("id", tier.event_id)
		.single();

	if (!event || event.owner_id !== user.id) {
		return { error: "not_owner" };
	}

	const update: Record<string, any> = {};
	if (data.name !== undefined) update.name = data.name;
	if (data.description !== undefined) update.description = data.description;
	if (data.price_cents !== undefined) update.price_cents = data.price_cents;
	if (data.currency !== undefined) update.currency = data.currency;
	if (data.max_sponsors !== undefined) update.max_sponsors = data.max_sponsors ?? null;
	if (data.booth_size !== undefined) update.booth_size = data.booth_size || null;
	if (data.booth_location_priority !== undefined) update.booth_location_priority = data.booth_location_priority;
	if (data.logo_on_website !== undefined) update.logo_on_website = data.logo_on_website;
	if (data.logo_on_signage !== undefined) update.logo_on_signage = data.logo_on_signage;
	if (data.speaking_slot_minutes !== undefined) update.speaking_slot_minutes = data.speaking_slot_minutes;
	if (data.social_media_mentions !== undefined) update.social_media_mentions = data.social_media_mentions;
	if (data.attendee_list_access !== undefined) update.attendee_list_access = data.attendee_list_access;
	if (data.lead_capture_access !== undefined) update.lead_capture_access = data.lead_capture_access;
	if (data.dedicated_email_blast !== undefined) update.dedicated_email_blast = data.dedicated_email_blast;

	const { data: updated, error } = await supabase
		.from("sponsor_tiers")
		.update(update)
		.eq("id", tier.id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { tier: updated, error: null };
}

// ---------------------------------------------------------------------------
// Create sponsor profile (requires sponsor role grant)
// ---------------------------------------------------------------------------
export async function createSponsorProfile(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	// Verify user has sponsor role grant
	const { data: roleGrant } = await supabase
		.from("role_grants")
		.select("id")
		.eq("user_id", user.id)
		.eq("role", "sponsor")
		.is("revoked_at", null)
		.single();

	if (!roleGrant) {
		return { error: "not_authorized_sponsor" };
	}

	// Check if profile already exists
	const { data: existing } = await supabase
		.from("sponsors")
		.select("id")
		.eq("user_id", user.id)
		.single();

	if (existing) {
		return { error: "profile_already_exists" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = createSponsorProfileSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	const { data: inserted, error } = await supabase
		.from("sponsors")
		.insert({
			user_id: user.id,
			company_name: data.company_name,
			company_website: data.company_website || null,
			company_size: data.company_size || null,
			industry: data.industry || null,
			bio: data.bio || null,
			sponsorship_intent: data.sponsorship_intent || null,
			verified: false,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { profile: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Update sponsor profile
// ---------------------------------------------------------------------------
export async function updateSponsorProfile(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = updateSponsorProfileSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	const update: Record<string, any> = {};
	if (data.company_name !== undefined) update.company_name = data.company_name;
	if (data.company_website !== undefined) update.company_website = data.company_website || null;
	if (data.company_size !== undefined) update.company_size = data.company_size || null;
	if (data.industry !== undefined) update.industry = data.industry || null;
	if (data.bio !== undefined) update.bio = data.bio || null;
	if (data.sponsorship_intent !== undefined) update.sponsorship_intent = data.sponsorship_intent || null;

	const { data: updated, error } = await supabase
		.from("sponsors")
		.update(update)
		.eq("user_id", user.id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { profile: updated, error: null };
}

// ---------------------------------------------------------------------------
// Register for sponsorship tier (sponsor only, via RPC)
// ---------------------------------------------------------------------------
export async function registerForTier(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	// Verify user is a verified sponsor
	const { data: profile } = await supabase
		.from("sponsors")
		.select("id")
		.eq("user_id", user.id)
		.eq("verified", true)
		.single();

	if (!profile) {
		return { error: "not_verified_sponsor" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = registerForTierSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Call atomic RPC
	const { data: result, error } = await supabase.rpc("register_sponsor_for_event", {
		p_event_id: data.event_id,
		p_sponsor_id: profile.id,
		p_tier_id: data.tier_id,
		p_booth_preferences: data.booth_preferences,
	});

	if (error) {
		return { error: error.message };
	}

	const resultData = result?.[0];
	if (!resultData || !resultData.success) {
		return { error: resultData?.error || "register_failed" };
	}

	return { booth_id: resultData.booth_id, error: null };
}

// ---------------------------------------------------------------------------
// Confirm booth (event owner only, via RPC)
// ---------------------------------------------------------------------------
export async function confirmBooth(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const parsed = confirmBoothSchema.safeParse(Object.fromEntries(formData.entries()));
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const { data: result, error } = await supabase.rpc("confirm_sponsor_booth", {
		p_booth_id: parsed.data.booth_id,
		p_organizer_id: user.id,
	});

	if (error) {
		return { error: error.message };
	}

	const resultData = result?.[0];
	if (!resultData || !resultData.success) {
		return { error: resultData?.error || "confirm_failed" };
	}

	return { success: true, error: null };
}

// ---------------------------------------------------------------------------
// Capture lead (sponsor only, via RPC)
// ---------------------------------------------------------------------------
export async function captureLead(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	// Verify user is a sponsor with confirmed booth
	const { data: profile } = await supabase
		.from("sponsors")
		.select("id")
		.eq("user_id", user.id)
		.single();

	if (!profile) {
		return { error: "not_sponsor" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = captureLeadSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	const { data: result, error } = await supabase.rpc("capture_sponsor_lead", {
		p_event_id: data.event_id,
		p_sponsor_id: profile.id,
		p_participant_id: data.participant_id,
		p_source: data.source,
		p_booth_id: data.booth_id,
	});

	if (error) {
		return { error: error.message };
	}

	const resultData = result?.[0];
	if (!resultData || !resultData.success) {
		return { error: resultData?.error || "capture_failed" };
	}

	return { lead_id: resultData.lead_id, error: null };
}

// ---------------------------------------------------------------------------
// Update lead status (sponsor only)
// ---------------------------------------------------------------------------
export async function updateLeadStatus(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	// Verify user is a sponsor
	const { data: profile } = await supabase
		.from("sponsors")
		.select("id")
		.eq("user_id", user.id)
		.single();

	if (!profile) {
		return { error: "not_sponsor" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = updateLeadStatusSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Verify ownership
	const { data: lead, error: fetchError } = await supabase
		.from("sponsor_leads")
		.select("id, sponsor_id")
		.eq("id", data.lead_id)
		.single();

	if (fetchError || !lead) {
		return { error: "lead_not_found" };
	}

	if (lead.sponsor_id !== profile.id) {
		return { error: "not_lead_owner" };
	}

	const update: Record<string, any> = {};
	if (data.status !== undefined) update.status = data.status;
	if (data.notes !== undefined) update.notes = data.notes;
	if (data.status === "converted") update.converted_at = new Date().toISOString();

	const { data: updated, error } = await supabase
		.from("sponsor_leads")
		.update(update)
		.eq("id", data.lead_id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { lead: updated, error: null };
}

// ---------------------------------------------------------------------------
// Calculate/Update ROI (event owner only)
// ---------------------------------------------------------------------------
export async function calculateROI(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = calculateROISchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Verify ownership
	const { data: event, error: fetchError } = await supabase
		.from("events")
		.select("owner_id")
		.eq("id", data.event_id)
		.single();

	if (fetchError || !event) {
		return { error: "event_not_found" };
	}

	if (event.owner_id !== user.id) {
		return { error: "not_owner" };
	}

	// Upsert ROI
	const { data: upserted, error } = await supabase
		.from("sponsor_roi")
		.upsert({
			event_id: data.event_id,
			sponsor_id: data.sponsor_id,
			tier_id: data.tier_id ?? null,
			investment_cents: data.investment_cents,
			currency: data.currency,
			leads_captured: data.leads_captured,
			leads_qualified: data.leads_qualified,
			leads_converted: data.leads_converted,
			estimated_revenue_cents: data.estimated_revenue_cents,
			actual_revenue_cents: data.actual_revenue_cents,
			calculated_by: user.id,
			calculated_at: new Date().toISOString(),
		}, {
			onConflict: "event_id,sponsor_id"
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { roi: upserted, error: null };
}
