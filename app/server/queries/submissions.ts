// Hyfe 2.0 — Submissions & Communications queries (P4)
// Server-side reads for submissions, announcements, notifications, conversations, messages.

import { createClient } from "../db/supabase/server";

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
export async function getMyTeamSubmission(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("submissions")
		.select(
			`
			*,
			teams (name),
			events (slug, title, ends_at)
		`
		)
		.eq("event_id", eventId)
		.single();

	if (error) {
		return { submission: null, error: error.message };
	}

	return { submission: data as Submission, error: null };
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
			teams (name),
			team_members (
				user_id,
				profiles (display_name, identity_kind)
			)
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
export async function listMyNotifications(request: Request) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("notifications")
		.select("*")
		.eq("user_id", (supabase as any).auth?.getUser?.())
		.is("read_at", null)
		.order("created_at", { ascending: false })
		.limit(50);

	if (error) {
		return { notifications: [], error: error.message };
	}

	return { notifications: (data ?? []) as Notification[], error: null };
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
