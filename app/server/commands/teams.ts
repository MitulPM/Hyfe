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
	assignee_id: z.preprocess(v=>v===""?undefined:v,z.string().uuid().optional()),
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
 const raw=Object.fromEntries(formData),parsed=createTeamTaskSchema.safeParse(raw),key=z.string().uuid().safeParse(raw.request_key);
 if(!parsed.success||!key.success)return {error:"Enter a valid task"};
 const {data,error}=await createClient(request).rpc("create_my_team_task",{p_team:parsed.data.team_id,p_key:key.data,p_title:parsed.data.title,p_assignee:parsed.data.assignee_id??null});
 return error||!data?{error:error?.message??"Task unavailable"}:{task:{id:data as string},error:null};
}
// ---------------------------------------------------------------------------
// Complete team task using server time and exact team scope.
// ---------------------------------------------------------------------------
export async function completeTeamTask(request: Request, formData: FormData) {
 const raw=Object.fromEntries(formData),parsed=completeTeamTaskSchema.safeParse(raw),team=z.string().uuid().safeParse(raw.team_id);
 if(!parsed.success||!team.success)return {error:"Task unavailable"};
 const {data,error}=await createClient(request).rpc("complete_my_team_task",{p_team:team.data,p_task:parsed.data.task_id});
 return error||!data?{error:error?.message??"Task unavailable"}:{task:{id:data as string},error:null};
}
