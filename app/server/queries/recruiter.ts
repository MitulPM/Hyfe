// Hyfe 2.0 — Recruiter queries (P7)
// Server-side reads for recruiter profiles, interviews, job postings, and pipeline.

import { createClient,getVerifiedUser } from "../db/supabase/server";

export interface RecruiterProfile {
	id: string;
	user_id: string;
	company_name: string;
	company_website: string;
	company_size: string;
	industry: string;
	verified: boolean;
	verified_at: string | null;
	verified_by: string | null;
	bio: string;
	hiring_intent: string;
	created_at: string;
	updated_at: string;
	profiles?: { display_name: string; identity_kind: string };
}

export interface Interview {
	id: string;
	event_id: string;
	recruiter_id: string;
	participant_id: string;
	submission_id: string | null;
	scheduled_at: string;
	duration_minutes: number;
	status: "scheduled" | "completed" | "cancelled" | "no_show";
	meeting_link: string;
	notes: string;
	created_at: string;
	updated_at: string;
	cancelled_at: string | null;
	cancelled_by: string | null;
	recruiter_profiles?: { company_name: string; user_id: string };
	participants?: { display_name: string; identity_kind: string };
	submissions?: { title: string; team_id: string };
	pipeline?: { stage: string; score: number | null }[];
}

export interface JobPosting {
	id: string;
	recruiter_id: string;
	title: string;
	description: string;
	location: string;
	remote_allowed: boolean;
	employment_type: "full_time" | "part_time" | "contract" | "internship";
	salary_min: number | null;
	salary_max: number | null;
	currency: string;
	equity_offered: boolean;
	visa_sponsorship: boolean;
	status: "draft" | "published" | "closed" | "expired";
	published_at: string | null;
	expires_at: string | null;
	created_at: string;
	updated_at: string;
	recruiter_profiles?: { company_name: string };
}

export interface PipelineEntry {
	id: string;
	interview_id: string;
	stage: "screening" | "technical" | "onsite" | "offer" | "hired" | "rejected" | "withdrawn";
	score: number | null;
	feedback: string;
	moved_at: string;
	moved_by: string | null;
}

// ---------------------------------------------------------------------------
// Get current user's recruiter profile
// ---------------------------------------------------------------------------
export async function getMyRecruiterProfile(request:Request) {
 const supabase=createClient(request);const {data:{user},error:authError}=await getVerifiedUser(request,supabase);
 if(authError||!user)return {profile:null,error:"Sign in again."};
 const {data,error}=await supabase.from("recruiter_profiles").select("*").eq("user_id",user.id).maybeSingle();
 return {profile:data as RecruiterProfile|null,error:error?.message??null};
}

// ---------------------------------------------------------------------------
// Get a recruiter profile by ID (public for verified)
// ---------------------------------------------------------------------------
export async function getRecruiterProfile(request: Request, profileId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("recruiter_profiles")
		.select("*, profiles (display_name, identity_kind)")
		.eq("id", profileId)
		.single();

	if (error) {
		return { profile: null, error: error.message };
	}

	return { profile: data as RecruiterProfile, error: null };
}

// ---------------------------------------------------------------------------
// List interviews for current recruiter
// ---------------------------------------------------------------------------
export async function listMyInterviews(request: Request) {
	const supabase = createClient(request);

	const { data: profile } = await supabase
		.from("recruiter_profiles")
		.select("id")
		.eq("user_id", (supabase as any).auth?.getUser?.())
		.single();

	if (!profile) {
		return { interviews: [], error: "recruiter_profile_not_found" };
	}

	const { data, error } = await supabase
		.from("interviews")
		.select(
			`
			id, event_id, recruiter_id, participant_id, submission_id,
			scheduled_at, duration_minutes, status, meeting_link, notes,
			created_at, updated_at, cancelled_at, cancelled_by,
			recruiter_profiles (company_name, user_id),
			participants (display_name, identity_kind),
			submissions (title, team_id),
			pipeline (stage, score, moved_at)
		`
		)
		.eq("recruiter_id", profile.id)
		.order("scheduled_at", { ascending: true });

	if (error) {
		return { interviews: [], error: error.message };
	}

	return { interviews: (data ?? []) as unknown as Interview[], error: null };
}

// ---------------------------------------------------------------------------
// List interviews for current participant
// ---------------------------------------------------------------------------
export async function listMyParticipantInterviews(request: Request) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("interviews")
		.select(
			`
			id, event_id, recruiter_id, participant_id, submission_id,
			scheduled_at, duration_minutes, status, meeting_link, notes,
			created_at, updated_at, cancelled_at, cancelled_by,
			recruiter_profiles (company_name, user_id),
			participants (display_name, identity_kind),
			submissions (title, team_id),
			pipeline (stage, score, moved_at)
		`
		)
		.eq("participant_id", (supabase as any).auth?.getUser?.())
		.order("scheduled_at", { ascending: true });

	if (error) {
		return { interviews: [], error: error.message };
	}

	return { interviews: (data ?? []) as unknown as Interview[], error: null };
}

// ---------------------------------------------------------------------------
// Get a single interview by ID
// ---------------------------------------------------------------------------
export async function getInterviewById(request: Request, interviewId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("interviews")
		.select(
			`
			id, event_id, recruiter_id, participant_id, submission_id,
			scheduled_at, duration_minutes, status, meeting_link, notes,
			created_at, updated_at, cancelled_at, cancelled_by,
			recruiter_profiles (company_name, user_id),
			participants (display_name, identity_kind),
			submissions (title, team_id),
			pipeline (stage, score, moved_at, feedback)
		`
		)
		.eq("id", interviewId)
		.single();

	if (error) {
		return { interview: null, error: error.message };
	}

	return { interview: data as unknown as Interview, error: null };
}

// ---------------------------------------------------------------------------
// List job postings (public - published only)
// ---------------------------------------------------------------------------
export async function listPublishedJobPostings(request: Request) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("job_postings")
		.select(
			`
			id, recruiter_id, title, description, location, remote_allowed,
			employment_type, salary_min, salary_max, currency,
			equity_offered, visa_sponsorship, status, published_at, expires_at,
			created_at, updated_at,
			recruiter_profiles (company_name)
		`
		)
		.eq("status", "published")
		.or("expires_at.is.null,expires_at.gt." + new Date().toISOString())
		.order("published_at", { ascending: false });

	if (error) {
		return { postings: [], error: error.message };
	}

	return { postings: (data ?? []) as unknown as JobPosting[], error: null };
}

// ---------------------------------------------------------------------------
// List job postings for current recruiter
// ---------------------------------------------------------------------------
export async function listMyJobPostings(request: Request) {
	const supabase = createClient(request);

	const { data: profile } = await supabase
		.from("recruiter_profiles")
		.select("id")
		.eq("user_id", (supabase as any).auth?.getUser?.())
		.single();

	if (!profile) {
		return { postings: [], error: "recruiter_profile_not_found" };
	}

	const { data, error } = await supabase
		.from("job_postings")
		.select("*")
		.eq("recruiter_id", profile.id)
		.order("created_at", { ascending: false });

	if (error) {
		return { postings: [], error: error.message };
	}

	return { postings: (data ?? []) as unknown as JobPosting[], error: null };
}

// ---------------------------------------------------------------------------
// Get candidate pipeline for an interview
// ---------------------------------------------------------------------------
export async function getCandidatePipeline(request: Request, interviewId: string) {
	const supabase = createClient(request);

	const { data, error } = await supabase
		.from("candidate_pipeline")
		.select("*")
		.eq("interview_id", interviewId)
		.order("moved_at", { ascending: true });

	if (error) {
		return { pipeline: [], error: error.message };
	}

	return { pipeline: (data ?? []) as PipelineEntry[], error: null };
}
