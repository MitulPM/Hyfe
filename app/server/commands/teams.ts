// Hyfe 2.0 — Teams commands (P3)
// Server-side writes for teams, invites, and tasks.
// Atomic multi-row operations use SQL RPC functions (accept_team_invitation, etc.).
// Per docs/07_SECURITY_PRIVACY.md: server-side authorization is authoritative;
// RLS is the final authorization backstop.

import { redirect } from "react-router";
import { createClient } from "../db/supabase/server";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Validation schemas
// ---------------------------------------------------------------------------
export const createTeamSchema = z.object({
	event_id: z.string().uuid(),
	name: z.string().min(1, "Team name is required").max(100),
});

export const inviteToTeamSchema = z.object({
	event_id: z.string().uuid(),
	team_id: z.string().uuid(),
	invitee_email: z.string().email("Valid email required"),
});

export const acceptInviteSchema = z.object({
	invite_id: z.string().uuid(),
	idempotency_key: z.string().min(1),
});

export const declineInviteSchema = z.object({
	invite_id: z.string().uuid(),
	idempotency_key: z.string().min(1),
});

export const revokeInviteSchema = z.object({
	invite_id: z.string().uuid(),
});

export const createTeamTaskSchema = z.object({
	team_id: z.string().uuid(),
	title: z.string().min(1, "Task title is required").max(200),
	assignee_id: z.string().uuid().optional(),
});

export const completeTeamTaskSchema = z.object({
	task_id: z.string().uuid(),
});

// ---------------------------------------------------------------------------
// Create team (event owner only)
// ---------------------------------------------------------------------------
export async function createTeam(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = createTeamSchema.safeParse(raw);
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
		.from("teams")
		.insert({
			event_id: data.event_id,
			name: data.name,
			created_by: user.id,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	// Auto-add creator as first member
	const { error: memberError } = await supabase
		.from("team_members")
		.insert({
			team_id: inserted.id,
			event_id: data.event_id,
			user_id: user.id,
		});

	if (memberError) {
		// Non-fatal: team created but membership add failed
		return { team: inserted, error: null, warning: memberError.message };
	}

	return { team: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Invite to team (team member only, must be registered for the event)
// ---------------------------------------------------------------------------
export async function inviteToTeam(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = inviteToTeamSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Verify inviter is a member of the team
	const { data: member, error: memberError } = await supabase
		.from("team_members")
		.select("team_id, event_id, user_id, left_at")
		.eq("team_id", data.team_id)
		.eq("user_id", user.id)
		.is("left_at", null)
		.single();

	if (memberError || !member) {
		return { error: "not_team_member" };
	}

	if (member.event_id !== data.event_id) {
		return { error: "team_event_mismatch" };
	}

	// Verify invitee is registered for the event (look up by email → profile)
	const { data: inviteeProfile, error: profileError } = await supabase
		.from("profiles")
		.select("id")
		.eq("id", data.invitee_email) // invitee_email is actually a user ID in this schema
		.single();

	if (profileError || !inviteeProfile) {
		return { error: "invitee_not_found" };
	}

	// Verify invitee is registered for the event
	const { data: registration, error: regError } = await supabase
		.from("registrations")
		.select("id")
		.eq("event_id", data.event_id)
		.eq("user_id", inviteeProfile.id)
		.eq("status", "registered")
		.single();

	if (regError || !registration) {
		return { error: "invitee_not_registered" };
	}

	// Generate idempotency key
	const idempotencyKey = crypto.randomUUID();

	// Check for existing pending invite
	const { data: existing } = await supabase
		.from("team_invites")
		.select("id, status")
		.eq("team_id", data.team_id)
		.eq("invitee_id", inviteeProfile.id)
		.eq("status", "pending")
		.maybeSingle();

	if (existing) {
		return { error: "invite_already_pending" };
	}

	const { data: inserted, error } = await supabase
		.from("team_invites")
		.insert({
			event_id: data.event_id,
			team_id: data.team_id,
			inviter_id: user.id,
			invitee_id: inviteeProfile.id,
			status: "pending",
			idempotency_key: idempotencyKey,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { invite: inserted, idempotency_key: idempotencyKey, error: null };
}

// ---------------------------------------------------------------------------
// Accept team invitation (via SQL RPC — atomic)
// ---------------------------------------------------------------------------
export async function acceptTeamInvite(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = acceptInviteSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const { invite_id, idempotency_key } = parsed.data;

	// Call the atomic RPC
	const { data, error } = await supabase.rpc("accept_team_invitation", {
		p_invite_id: invite_id,
		p_invitee_id: user.id,
		p_idempotency_key: idempotency_key,
	});

	if (error) {
		return { error: error.message };
	}

	const result = data?.[0];
	if (!result || !result.success) {
		return { error: result?.error || "invite_accept_failed" };
	}

	return { team: { id: result.team_id, name: result.team_name }, error: null };
}

// ---------------------------------------------------------------------------
// Decline team invitation (via SQL RPC)
// ---------------------------------------------------------------------------
export async function declineTeamInvite(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = declineInviteSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const { invite_id, idempotency_key } = parsed.data;

	const { data, error } = await supabase.rpc("decline_team_invitation", {
		p_invite_id: invite_id,
		p_invitee_id: user.id,
		p_idempotency_key: idempotency_key,
	});

	if (error) {
		return { error: error.message };
	}

	const result = data?.[0];
	if (!result || !result.success) {
		return { error: result?.error || "invite_decline_failed" };
	}

	return { success: true, error: null };
}

// ---------------------------------------------------------------------------
// Revoke team invitation (inviter only)
// ---------------------------------------------------------------------------
export async function revokeTeamInvite(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = revokeInviteSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const { data, error } = await supabase.rpc("revoke_team_invitation", {
		p_invite_id: raw.invite_id,
		p_inviter_id: user.id,
	});

	if (error) {
		return { error: error.message };
	}

	const result = data?.[0];
	if (!result || !result.success) {
		return { error: result?.error || "invite_revoke_failed" };
	}

	return { success: true, error: null };
}

// ---------------------------------------------------------------------------
// Create team task (team member only)
// ---------------------------------------------------------------------------
export async function createTeamTask(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = createTeamTaskSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Verify user is a member of the team
	const { data: member, error: memberError } = await supabase
		.from("team_members")
		.select("team_id, user_id, left_at")
		.eq("team_id", data.team_id)
		.eq("user_id", user.id)
		.is("left_at", null)
		.single();

	if (memberError || !member) {
		return { error: "not_team_member" };
	}

	// If assignee specified, verify they are a team member
	if (data.assignee_id) {
		const { data: assigneeMember, error: amError } = await supabase
			.from("team_members")
			.select("id")
			.eq("team_id", data.team_id)
			.eq("user_id", data.assignee_id)
			.is("left_at", null)
			.single();

		if (amError || !assigneeMember) {
			return { error: "assignee_not_team_member" };
		}
	}

	const { data: inserted, error } = await supabase
		.from("team_tasks")
		.insert({
			team_id: data.team_id,
			title: data.title,
			assignee_id: data.assignee_id ?? null,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { task: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Complete team task (assignee only)
// ---------------------------------------------------------------------------
export async function completeTeamTask(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = completeTeamTaskSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const { data: task, error: fetchError } = await supabase
		.from("team_tasks")
		.select("id, assignee_id, completed_at")
		.eq("id", raw.task_id)
		.single();

	if (fetchError || !task) {
		return { error: "task_not_found" };
	}

	if (task.completed_at) {
		return { error: "task_already_completed" };
	}

	if (task.assignee_id && task.assignee_id !== user.id) {
		return { error: "not_assignee" };
	}

	const { data: updated, error } = await supabase
		.from("team_tasks")
		.update({ completed_at: new Date().toISOString() })
		.eq("id", raw.task_id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { task: updated, error: null };
}
