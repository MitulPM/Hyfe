// Hyfe 2.0 — Events queries (P2)
// Server-side reads for events and registrations.
// All reads are executed through the authenticated Supabase client so RLS applies.

import { createClient } from "../db/supabase/server";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type EventStatus = "draft" | "published" | "cancelled";

export interface Event {
	id: string;
	owner_id: string;
	slug: string;
	title: string;
	summary: string;
	description: string;
	mode: "in_person" | "online" | "hybrid";
	city: string;
	venue: string;
	timezone: string;
	starts_at: string | null;
	ends_at: string | null;
	capacity: number;
	team_min: number;
	team_max: number;
	judging_enabled: boolean;
	published_at: string | null;
	cancelled_at: string | null;
	version: number;
	created_at: string;
	updated_at: string;
	_registration_count?: number;
}

export interface Registration {
	id: string;
	event_id: string;
	user_id: string;
	status: "registered" | "cancelled";
	registered_at: string;
	cancelled_at: string | null;
}

export interface EventListFilters {
	city?: string;
	mode?: "in_person" | "online" | "hybrid";
	after?: string; // cursor: published_at ISO string
	limit?: number;
}

// ---------------------------------------------------------------------------
// List published events (public discovery)
// ---------------------------------------------------------------------------
export async function listPublishedEvents(
	request: Request,
	filters: EventListFilters = {}
) {
	const supabase = createClient(request);
	const limit = Math.min(filters.limit ?? 20, 100);

	let query = supabase
		.from("events")
		.select(
			`
			id, slug, title, summary, mode, city, venue, timezone,
			starts_at, ends_at, capacity, team_min, team_max,
			judging_enabled, published_at, cancelled_at, version,
			created_at, updated_at,
			registrations(count)
		`
		)
		.is("cancelled_at", null)
		.not("published_at", "is", null)
		.order("published_at", { ascending: false })
		.limit(limit);

	if (filters.city) {
		query = query.ilike("city", `%${filters.city}%`);
	}
	if (filters.mode) {
		query = query.eq("mode", filters.mode);
	}
	if (filters.after) {
		query = query.lt("published_at", filters.after);
	}

	const { data, error } = await query;

	if (error) {
		return { events: [], error: error.message };
	}

	const events = (data ?? []).map((row: any) => ({
		...row,
		_registration_count: row.registrations?.[0]?.count ?? 0,
		registrations: undefined,
	}));

	return { events, error: null };
}

// ---------------------------------------------------------------------------
// Get a single published event by slug (public)
// ---------------------------------------------------------------------------
export async function getPublishedEvent(request: Request, slug: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("events")
		.select("*")
		.eq("slug", slug)
		.is("cancelled_at", null)
		.not("published_at", "is", null)
		.single();

	if (error) {
		return { event: null, error: error.message };
	}

	return { event: data as Event, error: null };
}

// ---------------------------------------------------------------------------
// Get events owned by the current user (organizer dashboard)
// ---------------------------------------------------------------------------
export async function listOwnEvents(request: Request) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("events")
		.select(
			`
			*,
			registrations!inner(count)
		`
		)
		.eq("owner_id", (supabase as any).auth?.getUser?.())
		.order("created_at", { ascending: false });

	// Note: auth.uid() is used via RLS; fetch all owned events and let RLS filter.
	const { data: all, error: listError } = await supabase
		.from("events")
		.select("*")
		.order("created_at", { ascending: false });

	if (listError) {
		return { events: [], error: listError.message };
	}

	return { events: (all ?? []) as Event[], error: null };
}

// ---------------------------------------------------------------------------
// Get a single event by id (owner only — RLS enforces)
// ---------------------------------------------------------------------------
export async function getEventById(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("events")
		.select("*")
		.eq("id", eventId)
		.single();

	if (error) {
		return { event: null, error: error.message };
	}

	return { event: data as Event, error: null };
}

// ---------------------------------------------------------------------------
// Get registrations for an event (owner only — RLS enforces)
// ---------------------------------------------------------------------------
export async function listEventRegistrations(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("registrations")
		.select("*, profiles(display_name, identity_kind)")
		.eq("event_id", eventId)
		.eq("status", "registered")
		.order("registered_at", { ascending: true });

	if (error) {
		return { registrations: [], error: error.message };
	}

	return { registrations: (data ?? []) as Registration[], error: null };
}

// ---------------------------------------------------------------------------
// Get the current user's registration for an event
// ---------------------------------------------------------------------------
export async function getMyRegistration(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("registrations")
		.select("*")
		.eq("event_id", eventId)
		.eq("user_id", (supabase as any).auth?.getUser?.())
		.maybeSingle();

	if (error) {
		return { registration: null, error: error.message };
	}

	return { registration: data as Registration | null, error: null };
}
