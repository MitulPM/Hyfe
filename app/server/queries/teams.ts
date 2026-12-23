// Hyfe 2.0 — Teams queries (P3)
// Server-side reads for teams, members, invites, and tasks.
// All reads go through the authenticated Supabase client so RLS applies.

import { createClient } from "../db/supabase/server";

export type TeamRole = "member";

export interface Team {
	id: string;
	event_id: string;
	name: string;
	created_by: string;
	created_at: string;
	archived_at: string | null;
	_member_count?: number;
}

export interface TeamMember {
	id: string;
	team_id: string;
	event_id: string;
	user_id: string;
	joined_at: string;
	left_at: string | null;
	profiles?: {
		display_name: string;
		identity_kind: string;
	};
}

export interface TeamInvite {
	id: string;
	event_id: string;
	team_id: string;
	inviter_id: string;
	invitee_id: string;
	status: "pending" | "accepted" | "declined" | "expired" | "revoked";
	idempotency_key: string;
	created_at: string;
	decided_at: string | null;
	decided_by: string | null;
	version: number;
	profiles?: {
		display_name: string;
		identity_kind: string;
	};
}

export interface TeamTask {
	id: string;
	team_id: string;
	title: string;
	assignee_id: string | null;
	completed_at: string | null;
	created_at: string;
}

// ---------------------------------------------------------------------------
// List teams the current user is an active member of
// ---------------------------------------------------------------------------
export async function listMyTeams(request: Request) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("team_members")
		.select(
			`
			*,
			teams (
				id, name, created_at, archived_at, event_id,
				events (slug, title, published_at, cancelled_at)
			)
		`
		)
		.eq("user_id", (supabase as any).auth?.getUser?.())
		.is("left_at", null)
		.order("joined_at", { ascending: false });

	// RLS handles filtering; fetch directly via teams table for cleaner shape
	const { data: teams, error: teamsError } = await supabase
		.from("teams")
		.select(
			`
			id, event_id, name, created_by, created_at, archived_at,
			events (slug, title, published_at, cancelled_at),
			team_members!inner (user_id)
		`
		)
		.is("archived_at", null)
		.order("created_at", { ascending: false });

	if (teamsError) {
		return { teams: [], error: teamsError.message };
	}

	return { teams: (teams ?? []) as Team[], error: null };
}

// ---------------------------------------------------------------------------
// Get a team by id (member or event owner only — RLS enforces)
// ---------------------------------------------------------------------------
export async function getTeamById(request: Request, teamId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("teams")
		.select(
			`
			id, event_id, name, created_by, created_at, archived_at,
			events (slug, title, mode, city, starts_at, ends_at),
			team_members (
				id, user_id, joined_at, left_at,
				profiles (display_name, identity_kind)
			),
			team_tasks (
				id, title, assignee_id, completed_at, created_at,
				profiles (display_name)
			)
		`
		)
		.eq("id", teamId)
		.single();

	if (error) {
		return { team: null, error: error.message };
	}

	return { team: data as Team, error: null };
}

// ---------------------------------------------------------------------------
// List pending invites received by the current user
// ---------------------------------------------------------------------------
export async function listMyInvites(request: Request) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("team_invites")
		.select(
			`
			id, event_id, team_id, inviter_id, invitee_id, status,
			idempotency_key, created_at, decided_at, decided_by, version,
			teams (name, event_id),
			profiles!team_invites_inviter_id_fkey (display_name),
			events (title, slug)
		`
		)
		.eq("invitee_id", (supabase as any).auth?.getUser?.())
		.eq("status", "pending")
		.order("created_at", { ascending: false });

	if (error) {
		return { invites: [], error: error.message };
	}

	return { invites: (data ?? []) as unknown as TeamInvite[], error: null };
}

// ---------------------------------------------------------------------------
// List invites sent by the current user
// ---------------------------------------------------------------------------
export async function listSentInvites(request: Request) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("team_invites")
		.select(
			`
			id, event_id, team_id, inviter_id, invitee_id, status,
			idempotency_key, created_at, decided_at, decided_by, version,
			teams (name, event_id),
			profiles!team_invites_invitee_id_fkey (display_name),
			events (title, slug)
		`
		)
		.eq("inviter_id", (supabase as any).auth?.getUser?.())
		.order("created_at", { ascending: false });

	if (error) {
		return { invites: [], error: error.message };
	}

	return { invites: (data ?? []) as unknown as TeamInvite[], error: null };
}
