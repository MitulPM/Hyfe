-- 011_recruiter.sql
-- Hyfe 2.0 — P7 Recruiter
-- recruiter_profiles: verified recruiter identities
-- interviews: scheduled interviews between recruiters and participants
-- job_postings: recruiter job listings
-- candidate_pipeline: tracking candidates through stages

-- ============================================================
-- recruiter_profiles
-- One per user with role_grants.recruiter = true
-- ============================================================
CREATE TABLE public.recruiter_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    company_name TEXT NOT NULL CHECK (length(trim(company_name)) > 0),
    company_website TEXT DEFAULT '',
    company_size TEXT DEFAULT '',
    industry TEXT DEFAULT '',
    verified BOOLEAN NOT NULL DEFAULT false,
    verified_at TIMESTAMPTZ,
    verified_by UUID REFERENCES public.profiles(id),
    bio TEXT DEFAULT '',
    hiring_intent TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_recruiter_profiles_user_id ON public.recruiter_profiles(user_id);
CREATE INDEX idx_recruiter_profiles_verified ON public.recruiter_profiles(verified);

-- ============================================================
-- interviews
-- Scheduled interviews between recruiters and participants
-- ============================================================
CREATE TABLE public.interviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    recruiter_id UUID NOT NULL REFERENCES public.recruiter_profiles(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    submission_id UUID REFERENCES public.submissions(id) ON DELETE SET NULL,
    scheduled_at TIMESTAMPTZ NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (duration_minutes > 0),
    status TEXT NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no_show')),
    meeting_link TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    cancelled_at TIMESTAMPTZ,
    cancelled_by UUID REFERENCES public.profiles(id),
    UNIQUE (recruiter_id, scheduled_at) -- prevent double-booking
);

CREATE INDEX idx_interviews_event_id ON public.interviews(event_id);
CREATE INDEX idx_interviews_recruiter_id ON public.interviews(recruiter_id);
CREATE INDEX idx_interviews_participant_id ON public.interviews(participant_id);
CREATE INDEX idx_interviews_scheduled_at ON public.interviews(scheduled_at);
CREATE INDEX idx_interviews_status ON public.interviews(status);

-- ============================================================
-- job_postings
-- Recruiter job listings visible to talent
-- ============================================================
CREATE TABLE public.job_postings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recruiter_id UUID NOT NULL REFERENCES public.recruiter_profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    description TEXT NOT NULL CHECK (length(trim(description)) > 0),
    location TEXT DEFAULT '',
    remote_allowed BOOLEAN NOT NULL DEFAULT false,
    employment_type TEXT NOT NULL DEFAULT 'full_time'
        CHECK (employment_type IN ('full_time', 'part_time', 'contract', 'internship')),
    salary_min INTEGER CHECK (salary_min >= 0),
    salary_max INTEGER CHECK (salary_max >= 0),
    currency TEXT NOT NULL DEFAULT 'USD',
    equity_offered BOOLEAN NOT NULL DEFAULT false,
    visa_sponsorship BOOLEAN NOT NULL DEFAULT false,
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'closed', 'expired')),
    published_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_job_postings_recruiter_id ON public.job_postings(recruiter_id);
CREATE INDEX idx_job_postings_status ON public.job_postings(status);
CREATE INDEX idx_job_postings_published_at ON public.job_postings(published_at);

-- ============================================================
-- candidate_pipeline
-- Tracking candidates through interview stages
-- ============================================================
CREATE TABLE public.candidate_pipeline (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    interview_id UUID NOT NULL REFERENCES public.interviews(id) ON DELETE CASCADE,
    stage TEXT NOT NULL DEFAULT 'screening'
        CHECK (stage IN ('screening', 'technical', 'onsite', 'offer', 'hired', 'rejected', 'withdrawn')),
    score INTEGER CHECK (score >= 0 AND score <= 100),
    feedback TEXT DEFAULT '',
    moved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    moved_by UUID REFERENCES public.profiles(id)
);

CREATE INDEX idx_candidate_pipeline_interview_id ON public.candidate_pipeline(interview_id);
CREATE INDEX idx_candidate_pipeline_stage ON public.candidate_pipeline(stage);

-- ============================================================
-- Triggers
-- ============================================================
CREATE TRIGGER recruiter_profiles_set_updated_at
    BEFORE UPDATE ON public.recruiter_profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER interviews_set_updated_at
    BEFORE UPDATE ON public.interviews
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER job_postings_set_updated_at
    BEFORE UPDATE ON public.job_postings
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- Atomic schedule interview RPC
CREATE OR REPLACE FUNCTION public.schedule_interview(
    p_event_id UUID,
    p_recruiter_id UUID,
    p_participant_id UUID,
    p_submission_id UUID,
    p_scheduled_at TIMESTAMPTZ,
    p_duration_minutes INTEGER,
    p_meeting_link TEXT
)
RETURNS TABLE (
    success BOOLEAN,
    error TEXT,
    interview_id UUID
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_recruiter_profile RECORD;
    v_participant_profile RECORD;
    v_submission RECORD;
    v_conflict RECORD;
BEGIN
    -- Verify recruiter exists and is verified
    SELECT * INTO v_recruiter_profile
    FROM public.recruiter_profiles
    WHERE id = p_recruiter_id
      AND verified = true;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'recruiter_not_verified', NULL;
    END IF;

    -- Verify participant is registered for the event
    SELECT * INTO v_participant_profile
    FROM public.profiles
    WHERE id = p_participant_id;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'participant_not_found', NULL;
    END IF;

    -- Check registration
    IF NOT EXISTS (
        SELECT 1 FROM public.registrations
        WHERE event_id = p_event_id
          AND user_id = p_participant_id
          AND status = 'registered'
    ) THEN
        RETURN QUERY SELECT false, 'participant_not_registered', NULL;
    END IF;

    -- Verify submission belongs to participant if provided
    IF p_submission_id IS NOT NULL THEN
        SELECT * INTO v_submission
        FROM public.submissions
        WHERE id = p_submission_id
          AND team_id IN (
              SELECT team_id FROM public.team_members
              WHERE user_id = p_participant_id
                AND left_at IS NULL
          );

        IF NOT FOUND THEN
            RETURN QUERY SELECT false, 'submission_not_found', NULL;
        END IF;
    END IF;

    -- Check for scheduling conflict (recruiter double-booking)
    SELECT * INTO v_conflict
    FROM public.interviews
    WHERE recruiter_id = p_recruiter_id
      AND scheduled_at = p_scheduled_at
      AND status = 'scheduled';

    IF FOUND THEN
        RETURN QUERY SELECT false, 'recruiter_double_booked', NULL;
    END IF;

    -- Insert interview
    INSERT INTO public.interviews (
        event_id, recruiter_id, participant_id, submission_id,
        scheduled_at, duration_minutes, meeting_link, status
    ) VALUES (
        p_event_id, p_recruiter_id, p_participant_id, p_submission_id,
        p_scheduled_at, p_duration_minutes, p_meeting_link, 'scheduled'
    )
    RETURNING id INTO v_conflict;

    -- Create initial pipeline entry
    INSERT INTO public.candidate_pipeline (interview_id, stage)
    VALUES (v_conflict.id, 'screening');

    RETURN QUERY SELECT true, NULL, v_conflict.id;
EXCEPTION
    WHEN unique_violation THEN
        RETURN QUERY SELECT false, 'recruiter_double_booked', NULL;
    WHEN OTHERS THEN
        RETURN QUERY SELECT false, SQLERRM, NULL;
END;
$$;

-- Cancel interview RPC
CREATE OR REPLACE FUNCTION public.cancel_interview(
    p_interview_id UUID,
    p_canceller_id UUID
)
RETURNS TABLE (
    success BOOLEAN,
    error TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_interview RECORD;
BEGIN
    SELECT * INTO v_interview
    FROM public.interviews
    WHERE id = p_interview_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'interview_not_found';
    END IF;

    -- Verify canceller is recruiter or participant
    IF v_interview.recruiter_id != p_canceller_id
       AND v_interview.participant_id != p_canceller_id THEN
        RETURN QUERY SELECT false, 'not_authorized';
    END IF;

    IF v_interview.status != 'scheduled' THEN
        RETURN QUERY SELECT false, 'interview_not_scheduled';
    END IF;

    UPDATE public.interviews
    SET status = 'cancelled',
        cancelled_at = now(),
        cancelled_by = p_canceller_id
    WHERE id = p_interview_id;

    RETURN QUERY SELECT true, NULL;
EXCEPTION
    WHEN OTHERS THEN
        RETURN QUERY SELECT false, SQLERRM;
END;
$$;
