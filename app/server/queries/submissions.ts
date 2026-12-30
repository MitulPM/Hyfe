import {literalLike} from "../../domain/discovery";
import {type ScopedFilters,rosterPageSize} from "../../domain/event-operations";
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
export async function listEventSubmissions(request:Request,eventId:string,filters:ScopedFilters={q:"",status:"all",page:1}){
 const db=createClient(request),from=(filters.page-1)*rosterPageSize;
 let query=db.from("submissions").select("id,team_id,title,status,submitted_at,updated_at,teams(name)").eq("event_id",eventId);
 if(filters.q)query=query.ilike("title",literalLike(filters.q));
 if(filters.status!=="all")query=query.eq("status",filters.status);
 const {data,error}=await query.order("created_at",{ascending:false}).order("id",{ascending:false}).range(from,from+rosterPageSize);
 return {submissions:(data??[]).slice(0,rosterPageSize),error:error?.message??null,hasNext:(data??[]).length>rosterPageSize};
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
export async function listMyNotifications(request:Request,options:{unread?:boolean;page?:number}={}) {
 const db=createClient(request);
 const {data:{user},error:authError}=await getVerifiedUser(request,db);
 if(authError||!user)return {notifications:[],error:"Sign in required",hasNext:false};
 const page=Math.max(1,Math.min(500,options.page??1)),limit=20,from=(page-1)*limit;
 let query=db.from("notifications").select("id,type,resource_type,resource_id,created_at,read_at").eq("user_id",user.id);
 if(options.unread)query=query.is("read_at",null);
 const {data,error}=await query.order("created_at",{ascending:false}).order("id",{ascending:false}).range(from,from+limit);
 if(error)return {notifications:[],error:error.message,hasNext:false};
 const rows=data??[],notices=rows.slice(0,limit);
 const idsFor=(type:string)=>notices.filter(n=>n.resource_type===type&&/^[0-9a-f-]{36}$/i.test(n.resource_id)).map(n=>n.resource_id);
 const updateIds=idsFor("announcement"),projectIds=idsFor("submission"),eventIds=idsFor("event");
 const [updates,projects,events]=await Promise.all([
  updateIds.length?db.from("event_announcements").select("id,event_id,title").in("id",updateIds):{data:[]},
  projectIds.length?db.from("submissions").select("id,title").in("id",projectIds):{data:[]},
  eventIds.length?db.from("events").select("id,title").in("id",eventIds):{data:[]}
 ]);
 const updateEvents=[...new Set((updates.data??[]).map(u=>u.event_id))];
 const eventContext=updateEvents.length?await db.from("events").select("id,title").in("id",updateEvents):{data:[]};
 const titles=new Map((eventContext.data??[]).map(e=>[e.id,e.title]));
 const byId=new Map((updates.data??[]).map(u=>[u.id,{...u,event_title:titles.get(u.event_id)??null}])),projectById=new Map((projects.data??[]).map(u=>[u.id,u])),eventById=new Map((events.data??[]).map(u=>[u.id,u]));
 return {notifications:notices.map(n=>({...n,update:byId.get(n.resource_id)??null,project:projectById.get(n.resource_id)??null,event:eventById.get(n.resource_id)??null})),error:null,hasNext:rows.length>limit};
}
// ---------------------------------------------------------------------------
// List conversations for the current user
// ---------------------------------------------------------------------------
export async function listMyConversations(request: Request) {
 const {data,error}=await createClient(request).from("conversations")
 .select("id,event_id,type,created_at,events(title,slug)").order("created_at",{ascending:false}).limit(50);
 return {conversations:(data??[]) as Conversation[],error:error?.message??null};
}

export async function getConversationMessages(request: Request, conversationId: string) {
 const {data,error}=await createClient(request).rpc("list_my_thread_messages",{p_thread:conversationId});
 return {messages:((data??[]) as (Message & {display_name:string})[]).map(m=>({...m,profiles:{display_name:m.display_name}})),error:error?.message??null};
}
