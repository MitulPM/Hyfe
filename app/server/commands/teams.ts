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
	invitee_id: z.string().uuid("Select a registered participant"),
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
// Create team (registered participant)
// ---------------------------------------------------------------------------
export async function createTeam(request:Request,formData:FormData){
 const db=createClient(request);const parsed=createTeamSchema.safeParse(Object.fromEntries(formData));if(!parsed.success)return {error:"validation_failed",issues:parsed.error.flatten()};
 const {data,error}=await db.rpc("create_event_team",{p_event_id:parsed.data.event_id,p_name:parsed.data.name});
 return error||!data?{error:error?.code==="PGRST202"?"Team service needs the database update":error?.message??"Could not create team"}:{team:{id:data as string},error:null};
}

// ---------------------------------------------------------------------------
// Invite to team (team member only, must be registered for the event)
// ---------------------------------------------------------------------------
export async function inviteToTeam(request:Request,formData:FormData){
 const db=createClient(request);const parsed=inviteToTeamSchema.safeParse(Object.fromEntries(formData));if(!parsed.success)return {error:"validation_failed",issues:parsed.error.flatten()};
 const {data,error}=await db.rpc("invite_event_team_member",{p_team_id:parsed.data.team_id,p_candidate_id:parsed.data.invitee_id});return error?{error:error.message}:{invite:{id:data},error:null};
}

// ---------------------------------------------------------------------------
// Accept team invitation (via SQL RPC — atomic)
// ---------------------------------------------------------------------------
export async function acceptTeamInvite(request:Request,formData:FormData){
 const db=createClient(request);const parsed=acceptInviteSchema.safeParse(Object.fromEntries(formData));if(!parsed.success)return {error:"validation_failed",issues:parsed.error.flatten()};
 const {data,error}=await db.rpc("respond_event_team_invite",{p_invite_id:parsed.data.invite_id,p_accept:true});return error||!data?{error:error?.message??"Could not accept invitation"}:{team:{id:data as string},error:null};
}

// ---------------------------------------------------------------------------
// Decline team invitation (via SQL RPC)
// ---------------------------------------------------------------------------
export async function declineTeamInvite(request:Request,formData:FormData){
 const db=createClient(request);const parsed=declineInviteSchema.safeParse(Object.fromEntries(formData));if(!parsed.success)return {error:"validation_failed",issues:parsed.error.flatten()};
 const {error}=await db.rpc("respond_event_team_invite",{p_invite_id:parsed.data.invite_id,p_accept:false});return error?{error:error.message}:{success:true,error:null};
}

// ---------------------------------------------------------------------------
// Revoke team invitation (inviter only)
// ---------------------------------------------------------------------------
export async function revokeTeamInvite(request: Request, formData: FormData) {
 const db=createClient(request);const parsed=revokeInviteSchema.safeParse(Object.fromEntries(formData));
 if(!parsed.success)return {error:"validation_failed",issues:parsed.error.flatten()};
 const {error}=await db.rpc("revoke_my_team_invite",{p_invite_id:parsed.data.invite_id});
 return error?{error:error.message}:{success:true,error:null};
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
