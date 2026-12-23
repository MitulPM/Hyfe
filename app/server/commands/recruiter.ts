// Hyfe 2.0 — Recruiter commands (P7)
// Server-side writes for recruiter profiles, interviews, job postings, and pipeline.
// Validation happens here; RLS is the final authorization backstop.

import { redirect } from "react-router";
import { createClient } from "../db/supabase/server";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Validation schemas
// ---------------------------------------------------------------------------
export const createRecruiterProfileSchema = z.object({
	company_name: z.string().min(1, "Company name is required").max(200),
	company_website: z.string().url("Invalid URL").optional().or(z.literal("")).default(""),
	company_size: z.string().max(100).default(""),
	industry: z.string().max(100).default(""),
	bio: z.string().max(2000).default(""),
	hiring_intent: z.string().max(2000).default(""),
});

export const updateRecruiterProfileSchema = createRecruiterProfileSchema.partial();

export const scheduleInterviewSchema = z.object({
	event_id: z.string().uuid(),
	participant_id: z.string().uuid(),
	submission_id: z.string().uuid().optional(),
	scheduled_at: z.string().datetime(),
	duration_minutes: z.coerce.number().int().positive().default(30),
	meeting_link: z.string().url("Invalid URL").optional().or(z.literal("")).default(""),
});

export const cancelInterviewSchema = z.object({
	interview_id: z.string().uuid(),
});

export const createJobPostingSchema = z.object({
	title: z.string().min(1, "Title is required").max(200),
	description: z.string().min(1, "Description is required").max(5000),
	location: z.string().max(200).default(""),
	remote_allowed: z.boolean().default(false),
	employment_type: z.enum(["full_time", "part_time", "contract", "internship"]).default("full_time"),
	salary_min: z.coerce.number().int().nonnegative().optional(),
	salary_max: z.coerce.number().int().nonnegative().optional(),
	currency: z.string().default("USD"),
	equity_offered: z.boolean().default(false),
	visa_sponsorship: z.boolean().default(false),
});

export const updateJobPostingSchema = createJobPostingSchema.partial();

export const updatePipelineStageSchema = z.object({
	interview_id: z.string().uuid(),
	stage: z.enum(["screening", "technical", "onsite", "offer", "hired", "rejected", "withdrawn"]),
	score: z.coerce.number().int().min(0).max(100).optional(),
	feedback: z.string().max(2000).default(""),
});

// ---------------------------------------------------------------------------
// Create recruiter profile (requires recruiter role grant)
// ---------------------------------------------------------------------------
export async function createRecruiterProfile(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	// Verify user has recruiter role grant
	const { data: roleGrant } = await supabase
		.from("role_grants")
		.select("id")
		.eq("user_id", user.id)
		.eq("role", "recruiter")
		.is("revoked_at", null)
		.single();

	if (!roleGrant) {
		return { error: "not_authorized_recruiter" };
	}

	// Check if profile already exists
	const { data: existing } = await supabase
		.from("recruiter_profiles")
		.select("id")
		.eq("user_id", user.id)
		.single();

	if (existing) {
		return { error: "profile_already_exists" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = createRecruiterProfileSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	const { data: inserted, error } = await supabase
		.from("recruiter_profiles")
		.insert({
			user_id: user.id,
			company_name: data.company_name,
			company_website: data.company_website || null,
			company_size: data.company_size || null,
			industry: data.industry || null,
			bio: data.bio || null,
			hiring_intent: data.hiring_intent || null,
			verified: false,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { profile: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Update recruiter profile
// ---------------------------------------------------------------------------
export async function updateRecruiterProfile(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = updateRecruiterProfileSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	const update: Record<string, any> = {};
	if (data.company_name !== undefined) update.company_name = data.company_name;
	if (data.company_website !== undefined) update.company_website = data.company_website || null;
	if (data.company_size !== undefined) update.company_size = data.company_size || null;
	if (data.industry !== undefined) update.industry = data.industry || null;
	if (data.bio !== undefined) update.bio = data.bio || null;
	if (data.hiring_intent !== undefined) update.hiring_intent = data.hiring_intent || null;

	const { data: updated, error } = await supabase
		.from("recruiter_profiles")
		.update(update)
		.eq("user_id", user.id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { profile: updated, error: null };
}

// ---------------------------------------------------------------------------
// Schedule interview (recruiter only, via RPC)
// ---------------------------------------------------------------------------
export async function scheduleInterview(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	// Verify user is a verified recruiter
	const { data: profile } = await supabase
		.from("recruiter_profiles")
		.select("id")
		.eq("user_id", user.id)
		.eq("verified", true)
		.single();

	if (!profile) {
		return { error: "not_verified_recruiter" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = scheduleInterviewSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	// Call atomic RPC
	const { data: result, error } = await supabase.rpc("schedule_interview", {
		p_event_id: data.event_id,
		p_recruiter_id: profile.id,
		p_participant_id: data.participant_id,
		p_submission_id: data.submission_id ?? null,
		p_scheduled_at: data.scheduled_at,
		p_duration_minutes: data.duration_minutes,
		p_meeting_link: data.meeting_link || null,
	});

	if (error) {
		return { error: error.message };
	}

	const resultData = result?.[0];
	if (!resultData || !resultData.success) {
		return { error: resultData?.error || "schedule_interview_failed" };
	}

	return { interview_id: resultData.interview_id, error: null };
}

// ---------------------------------------------------------------------------
// Cancel interview
// ---------------------------------------------------------------------------
export async function cancelInterview(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const parsed = cancelInterviewSchema.safeParse(Object.fromEntries(formData.entries()));
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const { data: result, error } = await supabase.rpc("cancel_interview", {
		p_interview_id: parsed.data.interview_id,
		p_canceller_id: user.id,
	});

	if (error) {
		return { error: error.message };
	}

	const resultData = result?.[0];
	if (!resultData || !resultData.success) {
		return { error: resultData?.error || "cancel_interview_failed" };
	}

	return { success: true, error: null };
}

// ---------------------------------------------------------------------------
// Create job posting (recruiter only)
// ---------------------------------------------------------------------------
export async function createJobPosting(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	// Verify user is a verified recruiter
	const { data: profile } = await supabase
		.from("recruiter_profiles")
		.select("id")
		.eq("user_id", user.id)
		.eq("verified", true)
		.single();

	if (!profile) {
		return { error: "not_verified_recruiter" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = createJobPostingSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	const { data: inserted, error } = await supabase
		.from("job_postings")
		.insert({
			recruiter_id: profile.id,
			title: data.title,
			description: data.description,
			location: data.location || null,
			remote_allowed: data.remote_allowed,
			employment_type: data.employment_type,
			salary_min: data.salary_min ?? null,
			salary_max: data.salary_max ?? null,
			currency: data.currency,
			equity_offered: data.equity_offered,
			visa_sponsorship: data.visa_sponsorship,
			status: "draft",
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { posting: inserted, error: null };
}

// ---------------------------------------------------------------------------
// Update job posting (recruiter only, draft only)
// ---------------------------------------------------------------------------
export async function updateJobPosting(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	// Verify ownership
	const { data: profile } = await supabase
		.from("recruiter_profiles")
		.select("id")
		.eq("user_id", user.id)
		.single();

	if (!profile) {
		return { error: "not_recruiter" };
	}

	// Verify posting exists and is draft
	const { data: posting, error: fetchError } = await supabase
		.from("job_postings")
		.select("id, status")
		.eq("id", formData.get("posting_id"))
		.eq("recruiter_id", profile.id)
		.single();

	if (fetchError || !posting) {
		return { error: "posting_not_found" };
	}

	if (posting.status !== "draft") {
		return { error: "cannot_edit_published_posting" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = updateJobPostingSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	const update: Record<string, any> = {};
	if (data.title !== undefined) update.title = data.title;
	if (data.description !== undefined) update.description = data.description;
	if (data.location !== undefined) update.location = data.location || null;
	if (data.remote_allowed !== undefined) update.remote_allowed = data.remote_allowed;
	if (data.employment_type !== undefined) update.employment_type = data.employment_type;
	if (data.salary_min !== undefined) update.salary_min = data.salary_min ?? null;
	if (data.salary_max !== undefined) update.salary_max = data.salary_max ?? null;
	if (data.currency !== undefined) update.currency = data.currency;
	if (data.equity_offered !== undefined) update.equity_offered = data.equity_offered;
	if (data.visa_sponsorship !== undefined) update.visa_sponsorship = data.visa_sponsorship;

	const { data: updated, error } = await supabase
		.from("job_postings")
		.update(update)
		.eq("id", posting.id)
		.eq("recruiter_id", profile.id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { posting: updated, error: null };
}

// ---------------------------------------------------------------------------
// Publish job posting
// ---------------------------------------------------------------------------
export async function publishJobPosting(request: Request, postingId: string) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	const { data: profile } = await supabase
		.from("recruiter_profiles")
		.select("id")
		.eq("user_id", user.id)
		.single();

	if (!profile) {
		return { error: "not_recruiter" };
	}

	const { data: posting, error: fetchError } = await supabase
		.from("job_postings")
		.select("id, status")
		.eq("id", postingId)
		.eq("recruiter_id", profile.id)
		.single();

	if (fetchError || !posting) {
		return { error: "posting_not_found" };
	}

	if (posting.status === "published") {
		return { error: "already_published" };
	}

	const { data: updated, error } = await supabase
		.from("job_postings")
		.update({ status: "published", published_at: new Date().toISOString() })
		.eq("id", postingId)
		.eq("recruiter_id", profile.id)
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { posting: updated, error: null };
}

// ---------------------------------------------------------------------------
// Update pipeline stage (recruiter only)
// ---------------------------------------------------------------------------
export async function updatePipelineStage(request: Request, formData: FormData) {
	const supabase = createClient(request);

	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return { error: "not_authenticated" };
	}

	// Verify user is recruiter for this interview
	const { data: interview } = await supabase
		.from("interviews")
		.select("id, recruiter_id")
		.eq("id", formData.get("interview_id"))
		.single();

	if (!interview) {
		return { error: "interview_not_found" };
	}

	const { data: profile } = await supabase
		.from("recruiter_profiles")
		.select("id")
		.eq("id", interview.recruiter_id)
		.eq("user_id", user.id)
		.single();

	if (!profile) {
		return { error: "not_authorized_recruiter" };
	}

	const raw = Object.fromEntries(formData.entries());
	const parsed = updatePipelineStageSchema.safeParse(raw);
	if (!parsed.success) {
		return { error: "validation_failed", issues: parsed.error.flatten() };
	}

	const data = parsed.data;

	const { data: inserted, error } = await supabase
		.from("candidate_pipeline")
		.insert({
			interview_id: data.interview_id,
			stage: data.stage,
			score: data.score ?? null,
			feedback: data.feedback || null,
			moved_by: user.id,
		})
		.select()
		.single();

	if (error) {
		return { error: error.message };
	}

	return { pipeline: inserted, error: null };
}
