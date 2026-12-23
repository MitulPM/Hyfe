// Hyfe 2.0 — Submissions & Communications commands (P4)
// Server-side writes for submissions, announcements, notifications, conversations, messages.
// Validation happens here; RLS is the final authorization backstop.

import { redirect } from "react-router";
import { createClient } from "../db/supabase/server";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Validation schemas
// ---------------------------------------------------------------------------
export const createSubmissionSchema = z.object({
	event_id: z.string().uuid(),
	team_id: z.string().uuid(),
	title: z.string().min(1, "Title is required").max(200),
	description: z.string().max(5000).default(""),
	repo_url: z.string().url("Invalid URL").optional().or(z.literal("")).default(""),
	demo_url: z.string().url("Invalid URL").optional().or(z.literal("")).default(""),
});

export const submitSubmissionSchema = z.object({
	submission_id: z.string().uuid(),
});

export const createAnnouncementSchema = z.object({
	event_id: z.string().uuid(),
	title: z.string().min(1, "Title is required").max(200),
	body: z.string().min(1, "Body is required").max(5000),
});

export const createConversationSchema = z.object({
	event_id: z.string().uuid(),
	type: z.enum(["direct", "team", "sponsor"]).default("direct"),
	participant_ids: z.array(z.string().uuid()).min(1, "At least one participant required"),
});

export const createMessageSchema = z.object({
	conversation_id: z.string().uuid(),
	body: z.string().min(1, "Message body is required").max(5000),
});

export const markNotificationReadSchema = z.object({
	notification_id: z.string().uuid(),
});

// ---------------------------------------------------------------------------
// Create submission draft (team member only)
// ---------------------------------------------------------------------------
export async function createSubmission(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = createSubmissionSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Verify user is a member of the team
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

	// Check for existing submission (draft or submitted)
	const { data: existing } = await supabase
		.from("submissions")
		.select("id, status")
		.eq("event_id", data.event_id)
		.eq("team_id", data.team_id)
		.maybeSingle();

	if (existing) {
		return { error: "submission_already_exists" };
	}

	const { data: inserted, error } = await supabase
		.from("submissions")
		.insert({
			event_id: data.event_id,
			team_id: data.team_id,
			title: data.title,
			description: data.description,
			repo_url: data.repo_url || null,
			demo_url: data.demo_url || null,
			status: "draft",
			version: 1,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { submission: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Update submission draft (team member only, draft only)
// ---------------------------------------------------------------------------
export async function updateSubmission(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = createSubmissionSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Verify ownership and draft status
	const { data: submission, error: fetchError } = await supabase
		.from("submissions")
		.select("id, team_id, event_id, status, version")
		.eq("id", raw.submission_id)
		.single();

	if (fetchError || !submission) {
		return { error: "submission_not_found" };
	}

	if (submission.status !== "draft") {
		return { error: "cannot_edit_submitted" };
	}

	// Verify user is a team member
	const { data: member } = await supabase
		.from("team_members")
		.select("id")
		.eq("team_id", submission.team_id)
		.eq("user_id", user.id)
		.is("left_at", null)
		.single();

	if (!member) {
		return { error: "not_team_member" };
	}

	const { data: updated, error } = await supabase
		.from("submissions")
		.update({
			title: data.title,
			description: data.description,
			repo_url: data.repo_url || null,
			demo_url: data.demo_url || null,
		})
		.eq("id", submission.id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { submission: updated, error: null };
}

// ---------------------------------------------------------------------------
// Submit submission (team member only, deadline enforced server-side)
// ---------------------------------------------------------------------------
export async function submitSubmission(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const parsed = submitSubmissionSchema.safeParse(Object.fromEntries(formData.entries()));
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const { submission_id } = parsed.data;

	// Fetch submission to verify ownership and draft status
	const { data: submission, error: fetchError } = await supabase
		.from("submissions")
		.select("id, team_id, event_id, status, title, description, version")
		.eq("id", submission_id)
		.single();

	if (fetchError || !submission) {
		return { error: "submission_not_found" };
	}

	if (submission.status !== "draft") {
		return { error: "already_submitted" };
	}

	// Verify user is a team member
	const { data: member } = await supabase
		.from("team_members")
		.select("id")
		.eq("team_id", submission.team_id)
		.eq("user_id", user.id)
		.is("left_at", null)
		.single();

	if (!member) {
		return { error: "not_team_member" };
	}

	// Validate required fields for submission
	if (!submission.title || submission.title.trim().length === 0) {
		return { error: "title_required" };
	}

	// Submit — deadline enforced by DB trigger (guard_submission_deadline)
	const { data: updated, error } = await supabase
		.from("submissions")
		.update({
			status: "submitted",
			submitted_at: new Date().toISOString(),
			version: (submission.version ?? 1) + 1,
		})
		.eq("id", submission_id)
		.select()
		.single();

	if (error) {
		// Deadline violation from DB trigger
		if (error.code === "23514") {
			return { error: "submission_deadline_passed" };
		}
		return { error: error.message };
	}

	// Create notification for event owner
	const { data: event } = await supabase
		.from("events")
		.select("owner_id, title")
		.eq("id", submission.event_id)
		.single();

	if (event?.owner_id) {
		await supabase.from("notifications").insert({
			user_id: event.owner_id,
			type: "submission_submitted",
			resource_type: "submission",
			resource_id: submission_id,
			dedupe_key: `submission_submitted:${submission_id}`,
		});
	}

	return { submission: updated, error: null };
}

// ---------------------------------------------------------------------------
// Withdraw submission (team member only, submitted only)
// ---------------------------------------------------------------------------
export async function withdrawSubmission(request: Request, submissionId: string) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const { data: submission, error: fetchError } = await supabase
		.from("submissions")
		.select("id, team_id, status")
		.eq("id", submissionId)
		.single();

	if (fetchError || !submission) {
		return { error: "submission_not_found" };
	}

	if (submission.status !== "submitted") {
		return { error: "not_submitted" };
	}

	// Verify user is a team member
	const { data: member } = await supabase
		.from("team_members")
		.select("id")
		.eq("team_id", submission.team_id)
		.eq("user_id", user.id)
		.is("left_at", null)
		.single();

	if (!member) {
		return { error: "not_team_member" };
	}

	const { data: updated, error } = await supabase
		.from("submissions")
		.update({ status: "withdrawn" })
		.eq("id", submissionId)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { submission: updated, error: null };
}

// ---------------------------------------------------------------------------
// Create announcement (event owner only)
// ---------------------------------------------------------------------------
export async function createAnnouncement(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = createAnnouncementSchema.safeParse(raw);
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
		.from("event_announcements")
		.insert({
			event_id: data.event_id,
			owner_id: user.id,
			title: data.title,
			body: data.body,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	// Create notifications for all registered participants
	const { data: registrations } = await supabase
		.from("registrations")
		.select("user_id")
		.eq("event_id", data.event_id)
		.eq("status", "registered");

	if (registrations) {
		const notificationRows = registrations.map((r: { user_id: string }) => ({
			user_id: r.user_id,
			type: "announcement",
			resource_type: "announcement",
			resource_id: inserted.id,
			dedupe_key: `announcement:${inserted.id}:${r.user_id}`,
		}));

		await supabase.from("notifications").insert(notificationRows);
	}

	return { announcement: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Create conversation (event owner only)
// ---------------------------------------------------------------------------
export async function createConversation(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = createConversationSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Verify user is the event owner
	const { data: event, error: fetchError } = await supabase
		.from("events")
		.select("id, owner_id")
		.eq("id", data.event_id)
		.single();

	if (fetchError || !event) {
		return { error: "event_not_found" };
	}

	if (event.owner_id !== user.id) {
		return { error: "not_owner" };
	}

	const { data: inserted, error } = await supabase
		.from("conversations")
		.insert({
			event_id: data.event_id,
			type: data.type,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	// Add participants (owner + all specified)
	const participantIds = [...new Set([user.id, ...data.participant_ids])];
	const participantRows = participantIds.map((pid) => ({
		conversation_id: inserted.id,
		user_id: pid,
	}));

	await supabase.from("conversation_participants").insert(participantRows);

	return { conversation: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Send message (conversation participant only)
// ---------------------------------------------------------------------------
export async function sendMessage(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = createMessageSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Verify user is a participant
	const { data: participant } = await supabase
		.from("conversation_participants")
		.select("conversation_id, user_id, left_at")
		.eq("conversation_id", data.conversation_id)
		.eq("user_id", user.id)
		.is("left_at", null)
		.single();

	if (!participant) {
		return { error: "not_participant" };
	}

	const { data: inserted, error } = await supabase
		.from("messages")
		.insert({
			conversation_id: data.conversation_id,
			sender_id: user.id,
			body: data.body,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	// Update read marker for sender
	await supabase.from("read_markers").upsert({
		user_id: user.id,
		conversation_id: data.conversation_id,
		last_read_message_id: inserted.id,
		updated_at: new Date().toISOString(),
	});

	return { message: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Mark notification as read (self only)
// ---------------------------------------------------------------------------
export async function markNotificationRead(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const parsed = markNotificationReadSchema.safeParse(Object.fromEntries(formData.entries()));
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const { notification_id } = parsed.data;

	// Verify ownership
	const { data: notification, error: fetchError } = await supabase
		.from("notifications")
		.select("id, user_id, read_at")
		.eq("id", notification_id)
		.single();

	if (fetchError || !notification) {
		return { error: "notification_not_found" };
	}

	if (notification.user_id !== user.id) {
		return { error: "not_owner" };
	}

	if (notification.read_at) {
		return { error: "already_read" };
	}

	const { data: updated, error } = await supabase
		.from("notifications")
		.update({ read_at: new Date().toISOString() })
		.eq("id", notification_id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { notification: updated, error: null };
}
