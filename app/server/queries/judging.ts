// Hyfe 2.0 — Judging & Reports queries (P5)
// Server-side reads for rubrics, judge invitations, scores, and reports.

import { createClient } from "../db/supabase/server";

export interface Rubric {
	id: string;
	event_id: string;
	name: string;
	description: string;
	max_score: number;
	is_active: boolean;
	created_at: string;
	updated_at: string;
	criteria?: RubricCriterion[];
}

export interface RubricCriterion {
	id: string;
	rubric_id: string;
	name: string;
	description: string;
	weight: number;
	max_points: number;
	sort_order: number;
	created_at: string;
}

export interface JudgeInvitation {
	id: string;
	event_id: string;
	inviter_id: string;
	invitee_id: string;
	status: "pending" | "accepted" | "declined" | "revoked";
	idempotency_key: string;
	created_at: string;
	decided_at: string | null;
	decided_by: string | null;
	version: number;
}

export interface Score {
	id: string;
	event_id: string;
	submission_id: string;
	judge_id: string;
	criterion_id: string;
	points: number;
	notes: string;
	created_at: string;
	updated_at: string;
}

export interface ScoreReview {
	id: string;
	score_id: string;
	reviewer_id: string;
	original_points: number;
	adjusted_points: number;
	reason: string;
	created_at: string;
}

export interface EventReport {
	id: string;
	event_id: string;
	generated_by: string;
	generated_at: string;
	report_type: "interim" | "final";
	published: boolean;
	published_at: string | null;
	entries?: EventReportEntry[];
}

export interface EventReportEntry {
	id: string;
	report_id: string;
	submission_id: string;
	total_score: number;
	max_possible_score: number;
	rank: number;
	created_at: string;
}

// ---------------------------------------------------------------------------
// Get the active rubric for an event (public)
// ---------------------------------------------------------------------------
export async function getEventRubric(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("rubrics")
		.select(
			`
			id, event_id, name, description, max_score, is_active, created_at, updated_at,
			rubric_criteria (*, sort_order)
		`
		)
		.eq("event_id", eventId)
		.eq("is_active", true)
		.single();

	if (error) {
		return { rubric: null, error: error.message };
	}

	return { rubric: data as Rubric, error: null };
}

// ---------------------------------------------------------------------------
// List rubrics for an event (owner only — RLS enforces)
// ---------------------------------------------------------------------------
export async function listEventRubrics(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("rubrics")
		.select(
			`
			id, event_id, name, description, max_score, is_active, created_at, updated_at,
			rubric_criteria (*, sort_order)
		`
		)
		.eq("event_id", eventId)
		.order("created_at", { ascending: false });

	if (error) {
		return { rubrics: [], error: error.message };
	}

	return { rubrics: (data ?? []) as Rubric[], error: null };
}

// ---------------------------------------------------------------------------
// List judge invitations for an event (owner only — RLS enforces)
// ---------------------------------------------------------------------------
export async function listEventJudgeInvitations(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("judge_invitations")
		.select(
			`
			id, event_id, inviter_id, invitee_id, status,
			idempotency_key, created_at, decided_at, decided_by, version,
			profiles!judge_invitations_invitee_id_fkey (display_name, identity_kind)
		`
		)
		.eq("event_id", eventId)
		.order("created_at", { ascending: false });

	if (error) {
		return { invitations: [], error: error.message };
	}

	return { invitations: (data ?? []) as JudgeInvitation[], error: null };
}

// ---------------------------------------------------------------------------
// List pending judge invitations received by current user
// ---------------------------------------------------------------------------
export async function listMyJudgeInvitations(request: Request) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("judge_invitations")
		.select(
			`
			id, event_id, inviter_id, invitee_id, status,
			idempotency_key, created_at, decided_at, decided_by, version,
			events (title, slug),
			profiles!judge_invitations_inviter_id_fkey (display_name)
		`
		)
		.eq("invitee_id", (supabase as any).auth?.getUser?.())
		.eq("status", "pending")
		.order("created_at", { ascending: false });

	if (error) {
		return { invitations: [], error: error.message };
	}

	return { invitations: (data ?? []) as JudgeInvitation[], error: null };
}

// ---------------------------------------------------------------------------
// List scores for a submission (judge: own scores; owner: all)
// ---------------------------------------------------------------------------
export async function listSubmissionScores(request: Request, submissionId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("scores")
		.select(
			`
			id, event_id, submission_id, judge_id, criterion_id, points, notes,
			created_at, updated_at,
			profiles (display_name),
			rubric_criteria (name, max_points, sort_order)
		`)
		.eq("submission_id", submissionId)
		.order("created_at", { ascending: true });

	if (error) {
		return { scores: [], error: error.message };
	}

	return { scores: (data ?? []) as Score[], error: null };
}

// ---------------------------------------------------------------------------
// List scores by judge for an event (judge: own; owner: all)
// ---------------------------------------------------------------------------
export async function listJudgeScores(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("scores")
		.select(
			`
			id, event_id, submission_id, judge_id, criterion_id, points, notes,
			created_at, updated_at,
			submissions (title, team_id),
			rubric_criteria (name, max_points, sort_order)
		`)
		.eq("event_id", eventId)
		.order("created_at", { ascending: true });

	if (error) {
		return { scores: [], error: error.message };
	}

	return { scores: (data ?? []) as Score[], error: null };
}

// ---------------------------------------------------------------------------
// List score reviews for an event (owner only — RLS enforces)
// ---------------------------------------------------------------------------
export async function listEventScoreReviews(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("score_reviews")
		.select(
			`
			id, score_id, reviewer_id, original_points, adjusted_points, reason, created_at,
			scores (submission_id, points),
			profiles (display_name)
		`
		)
		.eq("event_id", eventId)
		.order("created_at", { ascending: false });

	if (error) {
		return { reviews: [], error: error.message };
	}

	return { reviews: (data ?? []) as ScoreReview[], error: null };
}

// ---------------------------------------------------------------------------
// List event reports for an event (owner: all; public: published only)
// ---------------------------------------------------------------------------
export async function listEventReports(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("event_reports")
		.select(
			`
			id, event_id, generated_by, generated_at, report_type, published, published_at,
			event_report_entries (*, submissions (title, team_id)),
			profiles (display_name)
		`
		)
		.eq("event_id", eventId)
		.order("generated_at", { ascending: false });

	if (error) {
		return { reports: [], error: error.message };
	}

	return { reports: (data ?? []) as EventReport[], error: null };
}

// ---------------------------------------------------------------------------
// Get a single event report with entries
// ---------------------------------------------------------------------------
export async function getEventReport(request: Request, reportId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("event_reports")
		.select(
			`
			id, event_id, generated_by, generated_at, report_type, published, published_at,
			event_report_entries (*, submissions (title, team_id)),
			profiles (display_name)
		`
		)
		.eq("id", reportId)
		.single();

	if (error) {
		return { report: null, error: error.message };
	}

	return { report: data as EventReport, error: null };
}

// ---------------------------------------------------------------------------
// Compute submission totals from scores (for report generation)
// ---------------------------------------------------------------------------
export async function computeSubmissionScores(request: Request, eventId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("scores")
		.select("submission_id, points, rubric_criteria (max_points, weight)")
		.eq("event_id", eventId);

	if (error) {
		return { totals: [], error: error.message };
	}

	// Aggregate per submission
	const totals = new Map<string, { total: number; maxPossible: number; count: number }>();

	for (const row of data ?? []) {
		const sid = row.submission_id as string;
		const points = row.points as number;
		const maxPoints = ((row.rubric_criteria as unknown as { max_points: number }[])?.[0]?.max_points) ?? 0;
		const weight = ((row.rubric_criteria as unknown as { weight: number }[])?.[0]?.weight) ?? 1;

		if (!totals.has(sid)) {
			totals.set(sid, { total: 0, maxPossible: 0, count: 0 });
		}

		const t = totals.get(sid)!;
		t.total += points * weight;
		t.maxPossible += maxPoints * weight;
		t.count += 1;
	}

	return {
		totals: Array.from(totals.entries()).map(([submission_id, t]) => ({
			submission_id,
			total_score: t.total,
			max_possible_score: t.maxPossible,
			criterion_count: t.count,
		})),
		error: null,
	};
}
