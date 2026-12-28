// Hyfe 2.0 — Events commands (P2)
// Server-side writes for events and registrations.
// Validation happens here; RLS is the final authorization backstop.
// Per docs/07_SECURITY_PRIVACY.md: server-side authorization is authoritative.

import { redirect } from "react-router";
import { createClient } from "../db/supabase/server";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Validation schemas
// ---------------------------------------------------------------------------
export const createEventSchema = z.object({
	title: z.string().min(1).max(200),
	summary: z.string().max(500).default(""),
	description: z.string().max(5000).default(""),
	mode: z.enum(["in_person", "online", "hybrid"]).default("in_person"),
	city: z.string().max(100).default(""),
	venue: z.string().max(200).default(""),
	timezone: z.string().default("UTC"),
	starts_at: z.string().datetime().optional().nullable(),
	ends_at: z.string().datetime().optional().nullable(),
	capacity: z.coerce.number().int().nonnegative().default(0),
	team_min: z.coerce.number().int().positive().default(1),
	team_max: z.coerce.number().int().positive().default(1),
	judging_enabled: z.boolean().default(false),
});

export const updateEventSchema = createEventSchema.partial();

export const registerEventSchema = z.object({
	event_id: z.string().uuid(),
});

// ---------------------------------------------------------------------------
// Create event (draft)
// ---------------------------------------------------------------------------
export async function createEvent(request: Request, formData: FormData) {
	const supabase = createClient(request);

	// Verify authentication
	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	// Get profile to confirm participant capabilities
	const { data: profile } = await supabase
		.from("profiles")
		.select("id, identity_kind")
		.eq("id", user.id)
		.single();

	if (!profile) {
		return { error: "profile_not_found" };
	}

	// Parse and validate input
	const { data: grants, error: roleError } = await supabase.from("role_grants").select("role").eq("user_id", user.id).eq("role", "organizer").is("revoked_at", null);
	if (roleError || !grants?.length) return { error: "organizer_approval_required" };
	const raw: Record<string, unknown> = Object.fromEntries(formData.entries());
	for (const key of ["starts_at", "ends_at"]) {
		if (!raw[key]) raw[key] = null;
		else if (typeof raw[key] === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw[key])) raw[key] += ":00Z";
	}
	raw.judging_enabled = raw.judging_enabled === "on" || raw.judging_enabled === "true";
	const parsed = createEventSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// team_max must be >= team_min
	if (data.team_max < data.team_min) {
		return { error: "team_max_must_be_gte_team_min" };
	}

	// ends_at must be after starts_at if both provided
	if (data.starts_at && data.ends_at && new Date(data.ends_at) <= new Date(data.starts_at)) {
		return { error: "ends_at_must_be_after_starts_at" };
	}

	// Generate slug from title
	const slug = data.title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/(^-|-$)/g, "")
		.slice(0, 100);

	// Insert as draft (published_at = null)
	const { data: inserted, error } = await supabase
		.from("events")
		.insert({
			owner_id: user.id,
			slug,
			title: data.title,
			summary: data.summary,
			description: data.description,
			mode: data.mode,
			city: data.city,
			venue: data.venue,
			timezone: data.timezone,
			starts_at: data.starts_at ?? null,
			ends_at: data.ends_at ?? null,
			capacity: data.capacity,
			team_min: data.team_min,
			team_max: data.team_max,
			judging_enabled: data.judging_enabled,
			published_at: null,
			cancelled_at: null,
			version: 1,
		})
		.select()
		.single();

	if (error) {
		// Handle slug uniqueness conflict
		if (error.code === "23505") {
			return { error: "slug_conflict" };
		}
		return { error: error.message };
	}

	return { event: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Publish event (owner only)
// ---------------------------------------------------------------------------
export async function publishEvent(request: Request, eventId: string) {
	const supabase = createClient(request);

	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) {
		return { error: "not_authenticated" };
	}

	// Fetch the event to verify ownership and draft status
	const { data: event, error: fetchError } = await supabase
		.from("events")
		.select("id, owner_id, published_at, cancelled_at, title, slug")
		.eq("id", eventId)
		.single();

	if (fetchError || !event) {
		return { error: "event_not_found" };
	}

	if (event.owner_id !== user.id) {
		return { error: "not_owner" };
	}

	if (event.cancelled_at) {
		return { error: "event_cancelled" };
	}

	if (event.published_at) {
		return { error: "already_published" };
	}

	// Validate required fields for publishing
	if (!event.title || event.title.trim().length === 0) {
		return { error: "title_required" };
	}

	const { data: updated, error } = await supabase
		.from("events")
		.update({
			published_at: new Date().toISOString(),
			version: (event as any).version + 1,
		})
		.eq("id", eventId)
		.eq("owner_id", user.id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { event: updated, error: null };
}

// ---------------------------------------------------------------------------
// Update event (owner only, draft only)
// ---------------------------------------------------------------------------
export async function updateEvent(request: Request, eventId: string, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) {
		return { error: "not_authenticated" };
	}

	// Verify ownership and draft status
	const { data: event, error: fetchError } = await supabase
		.from("events")
		.select("id, owner_id, published_at, cancelled_at")
		.eq("id", eventId)
		.single();

	if (fetchError || !event) {
		return { error: "event_not_found" };
	}

	if (event.owner_id !== user.id) {
		return { error: "not_owner" };
	}

	if (event.published_at) {
		return { error: "cannot_edit_published" };
	}

	if (event.cancelled_at) {
		return { error: "event_cancelled" };
	}

	// Parse and validate input
	const raw = Object.fromEntries(formData.entries());
	const parsed = updateEventSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	if (data.team_max !== undefined && data.team_min !== undefined && data.team_max < data.team_min) {
		return { error: "team_max_must_be_gte_team_min" };
	}

	if (data.starts_at && data.ends_at && new Date(data.ends_at) <= new Date(data.starts_at)) {
		return { error: "ends_at_must_be_after_starts_at" };
	}

	// Build update object (only include provided fields)
	const update: Record<string, any> = {};
	if (data.title !== undefined) update.title = data.title;
	if (data.summary !== undefined) update.summary = data.summary;
	if (data.description !== undefined) update.description = data.description;
	if (data.mode !== undefined) update.mode = data.mode;
	if (data.city !== undefined) update.city = data.city;
	if (data.venue !== undefined) update.venue = data.venue;
	if (data.timezone !== undefined) update.timezone = data.timezone;
	if (data.starts_at !== undefined) update.starts_at = data.starts_at ?? null;
	if (data.ends_at !== undefined) update.ends_at = data.ends_at ?? null;
	if (data.capacity !== undefined) update.capacity = data.capacity;
	if (data.team_min !== undefined) update.team_min = data.team_min;
	if (data.team_max !== undefined) update.team_max = data.team_max;
	if (data.judging_enabled !== undefined) update.judging_enabled = data.judging_enabled;
	update.version = ((event as any).version ?? 1) + 1;

	const { data: updated, error } = await supabase
		.from("events")
		.update(update)
		.eq("id", eventId)
		.eq("owner_id", user.id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { event: updated, error: null };
}

// ---------------------------------------------------------------------------
// Cancel event (owner only)
// ---------------------------------------------------------------------------
export async function cancelEvent(request: Request, eventId: string) {
	const supabase = createClient(request);

	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) {
		return { error: "not_authenticated" };
	}

	const { data: event, error: fetchError } = await supabase
		.from("events")
		.select("id, owner_id, cancelled_at")
		.eq("id", eventId)
		.single();

	if (fetchError || !event) {
		return { error: "event_not_found" };
	}

	if (event.owner_id !== user.id) {
		return { error: "not_owner" };
	}

	if (event.cancelled_at) {
		return { error: "already_cancelled" };
	}

	const { data: updated, error } = await supabase
		.from("events")
		.update({
			cancelled_at: new Date().toISOString(),
			version: ((event as any).version ?? 1) + 1,
		})
		.eq("id", eventId)
		.eq("owner_id", user.id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { event: updated, error: null };
}

// ---------------------------------------------------------------------------
// Register for an event
// ---------------------------------------------------------------------------
export async function registerForEvent(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) {
		return { error: "not_authenticated" };
	}

	const parsed = registerEventSchema.safeParse(Object.fromEntries(formData.entries()));
	if (!parsed.success) {
		return { error: "validation_failed" };
	}

	const { event_id } = parsed.data;

	// Verify event is published and not cancelled
	const { data: event, error: fetchError } = await supabase
		.from("events")
		.select("id, published_at, cancelled_at, capacity")
		.eq("id", event_id)
		.single();

	if (fetchError || !event) {
		return { error: "event_not_found" };
	}

	if (!event.published_at) {
		return { error: "event_not_published" };
	}

	if (event.cancelled_at) {
		return { error: "event_cancelled" };
	}

	// Check for existing registration
	const { data: existing } = await supabase
		.from("registrations")
		.select("id, status")
		.eq("event_id", event_id)
		.eq("user_id", user.id)
		.maybeSingle();

	if (existing) {
		if (existing.status === "registered") {
			return { error: "already_registered" };
		}
		// Re-register after cancellation
		const { data: reinserted, error } = await supabase
			.from("registrations")
			.update({ status: "registered", cancelled_at: null })
			.eq("id", existing.id)
			.select()
			.single();
		if (error) {
			return { error: error.message };
		}
		return { registration: reinserted, error: null };
	}

	// Insert new registration (capacity guard enforced by DB trigger)
	const { data: inserted, error } = await supabase
		.from("registrations")
		.insert({
			event_id,
			user_id: user.id,
			status: "registered",
		})
		.select()
		.single();

	if (error) {
		// Capacity violation from DB trigger
		if (error.code === "23514") {
			return { error: "event_at_capacity" };
		}
		if (error.code === "23505") {
			return { error: "already_registered" };
		}
		return { error: error.message };
	}

	return { registration: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Cancel own registration
// ---------------------------------------------------------------------------
export async function cancelRegistration(request: Request, eventId: string) {
	const supabase = createClient(request);

	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) {
		return { error: "not_authenticated" };
	}

	const { data: reg, error: fetchError } = await supabase
		.from("registrations")
		.select("id, status")
		.eq("event_id", eventId)
		.eq("user_id", user.id)
		.single();

	if (fetchError || !reg) {
		return { error: "registration_not_found" };
	}

	if (reg.status === "cancelled") {
		return { error: "already_cancelled" };
	}

	const { data: updated, error } = await supabase
		.from("registrations")
		.update({ status: "cancelled", cancelled_at: new Date().toISOString() })
		.eq("id", reg.id)
		.eq("user_id", user.id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { registration: updated, error: null };
}
