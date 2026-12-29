// Hyfe 2.0 — Teams queries (P3)
// Server-side reads for teams, members, invites, and tasks.
// All reads go through the authenticated Supabase client so RLS applies.

import { createClient, getVerifiedUser } from "../db/supabase/server";

export type TeamRole = "member";

export interface Team {
	id: string;
	event_id: string;
	name: string;
	created_by: string;
	created_at: string;
	archived_at: string | null;
	_member_count?: number;
 events?:{slug:string;title:string;owner_id?:string;judging_enabled?:boolean;cancelled_at?:string|null;ends_at?:string|null}|null;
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
	status: "pending" | "accepted" | "declined" | "expired" | "revoked" | "superseded";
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
 const supabase=createClient(request);
 const {data:{user}}=await getVerifiedUser(request,supabase);if(!user)return {teams:[],error:"not_authenticated"};
 const {data,error}=await supabase.from("team_members").select("teams!team_members_team_id_fkey(id,event_id,name,created_by,created_at,archived_at,events!teams_event_id_fkey(slug,title,published_at,cancelled_at),team_members(user_id,left_at))").eq("user_id",user.id).is("left_at",null);
 return {teams:(data??[]).flatMap(m=>m.teams?[m.teams]:[]) as unknown as Team[],error:error?.message??null};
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
			events!teams_event_id_fkey (slug, title, mode, city, starts_at, ends_at,owner_id,judging_enabled,cancelled_at),
			team_tasks (id, title, assignee_id, completed_at, created_at)
		`
		)
		.eq("id", teamId)
		.single();

	if (error) {
		return { team: null, error: error.message };
	}

	const {data:roster,error:rosterError}=await supabase.rpc("list_event_team_roster",{p_team_id:teamId});
 if(rosterError)return {team:null,error:"Team roster unavailable. Apply the database update."};
 const members=(roster??[]).map((r:{id:string;user_id:string;joined_at:string;display_name:string})=>({...r,profiles:{display_name:r.display_name}}));
 const tasks=(data.team_tasks??[]).map((t:{assignee_id:string|null})=>({...t,profiles:{display_name:members.find((m:{user_id:string})=>m.user_id===t.assignee_id)?.display_name}}));
 const rawEvent=data.events as unknown as Team["events"]|NonNullable<Team["events"]>[];
 const event=Array.isArray(rawEvent)?rawEvent[0]??null:rawEvent;
 return { team: {...data,events:event,team_members:members,team_tasks:tasks} as Team, error: null };
}

// ---------------------------------------------------------------------------
// List pending invites received by the current user
// ---------------------------------------------------------------------------
export async function listMyInvites(request:Request){
 const db=createClient(request);const {data,error}=await db.rpc("list_my_team_invites");return {invites:((data??[]) as {id:string;team_id:string;event_id:string;team_name:string;event_title:string;inviter_name:string;idempotency_key:string;created_at:string}[]).map(i=>({...i,teams:{name:i.team_name,event_id:i.event_id},profiles:{display_name:i.inviter_name},events:{title:i.event_title}})),error:error?.message??null};
}

// ---------------------------------------------------------------------------
// List invites sent by the current user
// ---------------------------------------------------------------------------
export async function listSentInvites(request:Request){
 const db=createClient(request);const {data:{user}}=await getVerifiedUser(request,db);
 if(!user)return {invites:[],error:"not_authenticated"};
 const {data,error}=await db.from("team_invites").select("id,event_id,team_id,inviter_id,invitee_id,status,idempotency_key,created_at,decided_at,decided_by,version,teams(name,event_id),profiles!team_invites_invitee_id_fkey(display_name),events(title,slug)").eq("inviter_id",user.id).order("created_at",{ascending:false}).limit(100);
 return {invites:(data??[]) as unknown as TeamInvite[],error:error?.message??null};
}
