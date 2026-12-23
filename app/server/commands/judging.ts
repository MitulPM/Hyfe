// Hyfe 2.0 — Judging & Reports commands (P5)
// Server-side writes for rubrics, judge invitations, scoring, reviews, and reports.
// Validation happens here; RLS is the final authorization backstop.
// Atomic scoring uses the upsert_score SQL RPC function.

import { redirect } from "react-router";
import { createClient } from "../db/supabase/server";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Validation schemas
// ---------------------------------------------------------------------------
export const createRubricSchema = z.object({
	event_id: z.string().uuid(),
	name: z.string().min(1, "Rubric name is required").max(200),
	description: z.string().max(1000).default(""),
	max_score: z.coerce.number().int().positive().default(100),
});

export const updateRubricSchema = createRubricSchema.partial().extend({
	rubric_id: z.string().uuid(),
	is_active: z.boolean().optional(),
});

export const createRubricCriterionSchema = z.object({
	rubric_id: z.string().uuid(),
	name: z.string().min(1, "Criterion name is required").max(200),
	description: z.string().max(1000).default(""),
	weight: z.coerce.number().int().positive().default(1),
	max_points: z.coerce.number().int().positive().default(10),
	sort_order: z.coerce.number().int().nonnegative().default(0),
});

export const inviteJudgeSchema = z.object({
	event_id: z.string().uuid(),
	invitee_id: z.string().uuid(),
});

export const acceptJudgeInviteSchema = z.object({
	invite_id: z.string().uuid(),
	idempotency_key: z.string().min(1),
});

export const declineJudgeInviteSchema = z.object({
	invite_id: z.string().uuid(),
	idempotency_key: z.string().min(1),
});

export const revokeJudgeInviteSchema = z.object({
	invite_id: z.string().uuid(),
});

export const upsertScoreSchema = z.object({
	event_id: z.string().uuid(),
	submission_id: z.string().uuid(),
	criterion_id: z.string().uuid(),
	points: z.coerce.number().int().nonnegative(),
	notes: z.string().max(2000).default(""),
});

export const createScoreReviewSchema = z.object({
	score_id: z.string().uuid(),
	adjusted_points: z.coerce.number().int().nonnegative(),
	reason: z.string().min(1, "Reason is required").max(2000),
});

export const generateEventReportSchema = z.object({
	event_id: z.string().uuid(),
	report_type: z.enum(["interim", "final"]).default("final"),
});

export const publishEventReportSchema = z.object({
	report_id: z.string().uuid(),
});

// ---------------------------------------------------------------------------
// Create rubric (event owner only)
// ---------------------------------------------------------------------------
export async function createRubric(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = createRubricSchema.safeParse(raw);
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
		.from("rubrics")
		.insert({
			event_id: data.event_id,
			name: data.name,
			description: data.description,
			max_score: data.max_score,
			is_active: true,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { rubric: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Update rubric (event owner only)
// ---------------------------------------------------------------------------
export async function updateRubric(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = updateRubricSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Verify ownership
	const { data: rubric, error: fetchError } = await supabase
		.from("rubrics")
		.select("id, event_id, is_active")
		.eq("id", data.rubric_id ?? raw.rubric_id)
		.single();

	if (fetchError || !rubric) {
		return { error: "rubric_not_found" };
	}

	const { data: event } = await supabase
		.from("events")
		.select("owner_id")
		.eq("id", rubric.event_id)
		.single();

	if (!event || event.owner_id !== user.id) {
		return { error: "not_owner" };
	}

	const update: Record<string, any> = {};
	if (data.name !== undefined) update.name = data.name;
	if (data.description !== undefined) update.description = data.description;
	if (data.max_score !== undefined) update.max_score = data.max_score;
	if (data.is_active !== undefined) update.is_active = data.is_active;

	const { data: updated, error } = await supabase
		.from("rubrics")
		.update(update)
		.eq("id", rubric.id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { rubric: updated, error: null };
}

// ---------------------------------------------------------------------------
// Create rubric criterion (event owner only)
// ---------------------------------------------------------------------------
export async function createRubricCriterion(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = createRubricCriterionSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Verify rubric ownership
	const { data: rubric, error: fetchError } = await supabase
		.from("rubrics")
		.select("id, event_id")
		.eq("id", data.rubric_id)
		.single();

	if (fetchError || !rubric) {
		return { error: "rubric_not_found" };
	}

	const { data: event } = await supabase
		.from("events")
		.select("owner_id")
		.eq("id", rubric.event_id)
		.single();

	if (!event || event.owner_id !== user.id) {
		return { error: "not_owner" };
	}

	const { data: inserted, error } = await supabase
		.from("rubric_criteria")
		.insert({
			rubric_id: data.rubric_id,
			name: data.name,
			description: data.description,
			weight: data.weight,
			max_points: data.max_points,
			sort_order: data.sort_order,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { criterion: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Invite judge (event owner only)
// ---------------------------------------------------------------------------
export async function inviteJudge(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = inviteJudgeSchema.safeParse(raw);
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

	// Verify invitee exists
	const { data: invitee } = await supabase
		.from("profiles")
		.select("id")
		.eq("id", data.invitee_id)
		.single();

	if (!invitee) {
		return { error: "invitee_not_found" };
	}

	// Check for existing pending invite
	const { data: existing } = await supabase
		.from("judge_invitations")
		.select("id, status")
		.eq("event_id", data.event_id)
		.eq("invitee_id", data.invitee_id)
		.eq("status", "pending")
		.maybeSingle();

	if (existing) {
		return { error: "invite_already_pending" };
	}

	const idempotencyKey = crypto.randomUUID();

	const { data: inserted, error } = await supabase
		.from("judge_invitations")
		.insert({
			event_id: data.event_id,
			inviter_id: user.id,
			invitee_id: data.invitee_id,
			status: "pending",
			idempotency_key: idempotencyKey,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { invitation: inserted, idempotency_key: idempotencyKey, error: null };
}

// ---------------------------------------------------------------------------
// Accept judge invitation (via SQL RPC — atomic)
// ---------------------------------------------------------------------------
export async function acceptJudgeInvite(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const parsed = acceptJudgeInviteSchema.safeParse(Object.fromEntries(formData.entries()));
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const { invite_id, idempotency_key } = parsed.data;

	const { data, error } = await supabase.rpc("accept_judge_invitation", {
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

	return { event: { id: result.event_id, title: result.event_title }, error: null };
}

// ---------------------------------------------------------------------------
// Decline judge invitation (via SQL RPC)
// ---------------------------------------------------------------------------
export async function declineJudgeInvite(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const parsed = declineJudgeInviteSchema.safeParse(Object.fromEntries(formData.entries()));
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const { invite_id, idempotency_key } = parsed.data;

	const { data, error } = await supabase.rpc("decline_judge_invitation", {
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
// Revoke judge invitation (inviter only)
// ---------------------------------------------------------------------------
export async function revokeJudgeInvite(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const parsed = revokeJudgeInviteSchema.safeParse(Object.fromEntries(formData.entries()));
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const { data, error } = await supabase.rpc("revoke_judge_invitation", {
		p_invite_id: parsed.data.invite_id,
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
// Upsert score (judge only, via SQL RPC — atomic)
// ---------------------------------------------------------------------------
export async function upsertScore(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = upsertScoreSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	const { data: result, error } = await supabase.rpc("upsert_score", {
		p_event_id: data.event_id,
		p_submission_id: data.submission_id,
		p_judge_id: user.id,
		p_criterion_id: data.criterion_id,
		p_points: data.points,
		p_notes: data.notes,
	});

	if (error) {
		return { error: error.message };
	}

	const scoreResult = result?.[0];
	if (!scoreResult || !scoreResult.success) {
		return { error: scoreResult?.error || "score_upsert_failed" };
	}

	return { score_id: scoreResult.score_id, error: null };
}

// ---------------------------------------------------------------------------
// Create score review (event owner only)
// ---------------------------------------------------------------------------
export async function createScoreReview(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = createScoreReviewSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Verify score exists and user is event owner
	const { data: score, error: fetchError } = await supabase
		.from("scores")
		.select(
			`
			id, submission_id, points,
			submissions (event_id, team_id)
		`
		)
		.eq("id", data.score_id)
		.single();

	if (fetchError || !score) {
		return { error: "score_not_found" };
	}

	const submission = (score.submissions as unknown as { event_id: string } | null);
	if (!submission) {
		return { error: "submission_not_found" };
	}

	const { data: event } = await supabase
		.from("events")
		.select("owner_id")
		.eq("id", submission.event_id)
		.single();

	if (!event || event.owner_id !== user.id) {
		return { error: "not_owner" };
	}

	// Get original points
	const originalPoints = (score.points as unknown as number);

	const { data: inserted, error } = await supabase
		.from("score_reviews")
		.insert({
			score_id: data.score_id,
			reviewer_id: user.id,
			original_points: originalPoints,
			adjusted_points: data.adjusted_points,
			reason: data.reason,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { review: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Generate event report (event owner only)
// ---------------------------------------------------------------------------
export async function generateEventReport(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = generateEventReportSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Verify ownership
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

	if (data.report_type === "final") {
		// Check for existing published final report
		const { data: existing } = await supabase
			.from("event_reports")
			.select("id")
			.eq("event_id", data.event_id)
			.eq("report_type", "final")
			.eq("published", true)
			.maybeSingle();

		if (existing) {
			return { error: "final_report_already_published" };
		}
	}

	const { data: inserted, error } = await supabase
		.from("event_reports")
		.insert({
			event_id: data.event_id,
			generated_by: user.id,
			report_type: data.report_type,
			published: false,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { report: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Publish event report (event owner only)
// ---------------------------------------------------------------------------
export async function publishEventReport(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const parsed = publishEventReportSchema.safeParse(Object.fromEntries(formData.entries()));
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const { report_id } = parsed.data;

	// Verify ownership
	const { data: report, error: fetchError } = await supabase
		.from("event_reports")
		.select("id, event_id, published")
		.eq("id", report_id)
		.single();

	if (fetchError || !report) {
		return { error: "report_not_found" };
	}

	if (report.published) {
		return { error: "report_already_published" };
	}

	const { data: event } = await supabase
		.from("events")
		.select("owner_id")
		.eq("id", report.event_id)
		.single();

	if (!event || event.owner_id !== user.id) {
		return { error: "not_owner" };
	}

	// Compute and insert report entries from current scores

	// Fetch scores aggregated by submission
	const { data: scores } = await supabase
		.from("scores")
		.select("submission_id, points, rubric_criteria (max_points, weight)")
		.eq("event_id", report.event_id);

	const totalsMap = new Map<string, { total: number; maxPossible: number }>();
	for (const row of scores ?? []) {
		const sid = row.submission_id as string;
		const points = row.points as number;
		const maxPoints = ((row.rubric_criteria as unknown as { max_points: number }[])?.[0]?.max_points) ?? 0;
		const weight = ((row.rubric_criteria as unknown as { weight: number }[])?.[0]?.weight) ?? 1;

		if (!totalsMap.has(sid)) {
			totalsMap.set(sid, { total: 0, maxPossible: 0 });
		}
		const t = totalsMap.get(sid)!;
		t.total += points * weight;
		t.maxPossible += maxPoints * weight;
	}

	// Get submissions sorted by total score desc
	const sorted = Array.from(totalsMap.entries()).sort((a, b) => b[1].total - a[1].total);

	// Insert entries
	const entries = sorted.map(([submission_id, t], idx) => ({
		report_id,
		submission_id,
		total_score: t.total,
		max_possible_score: t.maxPossible,
		rank: idx + 1,
	}));

	if (entries.length > 0) {
		const { error: insertError } = await supabase
			.from("event_report_entries")
			.insert(entries);

		if (insertError) {
			return { error: insertError.message };
		}
	}

	// Publish the report
	const { data: updated, error } = await supabase
		.from("event_reports")
		.update({ published: true, published_at: new Date().toISOString() })
		.eq("id", report_id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { report: updated, error: null };
}
