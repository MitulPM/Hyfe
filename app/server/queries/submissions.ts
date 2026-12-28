// Hyfe 2.0 — Submissions & Communications queries (P4)
// Server-side reads for submissions, announcements, notifications, conversations, messages.

import { createClient,getVerifiedUser } from "../db/supabase/server";

export interface Submission {
	id: string;
	event_id: string;
	team_id: string;
	title: string;
	description: string;
	repo_url: string;
	demo_url: string;
	status: "draft" | "submitted" | "withdrawn";
	submitted_at: string | null;
	version: number;
	created_at: string;
	updated_at: string;
	teams?: {
		name: string;
		events?: { slug: string; title: string };
	};
}

export interface Announcement {
	id: string;
	event_id: string;
	owner_id: string;
	title: string;
	body: string;
	created_at: string;
	profiles?: { display_name: string };
}

export interface Notification {
	id: string;
	user_id: string;
	type: string;
	resource_type: string;
	resource_id: string;
	dedupe_key: string;
	created_at: string;
	read_at: string | null;
}

export interface Conversation {
	id: string;
	event_id: string;
	type: "direct" | "team" | "sponsor";
	created_at: string;
}

export interface Message {
	id: string;
	conversation_id: string;
	sender_id: string;
	body: string;
	created_at: string;
	profiles?: { display_name: string };
}

// ---------------------------------------------------------------------------
// Get the current team's submission for an event (team member only)
// ---------------------------------------------------------------------------
export async function getMyTeamSubmission(request:Request,eventId:string){
 const db=createClient(request);const {data:{user}}=await getVerifiedUser(request,db);
 if(!user)return {submission:null,error:"Sign in required"};
 const membership=await db.from("team_members").select("team_id").eq("event_id",eventId).eq("user_id",user.id).is("left_at",null).maybeSingle();
 if(membership.error)return {submission:null,error:membership.error.message};
 if(!membership.data)return {submission:null,error:null};
 const {data,error}=await db.from("submissions").select("*").eq("event_id",eventId).eq("team_id",membership.data.team_id).in("status",["draft","submitted"]).maybeSingle();
 return {submission:data as Submission|null,error:error?.message??null};
}
// ---------------------------------------------------------------------------
// List submissions for an event (owner only — RLS enforces)
// ---------------------------------------------------------------------------
export async function listEventSubmissions(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("submissions")
		.select(
			`
			id, team_id, title, description, repo_url, demo_url, status,
			submitted_at, version, created_at, updated_at,
			teams (name)
		`)
		.eq("event_id", eventId)
		.order("created_at", { ascending: false });

	if (error) {
		return { submissions: [], error: error.message };
	}

	return { submissions: (data ?? []) as unknown as Submission[], error: null };
}

// ---------------------------------------------------------------------------
// List announcements for an event
// ---------------------------------------------------------------------------
export async function listEventAnnouncements(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("event_announcements")
		.select(
			`
			id, event_id, owner_id, title, body, created_at,
			profiles (display_name)
		`
		)
		.eq("event_id", eventId)
		.order("created_at", { ascending: false });

	if (error) {
		return { announcements: [], error: error.message };
	}

	return { announcements: (data ?? []) as unknown as Announcement[], error: null };
}

// ---------------------------------------------------------------------------
// List unread notifications for the current user
// ---------------------------------------------------------------------------
export async function listMyNotifications(request:Request) {
 const db=createClient(request);
 const {data:{user},error:authError}=await getVerifiedUser(request,db);
 if(authError||!user)return {notifications:[],error:"Sign in required"};
 const {data,error}=await db.from("notifications").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(50);
 if(error)return {notifications:[],error:error.message};
 const notices=(data??[]) as Notification[];
 const ids=notices.filter(n=>n.resource_type==="announcement").map(n=>n.resource_id);
 const {data:updates}=ids.length?await db.from("event_announcements").select("id,event_id,title").in("id",ids):{data:[]};
 const byId=new Map((updates??[]).map(u=>[u.id,u]));
 return {notifications:notices.map(n=>({...n,update:byId.get(n.resource_id)??null})),error:null};
}
// ---------------------------------------------------------------------------
// List conversations for the current user
// ---------------------------------------------------------------------------
export async function listMyConversations(request: Request) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("conversations")
		.select(
			`
			id, event_id, type, created_at,
			events (title, slug),
			conversation_participants (
				user_id,
				profiles (display_name)
			),
			messages (
				id, body, created_at, sender_id
			)
		`)
		.order("created_at", { ascending: false });

	if (error) {
		return { conversations: [], error: error.message };
	}

	return { conversations: (data ?? []) as Conversation[], error: null };
}

// ---------------------------------------------------------------------------
// Get messages for a conversation (participant only — RLS enforces)
// ---------------------------------------------------------------------------
export async function getConversationMessages(request: Request, conversationId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("messages")
		.select(
			`
			id, conversation_id, sender_id, body, created_at,
			profiles (display_name)
		`
		)
		.eq("conversation_id", conversationId)
		.order("created_at", { ascending: true });

	if (error) {
		return { messages: [], error: error.message };
	}

	return { messages: (data ?? []) as unknown as Message[], error: null };
}
