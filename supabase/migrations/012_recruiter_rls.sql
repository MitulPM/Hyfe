-- 012_recruiter_rls.sql
-- Hyfe 2.0 — P7 Recruiter RLS policies

-- ============================================================
-- recruiter_profiles
-- Authorized:
--   self: read/write own profile
--   verified recruiters: read other verified recruiter profiles
--   organizers: read verified recruiters for their events
--   public (participants): read verified recruiter profiles for published events
-- ============================================================
ALTER TABLE public.recruiter_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY recruiter_profiles_self_all ON public.recruiter_profiles
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY recruiter_profiles_verified_read ON public.recruiter_profiles
    FOR SELECT
    TO authenticated
    USING (
        verified = true
        AND EXISTS (
            SELECT 1 FROM public.recruiter_profiles rp
            WHERE rp.user_id = auth.uid()
              AND rp.verified = true
        )
    );

CREATE POLICY recruiter_profiles_organizer_read ON public.recruiter_profiles
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            JOIN public.judge_invitations ji ON ji.event_id = e.id
            WHERE ji.invitee_id = rp.user_id  -- this is wrong, need to fix
              AND ji.status = 'accepted'
        )
    );

-- Simpler: organizers can read recruiters who have interviews for their events
CREATE POLICY recruiter_profiles_organizer_read_v2 ON public.recruiter_profiles
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.interviews i
            JOIN public.events e ON e.id = i.event_id
            WHERE i.recruiter_id = recruiter_profiles.id
              AND e.owner_id = auth.uid()
        )
    );

-- Participants can read recruiters who have interviews with them
CREATE POLICY recruiter_profiles_participant_read ON public.recruiter_profiles
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.interviews i
            WHERE i.recruiter_id = recruiter_profiles.id
              AND i.participant_id = auth.uid()
        )
    );

-- ============================================================
-- interviews
-- Authorized:
--   recruiter: read/write own interviews
--   participant: read own interviews
--   organizer: read interviews for own events
-- ============================================================
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY interviews_recruiter_all ON public.interviews
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.recruiter_profiles rp
            WHERE rp.id = interviews.recruiter_id
              AND rp.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.recruiter_profiles rp
            WHERE rp.id = interviews.recruiter_id
              AND rp.user_id = auth.uid()
        )
    );

CREATE POLICY interviews_participant_read ON public.interviews
    FOR SELECT
    TO authenticated
    USING (interviews.participant_id = auth.uid());

CREATE POLICY interviews_organizer_read ON public.interviews
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = interviews.event_id
              AND e.owner_id = auth.uid()
        )
    );

-- ============================================================
-- job_postings
-- Authorized:
--   recruiter: full CRUD on own postings
--   public (talent): read published postings
--   participants: read published postings for events they're registered for
-- ============================================================
ALTER TABLE public.job_postings ENABLE ROW LEVEL SECURITY;

CREATE POLICY job_postings_recruiter_all ON public.job_postings
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.recruiter_profiles rp
            WHERE rp.id = job_postings.recruiter_id
              AND rp.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.recruiter_profiles rp
            WHERE rp.id = job_postings.recruiter_id
              AND rp.user_id = auth.uid()
        )
    );

CREATE POLICY job_postings_public_read ON public.job_postings
    FOR SELECT
    TO authenticated
    USING (
        status = 'published'
        AND (expires_at IS NULL OR expires_at > now())
    );

-- ============================================================
-- candidate_pipeline
-- Authorized:
--   recruiter (interview owner): full CRUD
--   participant: read own pipeline
-- ============================================================
ALTER TABLE public.candidate_pipeline ENABLE ROW LEVEL SECURITY;

CREATE POLICY candidate_pipeline_recruiter_all ON public.candidate_pipeline
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.interviews i
            JOIN public.recruiter_profiles rp ON rp.id = i.recruiter_id
            WHERE i.id = candidate_pipeline.interview_id
              AND rp.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.interviews i
            JOIN public.recruiter_profiles rp ON rp.id = i.recruiter_id
            WHERE i.id = candidate_pipeline.interview_id
              AND rp.user_id = auth.uid()
        )
    );

CREATE POLICY candidate_pipeline_participant_read ON public.candidate_pipeline
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.interviews i
            WHERE i.id = candidate_pipeline.interview_id
              AND i.participant_id = auth.uid()
        )
    );
